// Prévia ao vivo de uma cena: a mesma composição do render, desenhada no navegador do Felipe pelo @remotion/player, sem gravar nada.
// A página recebe do painel os campos (ainda não salvos) e o quadro; mudar um valor redesenha na hora, sem render.
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import * as esbuild from "esbuild";
import { gifNoEsbuild } from "./base/gif.mjs";

const NODE_MODULES = fileURLToPath(new URL("../../node_modules", import.meta.url));

// pecas: { id da peça: arquivo peca.tsx }. base: endereço de onde a página busca o public/ do vídeo (sem barra no fim).
export async function paginaDaPrevia({ canal, pecas, base }) {
  canal = resolve(canal);
  const registro = Object.entries(pecas);
  const { outputFiles } = await esbuild.build({
    stdin: {
      resolveDir: canal, loader: "tsx",
      contents: `
        import React, { useEffect, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { Thumbnail } from "@remotion/player";
        import { composicoes } from "./src/composicoes";
        const { component: Capitulo, durationInFrames, fps, width, height } = composicoes.Capitulo;
        const avisar = (m) => window.parent.postMessage(m, window.location.origin);
        function Palco() {
          const [cena, setCena] = useState(null);
          useEffect(() => {
            const ouvir = (m) => m.source === window.parent && m.data?.previa && setCena(m.data.previa);
            window.addEventListener("message", ouvir);
            avisar({ previaPronta: true });
            return () => window.removeEventListener("message", ouvir);
          }, []);
          if (!cena) return null;
          return <Thumbnail component={Capitulo} inputProps={cena.props} durationInFrames={durationInFrames} fps={fps} compositionWidth={width} compositionHeight={height} frameToDisplay={cena.quadro} style={{ width: "100%" }}
            errorFallback={({ error }) => { avisar({ previaErro: String(error.message).slice(0, 300) }); return null }} />;
        }
        createRoot(document.getElementById("raiz")).render(<Palco />);`,
    },
    nodePaths: [NODE_MODULES], absWorkingDir: canal, bundle: true, write: false, format: "iife", jsx: "automatic", outdir: "nao-grava", logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".png": "dataurl", ".jpg": "dataurl", ".svg": "dataurl", ".ttf": "dataurl", ".woff2": "dataurl", ".mp4": "empty" },
    plugins: [{
      name: "so-a-cena",
      setup(b) {
        b.onResolve({ filter: /\/pecas\/registro$/ }, () => ({ path: "registro", namespace: "previa" }));
        b.onLoad({ filter: /^registro$/, namespace: "previa" }, () => ({
          resolveDir: canal, loader: "ts",
          contents: `${registro.map(([, arq], i) => `import * as p${i} from ${JSON.stringify(arq)}`).join("\n")}\nexport const registro = { ${registro.map(([id], i) => `${JSON.stringify(id)}: p${i}`).join(", ")} }`,
        }));
      },
    }, gifNoEsbuild],
  });
  const js = outputFiles.find((f) => f.path.endsWith(".js")).text.replace(/<\/script/gi, "<\\/script");
  const css = outputFiles.find((f) => f.path.endsWith(".css"))?.text ?? "";
  return `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#000}${css}</style><div id="raiz"></div><script>window.remotion_staticBase=${JSON.stringify(base)}</script><script>${js}</script>`;
}
