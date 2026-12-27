// Render direto: o quadro vai do canvas para o codificador H.264 da placa (WebCodecs),
// sem screenshot. Só serve para cena desenhada INTEIRA em canvas.
//
// Contrato da página: <canvas id="tela"> e window.quadro(t), com t em segundos.
// Como peça da Oficina é a pagina.html da pasta dela: renderCena() a monta com os campos da cena em window.DADOS.
// Opcional: window.pronto (Promise) para fontes e imagens. Os dados chegam em window.DADOS.
import puppeteer from "puppeteer-core";
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FPS, normalizar } from "../comum/video.mjs";
import { chrome } from "../comum/chrome.mjs";
import { CQ_DO_CLIPE, montarCena } from "../comum/clipe.mjs";

// Roda dentro do navegador.
async function codificar({ fps, segundos, bitrate }) {
  await window.pronto;
  const tela = document.getElementById("tela");
  const cfg = {
    codec: "avc1.640034", width: tela.width, height: tela.height, framerate: fps, bitrate,
    hardwareAcceleration: "prefer-hardware", latencyMode: "quality", avc: { format: "annexb" },
  };
  if (!(await VideoEncoder.isConfigSupported(cfg)).supported) throw new Error("WebCodecs sem H.264 por hardware");
  let partes = [], envios = Promise.resolve(), erro = null;
  const manda = () => {
    const blob = new Blob(partes);
    partes = [];
    envios = envios.then(() => new Promise((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => window.__grava(leitor.result.split(",")[1]).then(ok, falha);
      leitor.readAsDataURL(blob);
    }));
  };
  const enc = new VideoEncoder({
    output: (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); partes.push(b); if (partes.length >= 120) manda(); },
    error: (e) => { erro = String(e); },
  });
  enc.configure(cfg);
  const total = Math.round(fps * segundos);
  for (let i = 0; i < total && !erro; i++) {
    await window.quadro(i / fps);
    const vf = new VideoFrame(tela, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
    enc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
    vf.close();
    while (enc.encodeQueueSize > 8) await new Promise((r) => enc.addEventListener("dequeue", r, { once: true }));
  }
  await enc.flush();
  manda();
  await envios;
  if (erro) throw new Error(erro);
  return total;
}

export async function renderDireto({ pagina, saida, segundos, dados = {}, bitrate = 40_000_000, cq }) {
  const bruto = `${saida}.h264`, cru = `${saida}.cru.mp4`;
  writeFileSync(bruto, "");
  const browser = await puppeteer.launch({
    executablePath: chrome(), headless: true, protocolTimeout: 0,
    args: ["--allow-file-access-from-files", "--use-angle=d3d11", "--enable-gpu"],
  });
  try {
    const page = await browser.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await page.exposeFunction("__grava", (b64) => appendFileSync(bruto, Buffer.from(b64, "base64")));
    await page.evaluateOnNewDocument((d) => { window.DADOS = d; }, dados);
    await page.goto(pathToFileURL(resolve(pagina)).href);
    const quadros = await page.evaluate(codificar, { fps: FPS, segundos, bitrate });
    if (erros.length) throw new Error(`erro na cena: ${erros.join("; ")}`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-r", String(FPS), "-i", bruto, "-c", "copy", cru]);
    await normalizar(cru, saida, quadros, cq);
    return quadros;
  } finally {
    await browser.close();
    rmSync(bruto, { force: true });
    rmSync(cru, { force: true });
  }
}

export async function renderCena({ peca, campos, quadros, publico, fonte, saida }) {
  const { dir, remover } = await montarCena({ peca, campos, publico, fonte, prefixo: "oficina-direto-" });
  try {
    mkdirSync(dirname(saida), { recursive: true });
    await renderDireto({ pagina: join(dir, "pagina.html"), saida, segundos: quadros / FPS, dados: { ...campos, duracao: quadros / FPS, fonte }, cq: CQ_DO_CLIPE });
  } finally {
    await remover();
  }
}

// Uso: node motores/direto/render.mjs <pagina.html> <segundos> <saida.mp4> [dados.json]
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [pagina, segundos, saida, json] = process.argv.slice(2);
  if (!saida) throw new Error("uso: render.mjs <pagina.html> <segundos> <saida.mp4> [dados.json]");
  const dados = json ? JSON.parse((await import("node:fs")).readFileSync(json, "utf8")) : {};
  const ini = Date.now();
  const quadros = await renderDireto({ pagina, saida, segundos: Number(segundos), dados });
  console.log(`${quadros} quadros em ${((Date.now() - ini) / 1000).toFixed(1)} s`);
}
