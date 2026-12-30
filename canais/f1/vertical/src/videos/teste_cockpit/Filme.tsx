// Teste do cockpit (volante, borboletas e pedais) movido pela telemetria de Monza: sem voz nem som, com um mostrador para conferir.
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { Mostrador } from "./Mostrador";
import { cena, metro } from "./cenas";
import { fotografar } from "./reflexo";
import { aplicar, limpar, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
export const Filme: React.FC<{ amostras: number; auditar?: boolean; lista?: number[] }> = ({ amostras, auditar, lista: folha }) => {
  const ref = useRef<HTMLCanvasElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), t = folha ? (folha[q] ?? 0) : q / 60;
  const [alca] = useState(() => delayRender("teste do cockpit", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, N = Math.max(1, amostras);
    try {
      if (auditar && q === 0) {
        let ruins = 0, n = 0; for (let x = 0; x < DURACAO; x += 0.1) { n++; limpar(p, x); cena(p, x); aplicar(p, x, 0, 1); const r = semSombra(p, naTela); if (r.length) { ruins++; console.error(`SEM_SOMBRA ${x.toFixed(1)} ${r.join(" ")}`); } } console.error(`AUDITORIA ${ruins} de ${n} instantes`);
      }
      limpar(p, t); cena(p, t); const velo = p.e.velo; // lido antes: como argumento direto viria o do quadro anterior
      p.rev.quadro(Array.from({ length: N }, (_, i) => ({ peso: 1 / N, desenha: () => {
        const ts = t - ((i / N) * 0.5) / 60; limpar(p, ts); cena(p, ts, t); aplicar(p, ts, i, N); fotografar(p, i, N);
        return { cena: p.cena, cam: p.cam };
      } })), velo);
    } catch (e) { console.error("ERRO_CENA " + t.toFixed(2) + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  const tel = palco.current?.tel, s = tel ? metro(tel, t) : 0;
  return (
    <AbsoluteFill style={{ background: "#8fc4ee" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
      {tel && t < 125 && <Mostrador e={tel.em(s)} s={s} />}
    </AbsoluteFill>
  );
};
