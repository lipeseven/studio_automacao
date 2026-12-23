// O vídeo: escolhe a tomada pelo tempo, soma os subquadros e põe por cima só o texto (legenda no padrão do vertical, títulos de época e nomes).
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTE, Legenda, entra, type Palavra } from "../../../../comum/remotion/kit";
import { TOMADAS, esconderLetras, etiquetas } from "./cenas";
import { aplicar, limpar, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import PALAVRAS from "../../../../dados/testes_arte/suzuka/tempos_voz.json";

export const DURACAO = 138.6;
const FUSAO = { de: 32.55, ate: 33.15 }; // prancheta → circuito visto de cima, linha sobre linha
type Texto = { de: number; ate: number; y: number; linhas: { t: string; tam: number; cor?: string; em?: number }[]; esp?: number };
const AMARELO = "#ffd02a";
const TEXTOS: Texto[] = [
  { de: 0.55, ate: 3.55, y: 285, linhas: [{ t: "A PISTA QUE", tam: 78 }, { t: "NÃO PERDOA", tam: 78, em: 0.8 }, { t: "ERROS", tam: 78, cor: AMARELO, em: 1.15 }] },
  { de: 22.3, ate: 24.85, y: 535, linhas: [{ t: "1962", tam: 150, cor: AMARELO, em: 22.95 }, { t: "NASCE SUZUKA", tam: 68, em: 23.1 }] },
  { de: 43.6, ate: 47.4, y: 535, linhas: [{ t: "1987", tam: 150, cor: AMARELO, em: 43.8 }, { t: "ESTREIA DA F1", tam: 68, em: 43.95 }] },
  { de: 53.3, ate: 54.6, y: 535, linhas: [{ t: "AYRTON", tam: 74, em: 53.32 }, { t: "SENNA", tam: 118, cor: AMARELO, em: 53.6 }] },
  { de: 66.4, ate: 68.78, y: 535, linhas: [{ t: "1988", tam: 150, cor: AMARELO, em: 66.4 }, { t: "PRIMEIRO TÍTULO", tam: 68, em: 66.98 }, { t: "DE SENNA", tam: 68, em: 66.98 }] },
  { de: 76.75, ate: 77.97, y: 620, linhas: [{ t: "DESCLASSIFICADO", tam: 104, em: 76.79 }], esp: 2 },
  { de: 78.05, ate: 79.6, y: 535, linhas: [{ t: "1989", tam: 150, cor: AMARELO, em: 78.05 }, { t: "PROST CAMPEÃO", tam: 68, em: 78.2 }] },
  { de: 86.9, ate: 89.1, y: 535, linhas: [{ t: "1990", tam: 150, cor: AMARELO, em: 86.95 }, { t: "SENNA BICAMPEÃO", tam: 68, em: 87.1 }] },
  { de: 134.6, ate: 999, y: 1440, linhas: [{ t: "SUZUKA", tam: 168, cor: AMARELO, em: 134.7 }, { t: "ONDE A HISTÓRIA E A", tam: 60, em: 135.33 }, { t: "VELOCIDADE SE ENCONTRAM", tam: 60, em: 135.6 }] },
];
const sombraT = "0 4px 0 rgba(13,31,92,.55), 0 6px 26px rgba(13,31,92,.6)";

export const Filme: React.FC<{ amostras: number; medir?: boolean; auditar?: boolean }> = ({ amostras, medir, auditar }) => {
  const ref = useRef<HTMLCanvasElement>(null), nomes = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), { fps } = useVideoConfig(), t = q / fps;
  const [alca] = useState(() => delayRender("Suzuka", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, qual = (x: number) => { let i = 0; while (i < TOMADAS.length - 1 && x >= TOMADAS[i + 1].t - 1e-6) i++; return TOMADAS[i]; };
    const tom = qual(t), N = Math.max(1, Math.round((amostras * (tom.amostras ?? 10)) / 10));
    try {
      if (auditar) { // percorre o filme inteiro sem desenhar e lista carro no quadro sem sombra
        const l: string[] = []; for (let i = 0; i < DURACAO * fps; i += 2) { const x = i / fps, T = qual(x); limpar(p, x); T.faz(p, x - T.t, x); if (p.e.prancheta) continue; const r = semSombra(p, naTela); if (r.length) l.push(`${T.nome}|${x.toFixed(2)}|${r.join(" ")}`); }
        const por = new Map<string, string[]>(); for (const x of l) { const [n, a, r] = x.split("|"); (por.get(n) ?? por.set(n, []).get(n)!).push(a + " " + r); }
        console.error(`AUDITORIA ${por.size} tomadas`); por.forEach((v, n) => console.error(`SEM_SOMBRA ${n} n=${v.length} DE ${v[0].slice(0, 110)} ATE ${v[v.length - 1].slice(0, 110)}`));
      }
      const uma = (T: typeof tom, i: number, n: number, peso: number) => ({ peso, desenha: () => {
        const ts = t - ((i / n) * 0.5) / fps; etiquetas.length = 0; esconderLetras(); limpar(p, ts); T.faz(p, ts - T.t, ts); aplicar(p, ts, i, n);
        return { cena: p.e.prancheta ? p.pr.cena : p.cena, cam: p.e.cam ?? p.cam };
      } });
      const lista: ReturnType<typeof uma>[] = [];
      if (t > FUSAO.de && t < FUSAO.ate) {
        const k = (t - FUSAO.de) / (FUSAO.ate - FUSAO.de), a = k * k * (3 - 2 * k), A = TOMADAS.find((x) => x.nome.startsWith("5c"))!, B = TOMADAS.find((x) => x.nome.startsWith("6a"))!, n = Math.max(2, Math.ceil(N / 2));
        for (let i = 0; i < n; i++) lista.push(uma(A, i, n, (1 - a) / n)); for (let i = 0; i < n; i++) lista.push(uma(B, i, n, a / n));
      } else for (let i = 0; i < N; i++) lista.push(uma(tom, i, N, 1 / N));
      p.rev.quadro(lista, p.e.velo);
      const h = nomes.current!; h.innerHTML = "";
      if (medir) { const vis = p.todos.filter((f) => f.g.visible).slice(0, 4).map((f) => { const c = naTela(f, p.cam); return [c.x0, c.x1, c.y0, c.y1].map((x) => +x.toFixed(2)); }); console.error(`MEDIDA ${q} ${tom.nome} ${JSON.stringify({ vis, tri: p.r.info.render.triangles, cam: p.cam.position.toArray().map((x) => +x.toFixed(1)) })}`); }
      for (const e of etiquetas) {
        if (e.x < 90 || e.x > 990 || e.y < 470 || e.y > 1850) continue;
        const d = document.createElement("div"); d.textContent = e.texto;
        d.style.cssText = `position:absolute;left:${e.x}px;top:${e.y}px;transform:translate(-50%,-100%);font:900 40px ${FONTE};letter-spacing:2px;color:${e.cor ?? "#fff"};opacity:${e.k};text-shadow:0 2px 0 rgba(10,18,44,.8),0 2px 12px rgba(10,18,44,.9);white-space:nowrap`;
        h.appendChild(d);
      }
    } catch (e) { console.error("ERRO_CENA " + tom.nome + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  return (
    <AbsoluteFill style={{ background: "#8fc4ee" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
      <div ref={nomes} style={{ position: "absolute", inset: 0 }} />
      {TEXTOS.filter((x) => t >= x.de && t < x.ate).map((x) => (
        <div key={x.de} style={{ position: "absolute", top: x.y, left: 0, right: 0, textAlign: "center", fontFamily: FONTE, fontWeight: 900, lineHeight: 1.12, letterSpacing: x.esp ?? 1, color: "#fff", opacity: 1 - entra(t, x.ate - 0.28, 0.28), textShadow: sombraT }}>
          {x.linhas.map((l) => (t >= (l.em ?? x.de) ? <div key={l.t} style={{ fontSize: l.tam, opacity: entra(t, l.em ?? x.de, 0.2), color: l.cor ?? "#fff" }}>{l.t}</div> : <div key={l.t} style={{ fontSize: l.tam, opacity: 0 }}>{l.t}</div>))}
        </div>
      ))}
      {t >= 3.6 && t < 136.6 && <Legenda palavras={PALAVRAS as Palavra[]} estilo={{ fundo: "#0e1530", opacidade: 0.6, branca: true }} />}
    </AbsoluteFill>
  );
};
