// Render por blocos do vertical: empacota UMA vez, abre o navegador UMA vez e renderiza só os intervalos de quadros
// pedidos (cada bloco vira um .mp4 sem áudio, guardado em cache pelo Python; a voz entra depois, no FFmpeg).
// Uso: node render_blocos.mjs pedido.json
//   pedido.json = {"composicao": "Vertical", "props": "<props.json>", "publicDir": "<pasta>",
//                  "blocos": [{"inicio": 0, "fim": 299, "saida": "<x.mp4>"}]}
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";

// O render.py manda no pedido o index.ts do vídeo (`entrada`) e a pasta pública dele.
const pedido = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const inputProps = JSON.parse(readFileSync(pedido.props, "utf-8"));
const gl = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: pedido.entrada, publicDir: pedido.publicDir ?? path.join(path.dirname(pedido.entrada), "public") });
const navegador = await openBrowser("chrome", { chromiumOptions: gl });
const composition = await selectComposition({ serveUrl, id: pedido.composicao, inputProps, puppeteerInstance: navegador, chromiumOptions: gl });
try {
  // clipes (OffthreadVideo): com cache pequeno o Remotion às vezes não acha um quadro ("No frame found at position"),
  // cada vez num clipe diferente; aí refaz só o bloco, com menos paralelismo (mesma correção do render do Runeterra)
  const inicial = pedido.concorrencia ?? 3;
  const tentativas = [inicial, ...[2, 1].filter((c) => c < inicial)];
  for (const [i, b] of pedido.blocos.entries()) {
    let ultimo = -1;
    for (const [t, concurrency] of tentativas.entries()) {
      try {
        await renderMedia({
          serveUrl, composition, inputProps, puppeteerInstance: navegador, chromiumOptions: gl, concurrency, timeoutInMilliseconds: 300000,
          codec: "h264", muted: true, imageFormat: "jpeg", jpegQuality: 90, overwrite: true, logLevel: "error",
          offthreadVideoCacheSizeInBytes: 2 * 1024 ** 3,
          frameRange: [b.inicio, b.fim], outputLocation: b.saida,
          // progresso para a barra do painel (o Python soma os quadros de todos os blocos)
          onProgress: ({ renderedFrames }) => {
            if (renderedFrames - ultimo >= 15 || renderedFrames === b.fim - b.inicio + 1) {
              ultimo = renderedFrames;
              console.log(`PROG ${i} ${renderedFrames}`);
            }
          },
        });
        break;
      } catch (e) {
        if (t === tentativas.length - 1 || !String(e).includes("No frame found")) throw e;
        console.error(`bloco ${i + 1}: Remotion não achou um quadro de clipe, refazendo com ${tentativas[t + 1]} em paralelo`);
        ultimo = -1;
      }
    }
    console.log(`BLOCO ${i + 1}/${pedido.blocos.length}`);
  }
} finally {
  await navegador.close({ silent: true });
  try {
    rmSync(serveUrl, { recursive: true, force: true });
  } catch {}
}
