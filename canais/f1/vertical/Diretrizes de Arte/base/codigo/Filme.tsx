// O vídeo: escolhe a tomada pelo tempo, soma os subquadros, faz a passagem entre tomadas e põe a legenda por cima (números e títulos são objetos 3D da cena).
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Freeze, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Legenda, type Palavra } from "../../../src/comum/kit";
import { TOMADAS, esconderExtras, type Tomada } from "./cenas";
import { SEMENTE } from "./carros";
import { PROVAS } from "./provas";
import { aplicar, limpar, montar, semSombra, tapado, type Palco } from "./palco";
import { clamp, naTela } from "./rig";
import PALAVRAS from "./tempos_voz.json";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
export const Filme: React.FC<{ amostras: number; auditar?: boolean; medir?: boolean; provas?: boolean; lista?: number[] }> = ({ amostras, auditar, provas, lista: folha }) => {
  const ref = useRef<HTMLCanvasElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), { fps } = useVideoConfig(), t = folha ? (folha[q] ?? 0) : q / fps;
  const [alca] = useState(() => delayRender("Singapura", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, qual = (x: number) => { if (provas) return PROVAS[Math.floor(x)] ?? PROVAS[0]; let i = 0; while (i < TOMADAS.length - 1 && x >= TOMADAS[i + 1].t - 1e-6) i++; return TOMADAS[i]; };
    const tom = qual(t), N = Math.max(1, Math.round((amostras * (tom.amostras ?? 8)) / 8));
    try {
      if (auditar && q === 0) { // percorre o filme inteiro sem desenhar e lista carro no quadro sem sombra (só as tomadas na cidade)
        const l: string[] = []; for (let i = 0; i < DURACAO * fps; i += 2) { const x = i / fps, T = qual(x); esconderExtras(); limpar(p, x); T.faz(p, x - T.t, x); if (p.e.dentro) continue; const r = semSombra(p, naTela); if (r.length) l.push(`${T.nome}|${x.toFixed(2)}|${r.join(" ")}`); }
        const por = new Map<string, string[]>(); for (const x of l) { const [n, a, r] = x.split("|"); (por.get(n) ?? por.set(n, []).get(n)!).push(a + " " + r); }
        for (const T of TOMADAS) { const fim = TOMADAS[TOMADAS.indexOf(T) + 1]?.t ?? DURACAO, v: string[] = []; for (let x = T.t + 0.05; x < fim; x += 0.3) { esconderExtras(); limpar(p, x); T.faz(p, x - T.t, x); if (p.e.dentro) break; const h = tapado(p); if (h) v.push(`${x.toFixed(1)}(${h.toFixed(1)})`); } if (v.length) console.error(`TAPADO ${T.nome}: ${v.join(" ")}`); }
        console.error(`AUDITORIA ${por.size} tomadas`); por.forEach((v, n) => console.error(`SEM_SOMBRA ${n} n=${v.length} DE ${v[0]} ATE ${v[v.length - 1]}`));
      }
      // `passa` da tomada diz como ela entra: máscara (iris, faixa) ou fusão usam as duas tomadas; chicote e clarão são do acabamento
      const i0 = provas ? 0 : TOMADAS.indexOf(tom), ant = i0 > 0 ? TOMADAS[i0 - 1] : null, pa = provas ? undefined : tom.passa, k0 = t - tom.t, u = pa ? k0 / pa.dur : 9, dupla = !!(pa && ant && u < 1 && (pa.tipo === "iris" || pa.tipo === "faixa" || pa.tipo === "fusao"));
      const desenha = (T: Tomada, i: number, n: number) => () => {
        const ts = Math.max(T === tom ? tom.t : 0, t - ((i / n) * 0.5) / fps); esconderExtras(); limpar(p, ts); T.faz(p, ts - T.t, ts); aplicar(p, ts); SEMENTE.value = i / n;
        return { cena: p.e.dentro ? p.sala.cena : p.cena, cam: p.cam }; // o borrão nunca atravessa o corte
      };
      const av = clamp(u) * clamp(u) * (3 - 2 * clamp(u)), lista: Parameters<typeof p.rev.quadro>[0] = [];
      if (!dupla) for (let i = 0; i < N; i++) lista.push({ peso: 1 / N, desenha: desenha(tom, i, N) });
      else { const n = Math.max(2, Math.round(N * 0.7)), tp = pa!.tipo === "iris" ? 1 : 2; for (const [T, z] of [[ant!, 0], [tom, 1]] as const) for (let i = 0; i < n; i++) lista.push(pa!.tipo === "fusao" ? { peso: (z ? av : 1 - av) / n, desenha: desenha(T, i, n) } : { peso: 1 / n, mascara: [tp, av, z, pa!.lado ?? 1], desenha: desenha(T, i, n) }); }
      // chicote: o quadro escorre de lado (ou para cima) um pouco antes e logo depois do corte
      const prox = provas ? undefined : TOMADAS[i0 + 1]; let ch: [number, number] = [0, 0], cl = 0;
      const forca = (q: Tomada | undefined, x: number) => { if (q?.passa?.tipo === "chicote") { const f = x < 0 ? Math.max(0, 1 + x / 0.13) ** 2 : Math.max(0, 1 - x / 0.24) ** 2, l = q.passa.lado ?? 1; ch = q.passa.alto ? [0, 0.62 * f * l] : [0.85 * f * l, 0]; } if (q?.passa?.tipo === "clarao" && x >= 0) cl = 0.9 * Math.max(0, 1 - x / 0.28) ** 2; };
      forca(tom, k0); if (prox && prox.t - t < 0.13) forca(prox, t - prox.t);
      p.rev.final.uniforms.chicote.value.set(...ch); p.rev.final.uniforms.clarao.value = cl; p.rev.quadro(lista, () => p.e.velo);
    } catch (e) { console.error("ERRO_CENA " + tom.nome + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  return (
    <AbsoluteFill style={{ background: "#060a1c" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
      {t >= 4.05 && !provas && <Freeze frame={Math.round(t * fps)}><Legenda palavras={PALAVRAS as Palavra[]} estilo={{ fundo: "#0a1030", opacidade: 0.62, branca: true }} /></Freeze>}
    </AbsoluteFill>
  );
};
