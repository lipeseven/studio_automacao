// O vídeo: escolhe a tomada pelo tempo, soma os subquadros e põe por cima só o texto (legenda no padrão do vertical, título e os números falados).
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Freeze, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTE, Legenda, entra, type Palavra } from "../../../src/comum/kit";
import { TOMADAS, qual } from "./cenas";
import { fotografar } from "./reflexo";
import { aplicar, limpar, medir, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import PALAVRAS from "./tempos_voz.json";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
type Texto = { de: number; ate: number; y: number; x?: number; linhas: { t: string; tam: number; cor?: string; em?: number }[] };
const AMARELO = "#ffd02a";
const TEXTOS: Texto[] = [
  { de: 1.0, ate: 3.6, y: 300, linhas: [{ t: "O TEMPLO", tam: 104, em: 1.06 }, { t: "DA VELOCIDADE", tam: 104, cor: AMARELO, em: 1.45 }] },
  { de: 21.3, ate: 22.92, y: 535, linhas: [{ t: "1922", tam: 170, cor: AMARELO }] },
  { de: 36.2, ate: 37.6, y: 535, linhas: [{ t: "1950", tam: 170, cor: AMARELO }] },
  { de: 45.62, ate: 46.8, y: 535, linhas: [{ t: "1980", tam: 170, cor: AMARELO }] },
  { de: 50.24, ate: 52.1, y: 1120, x: 610, linhas: [{ t: "5,793 km", tam: 104, cor: AMARELO }] },
  { de: 52.5, ate: 53.5, y: 1120, x: 610, linhas: [{ t: "11 curvas", tam: 104 }] },
];
const sombraT = "0 4px 0 rgba(13,31,92,.55), 0 6px 26px rgba(13,31,92,.6)";

export const Filme: React.FC<{ amostras: number; auditar?: boolean; lista?: number[] }> = ({ amostras, auditar, lista: folha }) => {
  const ref = useRef<HTMLCanvasElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), { fps } = useVideoConfig(), t = folha ? (folha[q] ?? 0) : q / fps;
  const [alca] = useState(() => delayRender("Monza", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, n = qual(t), T = TOMADAS[n], N = Math.max(1, amostras);
    try {
      if (auditar && q === 0) { // o filme inteiro sem desenhar: carro no quadro fora do mapa da sombra fina
        const por = new Map<string, string[]>(), med = new Map<string, { t: number; n: number; soma: number; carros: number; copa: string[] }>(); let vistos = 0;
        for (let i = 0; i < DURACAO * fps; i += 6) { const x = i / fps, X = TOMADAS[qual(x)]; limpar(p, x); X.faz(p, x - X.t, x, x); aplicar(p, x, 0, 1); const r = semSombra(p, naTela), md = medir(p, naTela), z = med.get(X.nome) ?? { t: X.t, n: 0, soma: 0, carros: 0, copa: [] }; med.set(X.nome, z); z.n++; if (md.campo) { z.soma += md.campo; z.carros++; } if (md.copa) z.copa.push(x.toFixed(1)); vistos += r.vistos; if (r.ruins.length) (por.get(X.nome) ?? por.set(X.nome, []).get(X.nome)!).push(`${x.toFixed(2)} ${r.ruins.join(" ")}`); }
        console.error("MEDIDA " + [...med].map(([nome, z]) => [nome, z.t.toFixed(2), (z.n / 10).toFixed(1), z.carros ? (z.soma / z.carros).toFixed(0) : "-", z.copa.length ? "COPA " + z.copa.join(" ") : ""].join("|")).join("#"));
        console.error(`AUDITORIA ${por.size} tomadas com carro sem sombra (${vistos} carros vistos)`); por.forEach((v, nome) => console.error(`SEM_SOMBRA ${nome} n=${v.length} DE ${v[0].slice(0, 110)} ATE ${v[v.length - 1].slice(0, 110)}`));
      }
      // os subquadros (um pouco antes do instante) ficam na mesma tomada; na fusão, a anterior segue por baixo
      const uma = (X: typeof T, i: number, m: number, peso: number) => ({ peso, desenha: () => {
        const ts = t - ((i / m) * 0.5) / fps; limpar(p, ts); X.faz(p, ts - X.t, ts, t); velo = Math.max(velo, p.e.velo * peso * m); aplicar(p, ts, i, m); fotografar(p, i, m); return { cena: p.cena, cam: p.cam };
      } });
      limpar(p, t); T.faz(p, t - T.t, t, t); let velo = p.e.velo; const lista: ReturnType<typeof uma>[] = [];
      if (T.funde && t < T.t + T.funde) { const k = (t - T.t) / T.funde, a = k * k * (3 - 2 * k), m = Math.max(2, Math.ceil(N / 2)); for (let i = 0; i < m; i++) lista.push(uma(TOMADAS[n - 1], i, m, (1 - a) / m)); for (let i = 0; i < m; i++) lista.push(uma(T, i, m, a / m)); }
      else for (let i = 0; i < N; i++) lista.push(uma(T, i, N, 1 / N));
      p.rev.quadro(lista, velo);
    } catch (e) { console.error("ERRO_CENA " + T.nome + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  const legenda = t >= 3.62 && t < 171.6;
  return (
    <AbsoluteFill style={{ background: "#8fc4ee" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
      {TEXTOS.filter((x) => t >= x.de && t < x.ate).map((x) => (
        <div key={x.de} style={{ position: "absolute", top: x.y, left: x.x ?? 0, right: 0, textAlign: "center", fontFamily: FONTE, fontWeight: 900, lineHeight: 1.12, letterSpacing: 1, color: "#fff", opacity: 1 - entra(t, x.ate - 0.25, 0.25), textShadow: sombraT }}>
          {x.linhas.map((l) => <div key={l.t} style={{ fontSize: l.tam, opacity: t >= (l.em ?? x.de) ? entra(t, l.em ?? x.de, 0.2) : 0, color: l.cor ?? "#fff" }}>{l.t}</div>)}
        </div>
      ))}
      {legenda && <Freeze frame={Math.round(t * fps)}><Legenda palavras={PALAVRAS as Palavra[]} estilo={{ fundo: "#0e1530", opacidade: 0.6, branca: true }} /></Freeze>}
    </AbsoluteFill>
  );
};
