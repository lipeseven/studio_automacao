// Teste do grid (22 carros, 11 pinturas, 5 compostos) em Monza: só fotos (uma por segundo inteiro, ver cenas.ts), sem voz nem legenda.
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { FOTOS } from "./cenas";
import { fotografar } from "./reflexo";
import { MEDIR, aplicar, limpar, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
export const Filme: React.FC<{ amostras: number; auditar?: boolean; provas?: boolean; lista?: number[] }> = ({ amostras, auditar, provas, lista: folha }) => {
  const ref = useRef<HTMLCanvasElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), t = folha ? (folha[q] ?? 0) : q / 60;
  const [alca] = useState(() => delayRender("teste de dia", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, n = Math.min(FOTOS.length - 1, Math.floor(t)), F = FOTOS[n], N = Math.max(1, amostras);
    try {
      if (provas) { // custo: ms por subquadro (gl.finish via leitura) com malha cheia e com o nível de detalhe, memória e triângulos
        const g = p.r.getContext(), px = new Uint8Array(4), roda = (cheio: boolean) => { MEDIR.cheio = cheio; let tri = 0, ch = 0; const passa = () => { p.r.info.autoReset = false; p.r.info.reset(); p.rev.quadro([{ peso: 1, desenha: () => { limpar(p, t); F.faz(p, t - n); aplicar(p, t, 0, 1); fotografar(p, 0, 1); return { cena: p.cena, cam: p.cam }; } }], 0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); tri = p.r.info.render.triangles; ch = p.r.info.render.calls; };
          passa(); passa(); const a = performance.now(); for (let i = 0; i < 12; i++) passa(); return `${((performance.now() - a) / 12).toFixed(1)}ms ${(tri / 1e6).toFixed(2)}Mtri ${ch}desenhos`; };
        const c = roda(true), l = roda(false); console.error(`CUSTO ${F.nome}: cheio ${c} | leve ${l} | geos ${p.r.info.memory.geometries} tex ${p.r.info.memory.textures} progs ${p.r.info.programs?.length}`);
      }
      if (auditar && q === 0) { // todas as fotos, sem desenhar: carro no quadro fora do mapa da sombra fina
        let ruins = 0; FOTOS.forEach((f, i) => { limpar(p, i); f.faz(p, 0); aplicar(p, i, 0, 1); const { ruins: r, vistos } = semSombra(p, naTela); console.error(`FOTO ${f.nome}: ${vistos} carros vistos`); if (r.length) { ruins++; console.error(`SEM_SOMBRA ${f.nome} ${r.join(" ")}`); } }); console.error(`AUDITORIA ${ruins} de ${FOTOS.length} fotos`);
      }
      limpar(p, t); F.faz(p, t - n); const velo = p.e.velo; // lido antes: como argumento direto viria o do quadro anterior
      p.rev.quadro(Array.from({ length: N }, (_, i) => ({ peso: 1 / N, desenha: () => {
        const ts = t - ((i / N) * 0.5) / 60; limpar(p, ts); F.faz(p, ts - n); aplicar(p, ts, i, N); fotografar(p, i, N);
        return { cena: p.cena, cam: p.cam };
      } })), velo);
    } catch (e) { console.error("ERRO_CENA " + F.nome + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  return (
    <AbsoluteFill style={{ background: "#8fc4ee" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
    </AbsoluteFill>
  );
};
