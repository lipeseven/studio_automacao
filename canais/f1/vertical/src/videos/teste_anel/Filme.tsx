// Teste do anel de alta velocidade de Monza (src/comum/anel_monza.ts): só fotos (uma por segundo inteiro, ver cenas.ts), sem voz nem legenda.
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { FOTOS } from "./cenas";
import { fotografar } from "./reflexo";
import { aplicar, limpar, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
export const Filme: React.FC<{ amostras: number; auditar?: boolean; lista?: number[] }> = ({ amostras, auditar, lista: folha }) => {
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
      if (auditar && q === 0) { // todas as fotos, sem desenhar: carro no quadro fora do mapa da sombra fina
        let ruins = 0; FOTOS.forEach((f, i) => { limpar(p, i); f.faz(p, 0); const r = semSombra(p, naTela); if (r.length) { ruins++; console.error(`SEM_SOMBRA ${f.nome} ${r.join(" ")}`); } }); console.error(`AUDITORIA ${ruins} de ${FOTOS.length} fotos`);
      }
      p.rev.quadro(Array.from({ length: N }, (_, i) => ({ peso: 1 / N, desenha: () => {
        const ts = t - ((i / N) * 0.5) / 60; limpar(p, ts); F.faz(p, ts - n); aplicar(p, ts, i, N); fotografar(p, i, N);
        return { cena: p.cena, cam: p.cam };
      } })), p.e.velo);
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
