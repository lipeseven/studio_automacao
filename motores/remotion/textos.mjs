// Conferência de texto cortado: abre as cenas no Chrome instalado (sem gravar nada), anda por alguns quadros de cada uma e mede onde caem as
// letras. Não desenha vídeo nem 3D e não gasta Claude: é DOM puro, alguns milissegundos por quadro.
// De fora: texto desenhado em canvas ou WebGL, texto que já vem na imagem ou no vídeo, peça HyperFrames, clip-path que não seja inset e máscaras.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createReadStream, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import puppeteer from "puppeteer-core";
import { chrome } from "../comum/chrome.mjs";

const MEDIR = fileURLToPath(new URL("./textos-medir.js", import.meta.url));
const NODE_MODULES = fileURLToPath(new URL("../../node_modules", import.meta.url));
const PARES = 6; // cada amostra são dois quadros a esta distância: diz se o texto está parado ou passando
const PARADO_PX = 4; // andou menos que isto entre os dois: dá para ler, é repouso (zoom lento inclusive)
const FRACAO_CORTADA = 0.6; // parte do tempo à vista em que o texto precisa estar parado e cortado para ser defeito

/** Instantes (em quadros da cena) onde a cena é medida. */
export function quadrosDaAmostra(quadros, fps = 60) {
  const util = Math.max(0, quadros - 1 - PARES);
  const n = Math.max(3, Math.min(20, Math.ceil(quadros / fps / 0.4)));
  return [...new Set(Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) / n) * util)))];
}

/**
 * Decide, pelas amostras de uma cena, quais textos ficam cortados. Texto cortado enquanto entra, sai ou passa não conta: só o que está
 * parado e cortado na maior parte do tempo em que aparece. Texto que se mostra inteiro em boa parte da cena passa.
 * amostras: [{ quadro, a: [medidas], b: [medidas do quadro seguinte da amostra] }]
 */
export function julgarTextos(amostras) {
  const vistos = new Map();
  for (const { quadro, a, b } of amostras) {
    const depois = new Map(b.map((t) => [t.id, t]));
    for (const t of a) {
      const d = depois.get(t.id);
      const inteiro = !t.corte && !d?.corte;
      if (!inteiro && (!d || t.caixa.some((v, i) => Math.abs(v - d.caixa[i]) > PARADO_PX) || Math.abs((t.corte?.px ?? 0) - (d.corte?.px ?? 0)) > PARADO_PX)) continue;
      const chave = `${t.id}|${t.texto.replace(/\d/g, "0")}`; // contador correndo é o mesmo texto
      const v = vistos.get(chave) ?? vistos.set(chave, { vezes: 0, cortes: [] }).get(chave);
      v.vezes++;
      if (t.corte && d.corte) v.cortes.push({ ...t.corte, texto: t.texto, grupo: t.grupo, letra: t.letra, quadro });
    }
  }
  const porGrupo = new Map();
  for (const { vezes, cortes } of vistos.values()) {
    if (!cortes.length || cortes.length < Math.min(2, amostras.length) || cortes.length / vezes < FRACAO_CORTADA) continue;
    const pior = cortes.reduce((m, c) => (c.px > m.px ? c : m));
    const chave = `${pior.grupo}|${pior.lado}|${pior.por}`;
    if (!(porGrupo.get(chave)?.px >= pior.px)) porGrupo.set(chave, pior);
  }
  return [...porGrupo.values()];
}

