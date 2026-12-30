// Teste dos cinco efeitos em Monza na chuva (sem voz nem som). A legenda só diz qual efeito olhar, com o kit de sempre.
// Fotos: instante + 100 = tudo desligado (o "antes"); + 200, 300, 400, 500, 600 = só spray, asfalto, lente, faíscas e freio, placar.
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { PlacarEF1 } from "../../../src/comum/efeitos_ef1/placar";
import { Legenda, type Palavra } from "../../../src/comum/kit";
import { NADA, TUDO, cena, kmh, naLente, passou, type Liga } from "./cenas";
import { fotografar } from "./reflexo";
import { aplicar, limpar, montar, semSombra, type Palco } from "./palco";
import { naTela } from "./rig";
import VIDEO from "./video.json";

export const DURACAO = VIDEO.duracao;
const MODOS: Liga[] = [TUDO, NADA, { ...NADA, spray: true }, { ...NADA, molhado: true }, { ...NADA, lente: true }, { ...NADA, faiscas: true, freio: true }, { ...NADA, placar: true }];
const NOMES = ["tudo", "nada", "spray", "molhado", "lente", "faiscas e freio", "placar"];
const fala = (t: number, s: string): Palavra[] => s.split(" ").map((x, i) => ({ t: x, i: t + i * 0.16, f: t + i * 0.16 + 0.15 }));
const TEXTO: Palavra[] = [...fala(0.4, "Gotas na lente."), ...fala(2.4, "Spray dos pneus."), ...fala(5.2, "Asfalto molhado."), ...fala(8.9, "Faíscas no assoalho."), ...fala(10.6, "Freio em brasa!"), ...fala(12.5, "Passou!"), ...fala(17.4, "Primeiro lugar.")];

export const Filme: React.FC<{ amostras: number; auditar?: boolean; provas?: boolean; lista?: number[] }> = ({ amostras, auditar, provas, lista: folha }) => {
  const ref = useRef<HTMLCanvasElement>(null), palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const q = useCurrentFrame(), bruto = folha ? (folha[q] ?? 0) : q / 60, modo = Math.min(MODOS.length - 1, Math.floor(bruto / 100)), t = bruto - modo * 100, L = MODOS[modo];
  const [alca] = useState(() => delayRender("teste dos efeitos", { timeoutInMilliseconds: 280000 }));
  useLayoutEffect(() => {
    if (!palco.current) {
      if (!pronto) void montar(ref.current!).then((p) => { palco.current = p; setPronto(true); }, (e) => { console.error("ERRO_MONTAR " + (e as Error).stack); });
      return;
    }
    const p = palco.current, N = Math.max(1, amostras);
    const quadro = (liga: Liga, n: number) => {
      limpar(p, t); cena(p, t, liga); const velo = p.e.velo; // lido antes: como argumento direto viria o do quadro anterior
      p.lente.por(t, liga.lente ? naLente(t) : 0);
      p.rev.quadro(Array.from({ length: n }, (_, i) => ({ peso: 1 / n, desenha: () => {
        const ts = t - ((i / n) * 0.5) / 60; limpar(p, ts); cena(p, ts, liga, t); aplicar(p, ts, i, n); fotografar(p, i, n);
        return { cena: p.cena, cam: p.cam };
      } })), velo);
    };
    try {
      if (provas) { // custo de cada efeito: ms do quadro inteiro (com leitura da placa no fim)
        const g = p.r.getContext(), px = new Uint8Array(4), mede = (l: Liga) => { const um = () => { quadro(l, N); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }; um(); um(); const a = performance.now(); for (let i = 0; i < 12; i++) um(); return (performance.now() - a) / 12; };
        mede(TUDO); mede(NADA); // aquece: as primeiras medidas saem altas
        const base = mede(NADA); console.error(`CUSTO t=${t.toFixed(1)} am=${N}: nada ${base.toFixed(0)}ms | ` + MODOS.map((l, i) => (i === 1 ? "" : `${NOMES[i]} ${(mede(l) - base).toFixed(0)}`)).filter(Boolean).join(" | "));
      }
      if (auditar && q === 0) { // o filme todo, sem desenhar: carro no quadro fora do mapa da sombra fina
        let ruins = 0, n = 0; for (let x = 0; x < DURACAO; x += 0.1) { n++; limpar(p, x); cena(p, x, TUDO); aplicar(p, x, 0, 1); const { ruins: r } = semSombra(p, naTela); if (r.length) { ruins++; console.error(`SEM_SOMBRA ${x.toFixed(1)} ${r.join(" ")}`); } } console.error(`AUDITORIA ${ruins} de ${n} instantes`);
      }
      quadro(L, N);
    } catch (e) { console.error("ERRO_CENA " + t.toFixed(2) + " " + (e as Error).stack); }
    p.r.getContext().finish();
    continueRender(alca);
  });
  const tel = palco.current?.tel;
  return (
    <AbsoluteFill style={{ background: "#8b9cab" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", width: 1080, height: 1920 }} />
      {tel && L.placar && <PlacarEF1 t={t} posicoes={[[0, 2], [passou(), 1]]} kmh={kmh(tel, t)} />}
      {tel && modo === 0 && <LegendaEm t={t} />}
    </AbsoluteFill>
  );
};
/** A Legenda do kit lê o quadro corrente; nas fotos soltas o instante é outro, então as palavras são deslocadas. */
const LegendaEm: React.FC<{ t: number }> = ({ t }) => {
  const q = useCurrentFrame() / 60, dt = q - t; let k = 0; TEXTO.forEach((p, i) => { if (p.i <= t) k = i; }); const ini = (() => { let i = k; while (i > 0 && !/[.!]$/.test(TEXTO[i - 1].t)) i--; return i; })(); let fim = k; while (!/[.!]$/.test(TEXTO[fim].t)) fim++;
  if (t < TEXTO[0].i || t > TEXTO[fim].f + 1.7) return null;
  return <Legenda palavras={TEXTO.slice(ini, fim + 1).map((p) => ({ ...p, i: p.i + dt, f: p.f + dt }))} estilo={{ branca: true }} />;
};
