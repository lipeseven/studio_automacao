// Quadros soltos de um filme que aceita a prop `lista` (instantes em segundos): a página abre uma vez só e cada quadro mostra um
// instante, então o palco 3D é montado uma vez para a folha inteira. Uso: node folha.mjs pedido.json (mesmo pedido de quadros.mjs).
import { bundle } from "@remotion/bundler";
import { openBrowser, renderFrames, selectComposition } from "@remotion/renderer";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const pedido = JSON.parse(readFileSync(process.argv[2], "utf-8")), n = pedido.quadros.length;
const inputProps = { ...JSON.parse(readFileSync(pedido.props, "utf-8")), lista: pedido.quadros.map((x) => x.q / 60) }, gl = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: pedido.entrada, publicDir: pedido.publicDir });
const navegador = await openBrowser("chrome", { chromiumOptions: gl }), sai = mkdtempSync(path.join(os.tmpdir(), "folha-"));
try {
  const composition = await selectComposition({ serveUrl, id: pedido.composicao, inputProps, puppeteerInstance: navegador, chromiumOptions: gl });
  await renderFrames({ serveUrl, composition, inputProps, puppeteerInstance: navegador, chromiumOptions: gl, concurrency: 1, frameRange: [0, n - 1], imageFormat: "jpeg", jpegQuality: 85, scale: pedido.escala ?? 0.4, outputDir: sai, timeoutInMilliseconds: 300000, onStart: () => {}, onFrameUpdate: () => {},
    onBrowserLog: (l) => { if (l.type === "error") console.log("ERRO " + l.text.replace(/\s+/g, " ").slice(0, 400)); } });
  readdirSync(sai).filter((f) => /\.jpe?g$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).forEach((f, i) => { if (pedido.quadros[i]) copyFileSync(path.join(sai, f), pedido.quadros[i].saida); });
} finally {
  await navegador.close({ silent: true });
  for (const d of [sai, serveUrl]) try { rmSync(d, { recursive: true, force: true }); } catch {}
}