// Só as peças das cenas pedidas entram no pacote. Vídeo e 3D viram caixas vazias: não têm texto e são o que pesa.
async function empacotar(canal, pecas) {
  const registro = Object.entries(pecas);
  const { outputFiles } = await esbuild.build({
    stdin: {
      resolveDir: canal, loader: "tsx",
      contents: `
        import React from "react";
        import { createRoot } from "react-dom/client";
        import { flushSync } from "react-dom";
        import { Thumbnail } from "@remotion/player";
        import { composicoes } from "./src/composicoes";
        import { medirTextos } from ${JSON.stringify(MEDIR)};
        const { component: Capitulo, durationInFrames, fps, width, height } = composicoes.Capitulo;
        const Palco = (p) => <div id="palco" style={{ position: "absolute", inset: 0 }}><Capitulo {...p} /></div>;
        const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
        // Peça que lê dados (public/dados) só mostra o texto depois da resposta: a medida espera.
        let buscas = 0;
        const buscar = window.fetch.bind(window);
        window.fetch = (...a) => { buscas++; return buscar(...a).finally(() => setTimeout(() => buscas--, 20)); };
        window.tamanho = { width, height };
        window.conferirCena = async (props, de, instantes, par) => {
          const lugar = document.createElement("div");
          document.body.appendChild(lugar);
          let erro = null;
          const raiz = createRoot(lugar, { onUncaughtError: (e) => (erro = e), onCaughtError: (e) => (erro = e) });
          const ir = (q) => flushSync(() => raiz.render(<Thumbnail component={Palco} inputProps={props} durationInFrames={durationInFrames} fps={fps} compositionWidth={width} compositionHeight={height} frameToDisplay={de + q} style={{ width, height }} errorFallback={({ error }) => { erro = error; return null }} />));
          let desistiu = false; // imagem que não termina de carregar: espera uma vez só
          const pronta = async () => {
            if (desistiu && document.getElementById("palco")) return;
            for (const fim = performance.now() + 4000; performance.now() < fim; await espera(8)) {
              if (erro) throw erro;
              if (document.getElementById("palco") && !buscas && document.fonts.status === "loaded" && [...document.images].every((i) => i.complete)) return;
            }
            desistiu = true;
          };
          try {
            const amostras = [];
            ir(instantes[0]); await espera(16); // o que a peça pede ao nascer (fonte, dados, imagem) começa a carregar
            for (const q of instantes) {
              ir(q); await pronta();
              const palco = document.getElementById("palco");
              if (!palco) throw new Error("a cena não apareceu");
              const a = medirTextos(palco);
              ir(q + par); await pronta();
              amostras.push({ quadro: q, a, b: medirTextos(document.getElementById("palco")) });
            }
            return amostras;
          } finally { raiz.unmount(); lugar.remove(); }
        };`,
    },
    nodePaths: [NODE_MODULES], absWorkingDir: canal, bundle: true, write: false, format: "iife", jsx: "automatic", outdir: "nao-grava", logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".png": "dataurl", ".jpg": "dataurl", ".svg": "dataurl", ".ttf": "dataurl", ".woff2": "dataurl", ".mp4": "empty" },
    plugins: [{
      name: "so-o-texto",
      setup(b) {
        b.onResolve({ filter: /\/pecas\/registro$/ }, () => ({ path: "registro", namespace: "conferencia" }));
        b.onLoad({ filter: /^registro$/, namespace: "conferencia" }, () => ({
          resolveDir: canal, loader: "ts",
          contents: `${registro.map(([, arq], i) => `import * as p${i} from ${JSON.stringify(arq)}`).join("\n")}\nexport const registro = { ${registro.map(([id], i) => `${JSON.stringify(id)}: p${i}`).join(", ")} }`,
        }));
        b.onResolve({ filter: /^(@remotion\/(media|three)|@react-three\/fiber)$/ }, () => ({ path: "vazio", namespace: "conferencia" }));
        b.onLoad({ filter: /^vazio$/, namespace: "conferencia" }, () => ({
          resolveDir: canal, loader: "jsx",
          contents: `const React = require("react"); const Caixa = ({ style, className }) => React.createElement("div", { style, className }); module.exports = new Proxy({}, { get: (_, k) => (k === "__esModule" ? true : Caixa), getPrototypeOf: () => module.exports });`,
        }));
        // O Cena3D continua com as contas de câmera que as peças usam, mas não desenha.
        b.onLoad({ filter: /[\\/]base[\\/]Cena3D\.tsx$/ }, async ({ path }) => ({
          loader: "tsx", contents: (await readFile(path, "utf8")).replace("export function Cena3D(", "export const Cena3D = (): null => null;\nfunction Cena3DDesenhada("),
        }));
      },
    }],
  });
  return { js: outputFiles.find((f) => f.path.endsWith(".js")).contents, css: outputFiles.find((f) => f.path.endsWith(".css"))?.contents ?? "" };
}

/**
 * Mede os textos de cada cena, uma de cada vez e sozinha no quadro.
 * pecas: { id da peça: arquivo peca.tsx }, só as que não são do sistema.
 * Devolve [{ cena, cortes: [{ texto, grupo, px, lado, por, soAcento, letra, quadro }], erro? }]. Uma cena que falha não derruba as outras.
 */
export async function conferirTextos({ canal, publico, linha, cenas, pecas, identidade, fps = 60, prazoMs = 90_000, aoAndar }) {
  canal = resolve(canal);
  const pacote = await empacotar(canal, pecas);
  const servidor = http.createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho === "/") return void res.setHeader("content-type", "text/html; charset=utf-8").end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/pacote.css"><body style="margin:0"><script src="/pacote.js"></script>');
    if (caminho === "/pacote.js") return void res.setHeader("content-type", "text/javascript; charset=utf-8").end(pacote.js);
    if (caminho === "/pacote.css") return void res.setHeader("content-type", "text/css").end(pacote.css);
    const arq = resolve(publico, `.${caminho}`);
    if (!arq.startsWith(resolve(publico)) || !existsSync(arq) || !statSync(arq).isFile()) return void res.writeHead(404).end();
    if (arq.endsWith(".svg")) res.setHeader("content-type", "image/svg+xml");
    pipeline(createReadStream(arq), res, () => {});
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  let browser = null;
  try {
    browser = await puppeteer.launch({ executablePath: chrome(), headless: true, protocolTimeout: 60_000, args: ["--disable-gpu", "--mute-audio"] });
    const page = await browser.newPage();
    await page.setRequestInterception(true); // nada sai da máquina
    page.on("request", (r) => (r.url().startsWith(base) || /^(data|blob):/.test(r.url()) ? r.continue() : r.abort()));
    await page.goto(base);
    const tamanho = await page.evaluate(() => window.tamanho);
    if (!tamanho) throw new Error("a página da conferência não abriu");
    await page.setViewport(tamanho);
    const saida = [];
    const fim = Date.now() + prazoMs;
    for (const [i, cena] of cenas.entries()) {
      if (Date.now() > fim) break; // o que faltou sai sem medida, e quem chamou avisa
      aoAndar?.(i, cenas.length);
      const de = Math.round(cena.inicio * fps);
      const quadros = Math.max(1, Math.round(cena.fim * fps) - de);
      const props = { fps, identidade, capitulo: { titulo: linha.titulo ?? "", duracao: linha.duracao, cenas: [cena] } };
      try {
        saida.push({ cena: cena.id, cortes: julgarTextos(await page.evaluate((...a) => window.conferirCena(...a), props, de, quadrosDaAmostra(quadros, fps), Math.min(PARES, quadros - 1))) });
      } catch (e) {
        saida.push({ cena: cena.id, cortes: [], erro: String(e.message).split("\n")[0].slice(0, 200) });
        if (/Target closed|Session closed|detached|timed out/i.test(e.message)) break;
      }
    }
    return saida;
  } finally {
    await browser?.close().catch(() => {});
    servidor.closeAllConnections();
    servidor.close();
  }
}
