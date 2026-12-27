// Render de um bloco do Remotion: tenta o caminho rápido (web renderer com HTML-no-canvas) e volta
// sozinho para o render normal quando ele falha, fica lento ou muda a imagem.
//
// Contrato do canal (dentro de canais/<nome>/):
//   src/index.ts         registerRoot, usado pelo render normal
//   src/composicoes.ts   export const composicoes = { Id: { component, durationInFrames, fps, width, height, defaultProps? } }
//                        e importa o que registra fontes. Usado pelo caminho rápido.
import http from "node:http";
import { createHash } from "node:crypto";
import { freemem } from "node:os";
import { execSync, spawn } from "node:child_process";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { pipeline } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";
import { gifNoEsbuild, MEDIA, MEDIA_ORIGINAL, ORIGINAL, SHIM } from "./base/gif.mjs";
import puppeteer from "puppeteer-core";
import { chrome } from "../comum/chrome.mjs";
import { FPS, normalizar } from "../comum/video.mjs";

// A escolha do caminho é feita uma vez por bloco e lembrada em <canal>/dados/render/caminhos.json.
// Refazer a escolha: apagar o arquivo (ou o Chrome mudar de versão).
const LIMITES = {
  quadrosAmostra: 120,
  ganhoMinimo: 1.25, // o rápido precisa ser ao menos isto vezes o normal, medidos na mesma amostra
  ssimMinimo: 0.95, // um quadro da amostra contra o mesmo quadro do render normal
};
const RAM_PARA_ANOTAR = 2 * 2 ** 30; // com menos RAM livre no início, a máquina está disputada: não anota a escolha
const CONCORRENCIA = 4; // 16 GB de RAM: o padrão do Remotion (8) trava em cenas pesadas
const BITRATE = 40_000_000;
// Um render rápido de uma chamada só fica muito mais lento que o dobro quando o bloco é longo (medido: 11,6 mil quadros passaram de 20 min,
// enquanto pedaços de 1200 quadros levam ~13 ms por quadro, uns 2,5 min no total). Blocos longos saem em pedaços e são juntados sem recodificar.
const SEGMENTO_RAPIDO = 1200;
const TIPOS = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".json": "application/json", ".gif": "image/gif" };

