import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cam, limita, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Furo preciso nos rostos',
  descricao: 'Página branca: cinco rostos calmos sobem em fila e nem piscam quando uma mão acena diante deles; depois o olho esquerdo de cada um vira um furo redondo na página, por onde a arte do culpado espia, e uma linha de medida passa por todos.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Arte dentro dos furos'), tempoRostos: num('Os rostos sobem em (s)', 0.5),
    palavra1: txt('Palavra 1'), tempo1: num('Palavra 1 em (s)', 2.26), palavra2: txt('Palavra 2'), tempo2: num('Palavra 2 em (s)', 3.22), palavra3: txt('Palavra 3'), tempo3: num('Palavra 3 em (s)', 3.92),
    tempoMao: num('A mão acena em (s)', 3.92), tempoSaem: num('As palavras saem em (s)', 5.28), falta: txt('O que falta'), tempoFalta: num('O que falta em (s)', 6.14), tempoFuro: num('Os olhos somem em (s)', 6.14), tempoMede: num('As marcas de medida surgem em (s)', 7.02), tempoLinha: num('A linha passa por todos em (s)', 7.82),
  },
}

const GENTE = [
  { pele: '#C98F63', cabelo: '#3A2418', d: 'M -128 -30 Q -140 -168 0 -172 Q 140 -168 128 -30 Q 96 -104 0 -108 Q -96 -104 -128 -30 Z' },
  { pele: '#E2B48C', cabelo: '#B9B4AC', d: 'M -126 -20 Q -150 -150 -30 -166 Q 60 -196 120 -110 Q 142 -60 126 -10 Q 90 -90 20 -112 Q -80 -110 -126 -20 Z' },
  { pele: '#9C6843', cabelo: '#1D1714', d: 'M -130 120 Q -176 -170 0 -178 Q 176 -170 130 120 Q 120 -60 70 -98 Q -10 -120 -76 -92 Q -120 -60 -130 120 Z' },
  { pele: '#D9A47A', cabelo: '#7A3B1E', d: 'M -128 -24 Q -120 -176 10 -170 Q 134 -160 128 -24 Q 60 -60 40 -112 Q -30 -60 -128 -24 Z' },
  { pele: '#B67C52', cabelo: '#4A2C1C', d: 'M -128 -44 Q -134 -150 -60 -168 Q 0 -200 60 -168 Q 134 -150 128 -44 Q 100 -112 0 -116 Q -100 -112 -128 -44 Z' },
]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.46)
  const tr = campos.tempoRostos ?? 0.5, tf = campos.tempoFuro ?? 6.14, tm = campos.tempoMede ?? 7.02, tw = campos.tempoMao ?? 3.92
  const sai = P(campos.tempoSaem, 0.75, suave), falta = P(campos.tempoFalta, 0.4, quica), linha = P(campos.tempoLinha, 0.65, suave)
  const xs = [250, 605, 960, 1315, 1670], y = (i: number) => 540 + (1 - P(tr + i * 0.2, 0.7, solta)) * 800 + Math.sin(T * 1.9) * 7
  const acena = limita((T - tw) / 1.5), mx = mix(-160, 2080, suave(acena))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {GENTE.map((g, i) => (
          <g key={i} transform={`translate(${xs[i]} ${y(i)})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
            <path d="M -150 330 Q -140 190 -50 176 L 50 176 Q 140 190 150 330 Z" fill={['#6E7F5C', '#7A5C7E', '#8C5A3C', '#4E6E86', '#8A7A4A'][i]} />
            <path d="M -42 120 L -42 186 Q 0 214 42 186 L 42 120 Z" fill={g.pele} />
            <path d="M -126 -30 Q -134 -156 0 -160 Q 134 -156 126 -30 Q 122 130 0 152 Q -122 130 -126 -30 Z" fill={g.pele} />
            <path d={g.d} fill={g.cabelo} />
            {[-56, 56].map((ex) => <g key={ex} transform={`translate(${ex} -6)`}><path d="M -32 0 Q 0 -24 32 0 Q 0 24 -32 0 Z" fill="#fff" strokeWidth={6} /><circle r={11} fill="#111" stroke="none" /><path d="M -34 -4 Q 0 -30 34 -4" fill={g.pele} strokeWidth={8} /></g>)}
            <path d="M 0 14 Q 14 44 -6 48" fill="none" strokeWidth={6} /><path d="M -36 88 Q 0 106 36 88" fill="none" strokeWidth={8} />
          </g>
        ))}
        {acena > 0 && acena < 1 ? (
          <g transform={`translate(${mx} 430) rotate(${Math.sin(T * 15) * 17} 0 620)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            <path d="M -44 700 L -40 110 L 40 110 L 44 700 Z" fill="#2B2D42" /><path d="M -50 110 Q -64 40 -52 -20 L -56 -96 Q -42 -118 -28 -96 L -24 -40 L -20 -124 Q -4 -144 10 -124 L 12 -42 L 24 -112 Q 42 -126 50 -104 L 44 -20 L 70 -52 Q 92 -60 92 -34 Q 78 40 46 110 Z" fill="#D9A47A" />
          </g>
        ) : null}
      </Desenho>
      {xs.map((x, i) => { const q = P(tf + i * 0.07, 0.3, quica); return q > 0 ? <Quadro key={i} src={campos.imagem} a={a} x={x + 56 - 52} y={y(i) - 6 - 52} w={104} h={104} redondo transform={`scale(${q})`} /> : null })}
      <Desenho>
        {xs.map((x, i) => { const q = P(tm + i * 0.08, 0.3, solta); return q > 0 ? <g key={i} transform={`translate(${x + 56} ${y(i) - 6})`} stroke="#111" strokeWidth={6} fill="none" strokeLinecap="round"><circle r={74} strokeDasharray="13 12" opacity={q} transform={`rotate(${(1 - q) * -90})`} />{[0, 90, 180, 270].map((g) => <path key={g} transform={`rotate(${g})`} d={`M 0 -64 L 0 ${-64 - 34 * q}`} strokeWidth={8} />)}</g> : null })}
        {linha > 0 ? <><path d={`M 60 ${y(2) - 6} L ${mix(60, 1860, linha)} ${y(2) - 6}`} stroke="#111" strokeWidth={16} /><path d={`M 60 ${y(2) - 6} L ${mix(60, 1860, linha)} ${y(2) - 6}`} stroke="#fff" strokeWidth={7} strokeDasharray="26 16" /></> : null}
      </Desenho>
      {[[campos.palavra1, campos.tempo1, 430], [campos.palavra2, campos.tempo2, 940], [campos.palavra3, campos.tempo3, 1480]].map(([t, t0, x], i) => { const q = P(t0, 0.4, solta); return <Texto key={i} x={x} y={968} tam={100} o={q * (1 - sai)} dy={(1 - q) * 50 + sai * 50}>{t}</Texto> })}
      <Texto x={960} y={968} tam={112} o={falta} dy={(1 - falta) * 50}>{campos.falta}</Texto>
    </Pagina>
  )
}
