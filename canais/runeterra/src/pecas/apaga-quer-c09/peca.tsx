import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Olhos, Tela, Texto, Topo, borrao, cai, cam, caminho, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Apaga tudo, depois quer tudo',
  descricao: 'Arte em tela cheia esfregada por uma borracha até a página ficar em branco; no branco nasce um buraco com olhos que, em vez de apagar, puxa a palavra para si e toma a tela. Para opor quem destrói a quem deseja.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoApaga: num('A borracha apaga em (s)', 0.84), tempoNasce: num('O buraco nasce em (s)', 1.9), palavra: txt('Palavra puxada'), tempoPalavra: num('Palavra em (s)', 2.66), tempoEngole: num('O buraco toma a tela em (s)', 3.06) },
}

const ZIG: Pt[] = [[-160, 120], [2060, 40], [-140, 380], [2060, 330], [-140, 650], [2060, 620], [-140, 930], [2080, 900], [900, 1120]]
const COMP = ZIG.slice(1).map((p, i) => Math.hypot(p[0] - ZIG[i][0], p[1] - ZIG[i][1])), TOTAL = COMP.reduce((s, v) => s + v, 0)
function ate(q: number): Pt[] {
  let r = q * TOTAL
  const p: Pt[] = [ZIG[0]]
  for (let i = 0; i < COMP.length && r > 0; i++) { const f = Math.min(1, r / COMP[i]); p.push([mix(ZIG[i][0], ZIG[i + 1][0], f), mix(ZIG[i][1], ZIG[i + 1][1], f)]); r -= COMP[i] }
  return p
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoApaga ?? 0.84, tn = campos.tempoNasce ?? 1.9, dur = Math.max(0.4, tn - ta - 0.12), fundo = identidade.paleta.fundo ?? '#fff'
  const q = P(ta, dur, suave), branco = P(ta + dur * 0.86, 0.12), nasce = P(tn, 0.45, quica), pal = P(campos.tempoPalavra, 0.25, quica), engole = P(campos.tempoEngole, 0.34, cai)
  const p = ate(q), [bx, by] = p[p.length - 1], r = nasce * 120 * (1 + Math.sin(T * 9) * 0.05) + pal * 60 + engole * 1500
  return (
    <Tela src={campos.imagem} a={a} dx={Math.sin(T * 46) * 5 * q * (1 - branco)}>
      {q > 0 ? <Desenho>
        <path d={`M ${p.map(([x, y]) => `${x} ${y}`).join(' L ')}`} fill="none" stroke={fundo} strokeWidth={330} strokeLinejoin="round" strokeLinecap="round" />
      </Desenho> : null}
      <AbsoluteFill style={{ background: fundo, opacity: branco }} />
      <Topo campos={campos} o={P(ta + dur, 0.2)} />
      <Desenho>
        {q > 0 && q < 1 ? <g transform={`translate(${bx} ${by}) rotate(-18)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -120 -70 L 40 -76 L 44 74 L -116 78 Z" fill="#E98AA6" /><path d="M 40 -76 L 150 -72 L 146 78 L 44 74 Z" fill="#4A66B8" />
          {Array.from({ length: 7 }, (_, i) => { const u = (T * 3 + rnd(i)) % 1; return <path key={i} d={`M ${-130 - u * 140 * rnd(i + 3)} ${70 + u * 170} q 14 -12 30 2`} fill="none" strokeWidth={8} opacity={1 - u} /> })}
        </g> : null}
        {nasce > 0 ? Array.from({ length: 14 }, (_, i) => { const g = (i / 14) * Math.PI * 2 + rnd(i), u = 1 - ((T * 1.6 + rnd(i + 5)) % 1), d1 = r + 40 + u * 420, d2 = d1 + 30 + u * 70; return <path key={i} d={`M ${960 + Math.cos(g) * d1} ${590 + Math.sin(g) * d1 * 0.7} L ${960 + Math.cos(g) * d2} ${590 + Math.sin(g) * d2 * 0.7}`} stroke="#111" strokeWidth={8} strokeLinecap="round" opacity={nasce * Math.sin(u * Math.PI) * 0.8} /> }) : null}
      </Desenho>
      <Texto x={960} y={270 + engole * 260} tam={170} o={pal} esc={mix(0.5, 1, pal) * (1 - engole * 0.7)}>{campos.palavra}</Texto>
      {r > 1 ? <Desenho><path d={caminho(borrao(960, 610, r * 1.25, r * 0.92, 6, 0.2, 40, T * 2))} fill={ABISMO} stroke="#111" strokeWidth={12} strokeLinejoin="round" /><Olhos x={960} y={610} s={1.9 + pal * 0.9 + engole * 3} q={P(tn + 0.25, 0.2)} /></Desenho> : null}
    </Tela>
  )
}