// Assíncrono para, no prazo estourado, encerrar a árvore inteira: matar só o shell deixa Chrome e FFmpeg rodando.
const CARREGADORES = { ".png": "file", ".jpg": "file", ".svg": "file", ".ttf": "file", ".woff2": "file", ".mp4": "file" };
const rodar = (cmd, cwd, prazoMs) =>
  new Promise((ok, falha) => {
    const p = spawn(cmd, { cwd, shell: true, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let saida = "";
    let erro = "";
    let estourou = false;
    p.stdout.on("data", (d) => (saida += d));
    p.stderr.on("data", (d) => (erro = (erro + d).slice(-4000)));
    const relogio = setTimeout(() => {
      estourou = true;
      try {
        execSync(`taskkill /PID ${p.pid} /T /F`, { stdio: "ignore" });
      } catch {} // já terminou
    }, prazoMs);
    p.on("error", falha);
    p.on("close", (codigo) => {
      clearTimeout(relogio);
      if (codigo === 0 && !estourou) return ok(saida);
      falha(new Error(estourou ? `passou de ${Math.round(prazoMs / 1000)} s` : `saiu com ${codigo}: ${erro.trim()}`));
    });
  });
const cli = (args, cwd, prazoMs = 10 * 60_000) => rodar(`npx remotion ${args.map((a) => `"${a}"`).join(" ")}`, cwd, prazoMs);

// Muda quando muda algo que entra no pacote: código importado (inclusive de fora do canal), public/ ou versões.
async function impressaoDoPacote(canal, publico = join(canal, "public")) {
  const { metafile } = await esbuild.build({
    absWorkingDir: canal, entryPoints: ["src/index.ts"], outdir: "nao-grava", write: false, metafile: true,
    bundle: true, jsx: "automatic", logLevel: "silent", loader: CARREGADORES, plugins: [gifNoEsbuild],
  });
  const soma = createHash("sha1").update(readFileSync(new URL("../../package-lock.json", import.meta.url)));
  for (const arq of Object.keys(metafile.inputs).sort()) {
    const caminho = resolve(canal, arq);
    if (!arq.includes("node_modules") && existsSync(caminho)) soma.update(arq).update(readFileSync(caminho));
  }
  if (existsSync(publico))
    for (const nome of readdirSync(publico, { recursive: true }).sort()) {
      const info = statSync(join(publico, nome));
      if (info.isFile()) soma.update(`${nome}:${info.size}:${info.mtimeMs}`);
    }
  return soma.digest("hex").slice(0, 16);
}

// Página que renderiza no próprio navegador, servida só em localhost.
async function abrirRapido(canal, obra, publico = join(canal, "public")) {
  const contrato = join(canal, "src/composicoes.ts");
  if (!existsSync(contrato)) throw new Error("canal sem src/composicoes.ts");
  await esbuild.build({
    stdin: {
      resolveDir: canal, loader: "ts",
      contents: `
        import { renderMediaOnWeb } from "@remotion/web-renderer";
        import { composicoes } from "./src/composicoes";
        window.render = async (id, de, ate, inputProps, videoBitrate) => {
          const c = composicoes[id];
          if (!c) throw new Error("composição ausente em composicoes.ts: " + id);
          const r = await renderMediaOnWeb({
            composition: { id, ...c }, inputProps: inputProps ?? c.defaultProps ?? {}, frameRange: [de, ate],
            videoCodec: "h264", container: "mp4", videoBitrate, hardwareAcceleration: "prefer-hardware",
            allowHtmlInCanvas: true, muted: true, licenseKey: "free-license", logLevel: "error",
          });
          const blob = await r.getBlob();
          await fetch("/grava", { method: "POST", body: blob });
        };`,
    },
    bundle: true, format: "iife", jsx: "automatic", outfile: join(obra, "pacote.js"), logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: CARREGADORES, plugins: [gifNoEsbuild],
  });
  let destino = null;
  const servidor = http.createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (req.method === "POST") return void req.pipe(createWriteStream(destino)).on("finish", () => res.end("ok"));
    if (caminho === "/") return void res.setHeader("content-type", "text/html; charset=utf-8").end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/pacote.css"><body><script src="/pacote.js"></script>');
    const arq = [join(obra, caminho), join(publico, caminho)].find((a) => existsSync(a) && statSync(a).isFile());
    if (!arq) return void res.writeHead(404).end();
    if (TIPOS[extname(arq)]) res.setHeader("content-type", TIPOS[extname(arq)]);
    pipeline(createReadStream(arq), res, () => {}); // fecha o arquivo mesmo se o navegador desistir no meio
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const browser = await puppeteer.launch({
    executablePath: chrome(), headless: true, protocolTimeout: 0,
    args: ["--use-angle=d3d11", "--enable-gpu", "--enable-blink-features=CanvasDrawElement"],
  });
  const fechar = async () => { await browser.close(); servidor.closeAllConnections(); servidor.close(); };
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true); // nada sai da máquina (o web renderer envia telemetria)
    page.on("request", (r) => (r.url().startsWith(base) || /^(data|blob):/.test(r.url()) ? r.continue() : r.abort()));
    let erroPagina = null;
    page.on("pageerror", (e) => (erroPagina = e.message));
    await page.goto(base);
    if (!(await page.evaluate(() => "drawElementImage" in CanvasRenderingContext2D.prototype || "drawElementImage" in OffscreenCanvasRenderingContext2D.prototype)))
      throw new Error("este Chrome não desenha HTML no canvas");
    const render = async (id, de, ate, props, arquivo, prazoMs) => {
      destino = arquivo;
      let relogio;
      const prazo = new Promise((_, falha) => (relogio = setTimeout(() => falha(new Error(`passou de ${Math.round(prazoMs / 1000)} s`)), prazoMs)));
      try {
        await Promise.race([page.evaluate((...a) => window.render(...a), id, de, ate, props, BITRATE), prazo]);
      } finally {
        clearTimeout(relogio);
      }
      if (erroPagina) throw new Error(erroPagina);
    };
    return { render, fechar };
  } catch (e) {
    await fechar();
    throw e;
  }
}

const ssim = async (a, quadroA, imagemB) => {
  const saida = (await rodar(`ffmpeg -hide_banner -i "${a}" -i "${imagemB}" -filter_complex "[0:v]select='eq(n\\,${quadroA})',scale=960:540:in_color_matrix=bt709,format=rgb24[x];[1:v]scale=960:540,format=rgb24[y];[x][y]ssim,metadata=print:file=-" -frames:v 1 -f null -`, undefined, 120_000)).toString();
  return Number(saida.match(/ssim\.All=([0-9.]+)/)?.[1] ?? 0);
};

/**
 * Renderiza os quadros [de, ate] de uma composição para "saida", já no padrão de bloco.
 * modo: "auto" (decide por amostra), "rapido" ou "normal".
 * assinatura: identifica o código que desenha o bloco. Blocos com a mesma assinatura usam a mesma decisão: a amostra (que custa mais que um
 * bloco curto) só é feita uma vez para cada conjunto de peças. Sem ela, a decisão vale só para esta faixa de quadros.
 */
export async function renderBloco({ canal, composicao, de, ate, saida, props, modo = "auto", concorrencia, gl = "angle", publico: pastaPublica, assinatura = "" }) {
  canal = resolve(canal);
  // public/ do canal por padrão; um vídeo pode trazer a dele (imagens e fonte só do que ele usa).
  const pastaDoPublico = resolve(pastaPublica ?? join(canal, "public"));
  saida = resolve(saida);
  const obra = `${saida}.obra`;
  mkdirSync(obra, { recursive: true });
  mkdirSync(dirname(saida), { recursive: true });
  const quadros = ate - de + 1;
  const ramNoInicio = freemem(); // antes de abrir navegadores, que ocupam memória por conta própria
  const versaoChrome = readdirSync(dirname(chrome())).find((n) => /^\d+\./.test(n)) ?? "?";
  const bruto = join(obra, "bruto.mp4");
  const propsArq = join(obra, "props.json");
  writeFileSync(propsArq, JSON.stringify(props ?? {}));
  const flagsProps = props ? [`--props=${propsArq}`] : [];
  let pacote = null;
  // O pacote do render normal fica guardado no canal e é reaproveitado por todos os blocos.
  const pacoteNormal = async () => {
    if (pacote) return pacote;
    const guardados = join(canal, "dados/render/site");
    const chaveSite = await impressaoDoPacote(canal, pastaDoPublico).catch(() => null); // sem impressão, não reaproveita
    const final = chaveSite ? join(guardados, chaveSite) : join(obra, "site");
    if (!existsSync(join(final, "index.html"))) {
      if (chaveSite) rmSync(guardados, { recursive: true, force: true }); // só o pacote atual fica
      const montagem = `${final}.montando`;
      Object.assign(process.env, { OFICINA_REMOTION: SHIM, OFICINA_REMOTION_ORIGINAL: ORIGINAL, OFICINA_MEDIA: MEDIA, OFICINA_MEDIA_ORIGINAL: MEDIA_ORIGINAL });
      await cli(["bundle", "src/index.ts", `--config=${fileURLToPath(new URL("remotion.config.js", import.meta.url))}`, `--out-dir=${montagem}`, `--public-dir=${pastaDoPublico}`, "--log=error"], canal);
      renameSync(montagem, final); // pacote pela metade nunca é usado
    }
    return (pacote = final);
  };

  const publico = `--public-dir=${pastaDoPublico}`;
  const flagsNormal = (a, b, arquivo, paralelo = concorrencia ?? CONCORRENCIA) => [
    "render", pacote, composicao, arquivo, `--frames=${a}-${b}`, "--codec=h264", "--color-space=bt709", `--gl=${gl}`,
    "--hardware-acceleration=if-possible", `--video-bitrate=${BITRATE / 1_000_000}M`, "--image-format=jpeg", "--jpeg-quality=95",
    "--muted", "--log=error", `--concurrency=${paralelo}`, publico, ...flagsProps,
  ];
  const memoriaArq = join(canal, "dados/render/caminhos.json");
  const memoria = existsSync(memoriaArq) ? JSON.parse(readFileSync(memoriaArq, "utf8")) : {};
  const chaveDoBloco = `${composicao}:${assinatura ? `${assinatura}:` : ""}${de}-${ate}`;
  const chave = assinatura ? `${composicao}:${assinatura}` : chaveDoBloco;
  const lembrar = (dados, chave) => {
    if (ramNoInicio < RAM_PARA_ANOTAR) return; // decide de novo numa hora mais calma
    mkdirSync(dirname(memoriaArq), { recursive: true });
    memoria[chave] = { ...dados, chrome: versaoChrome, em: new Date().toISOString().slice(0, 10) };
    // Peça que muda ganha assinatura nova: só as decisões mais recentes interessam.
    const chaves = Object.keys(memoria);
    for (const velha of chaves.slice(0, Math.max(0, chaves.length - 400))) delete memoria[velha];
    writeFileSync(memoriaArq, JSON.stringify(memoria, null, 2));
  };

  // Mede os dois caminhos numa amostra do bloco e confere a imagem.
  const escolher = async (rapido) => {
    const n = Math.min(LIMITES.quadrosAmostra, quadros);
    const ini = de + Math.floor((quadros - n) / 2);
    const amostra = join(obra, "amostra.mp4");
    await pacoteNormal(); // fora da medida: os dois lados começam com o pacote pronto
    let t = Date.now();
    await cli(flagsNormal(ini, ini + n - 1, join(obra, "amostra_normal.mp4")), canal);
    const msNormal = Date.now() - t;
    await rapido.render(composicao, ini, ini + 4, props, amostra, 60_000); // aquecimento
    t = Date.now();
    await rapido.render(composicao, ini, ini + n - 1, props, amostra, msNormal / LIMITES.ganhoMinimo);
    const ganho = msNormal / (Date.now() - t);
    const ref = join(obra, "ref.png");
    const meio = Math.floor(n / 2);
    await cli(["still", pacote, composicao, ref, `--frame=${ini + meio}`, `--gl=${gl}`, "--log=error", publico, ...flagsProps], canal);
    const nota = await ssim(amostra, meio, ref);
    if (nota < LIMITES.ssimMinimo) throw Object.assign(new Error(`imagem diferente do normal (SSIM ${nota.toFixed(3)})`), { daPeca: true });
    return { ganho: Number(ganho.toFixed(2)), msPorQuadroNormal: Math.round(msNormal / n) };
  };

  let motivo = "pedido";
  let rapido = null;
  try {
    const lembrado = [memoria[chaveDoBloco], memoria[chave]].find((m) => m?.chrome === versaoChrome) ?? null;
    if (modo === "rapido" || (modo === "auto" && lembrado?.caminho !== "normal")) {
      try {
        rapido = await abrirRapido(canal, obra, pastaDoPublico);
        if (modo === "auto" && !lembrado) lembrar({ caminho: "rapido", ...(await escolher(rapido)) }, chave);
        // prazo: se o bloco inteiro passar do que o normal levaria, desiste e volta para o normal
        const msNormal = memoria[chave]?.msPorQuadroNormal;
        const partes = [];
        for (let a = de, i = 0; a <= ate; a += SEGMENTO_RAPIDO, i++) {
          const b = Math.min(a + SEGMENTO_RAPIDO - 1, ate);
          const q = b - a + 1;
          const arq = quadros > SEGMENTO_RAPIDO ? join(obra, `parte-${i}.mp4`) : bruto;
          await rapido.render(composicao, a, b, props, arq, msNormal ? msNormal * q + 20_000 : (q / 8) * 1000 + 60_000);
          partes.push(arq);
        }
        if (partes.length > 1) {
          const lista = join(obra, "partes.txt");
          writeFileSync(lista, partes.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
          await rodar(`ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "${lista}" -c copy "${bruto}"`, undefined, 10 * 60_000);
        }
        await normalizar(bruto, saida, quadros);
        return { saida, caminho: "rapido", quadros };
      } catch (e) {
        if (modo === "rapido") throw e;
        motivo = e.message.split("\n")[0].slice(0, 200);
        // Imagem diferente é do código da peça (vale para todos os blocos dela); prazo ou queda é deste bloco.
        lembrar({ caminho: "normal", motivo }, e.daPeca ? chave : chaveDoBloco);
      } finally {
        await rapido?.fechar();
      }
    } else if (lembrado) motivo = lembrado.motivo;
    // falhou ou travou (memória): repete sozinho com menos carga
    const prazo = quadros * 1000 + 5 * 60_000;
    const cargas = [concorrencia ?? CONCORRENCIA, 2, 1];
    for (const [i, paralelo] of cargas.entries()) {
      try {
        await pacoteNormal();
        await cli(flagsNormal(de, ate, bruto, paralelo), canal, prazo);
        break;
      } catch (e) {
        if (i === cargas.length - 1) throw e;
      }
    }
    await normalizar(bruto, saida, quadros);
    return { saida, caminho: "normal", quadros, motivo };
  } finally {
    rmSync(obra, { recursive: true, force: true });
  }
}

// Uso: node motores/remotion/render.mjs <pasta_do_canal> <composicao> <de> <ate> <saida.mp4> [auto|rapido|normal]
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [canal, composicao, de, ate, saida, modo] = process.argv.slice(2);
  if (!saida) throw new Error("uso: render.mjs <canal> <composicao> <de> <ate> <saida.mp4> [modo]");
  const t0 = Date.now();
  const r = await renderBloco({ canal, composicao, de: Number(de), ate: Number(ate), saida, modo });
  console.log(`${r.caminho}${r.motivo ? ` (${r.motivo})` : ""}: ${r.quadros} quadros em ${((Date.now() - t0) / 1000).toFixed(1)} s, ${FPS} fps`);
}
