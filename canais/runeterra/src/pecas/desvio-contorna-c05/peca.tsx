import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, AREIA_ESCURA, Boneco, Camelo, Desenho, Pagina, Quadro, Texto, Toca, cam, limita, mix, num, pag, quebra, quica, suave, txt, useArte, useCena, type C, type Pt } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Desvio em volta da toca',
  descricao: 'Página branca: a arte numa faixa no alto e, embaixo, a areia vista de cima. Uma caravana armada caminha, a rota reta dá numa toca e o caminho se curva numa volta enorme, enquanto olhos no buraco a acompanham. Para rotas que evitam um perigo.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoDesvio: num('A volta é riscada em (s)', 1.4), distancia: txt('Texto da distância'), tempoDistancia: num('Distância em (s)', 2.06), casa: txt('Nome da toca'), tempoCasa: num('Nome da toca em (s)', 5.2), tempoOlhos: num('Olhos acendem em (s)', 4.18) },
}

const Y = 760
const bez = (a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt => { const m = 1 - t; return [0, 1].map((k) => m * m * m * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t * t * t * d[k]) as Pt }
// Rota: reta, volta por baixo da toca e reta de novo (u de 0 a 1).
const rota = (u: number): Pt => {
  if (u < 0.24) return [mix(-140, 420, u / 0.24), Y]
  if (u < 0.5) return bez([420, Y], [610, Y], [600, 1010], [960, 1010], (u - 0.24) / 0.26)
  if (u < 0.76) return bez([960, 1010], [1320, 1010], [1310, Y], [1500, Y], (u - 0.5) / 0.26)
  return [mix(1500, 2060, (u - 0.76) / 0.24), Y]
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDesvio ?? 1.4, risca = P(td, 1.5, suave), total = quadros / fps
  const lider = mix(0.2, 0.92, T / total), dist = P(campos.tempoDistancia, 0.4, quica), casa = P(campos.tempoCasa, 0.35, quica), olhos = P(campos.tempoOlhos, 0.35)
  const entra = P(0, 0.5, quica)
  const passo = Math.sin(T * 9) * 20
  const fila = [{ d: 0, k: 'g' }, { d: 0.075, k: 'c' }, { d: 0.155, k: 'c' }, { d: 0.23, k: 'g' }]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={240} y={145} w={1440} h={385} transform={`translate(0, ${(1 - entra) * -620}px)`} />
      <Desenho>
        <g transform={`translate(0 ${(1 - entra) * 560})`}>
          <path d="M -40 600 Q 300 548 700 590 T 1400 582 T 1980 590 L 1980 1140 L -40 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
          {[[180, 650, 120], [1560, 650, 150], [1700, 950, 130], [140, 880, 110], [1290, 640, 90]].map(([x, y, w], i) => <path key={i} d={`M ${x} ${y} q ${w / 2} -22 ${w} 0`} fill="none" stroke={AREIA_ESCURA} strokeWidth={7} strokeLinecap="round" />)}
          {/* A rota reta, que passaria por cima da toca. */}
          <path d={`M 440 ${Y} L 1480 ${Y}`} stroke="#8D6B3C" strokeWidth={8} strokeDasharray="18 24" opacity={0.75 * (1 - risca * 0.5)} />
          {Array.from({ length: 74 }, (_, i) => {
            const u = i / 74
            if (i % 2 || u > 0.24 + risca * 0.76) return null
            const [x, y] = rota(u), [x2, y2] = rota(u + 0.0085)
            return <path key={i} d={`M ${x} ${y} L ${x2} ${y2}`} stroke="#111" strokeWidth={12} strokeLinecap="round" />
          })}
          <Toca x={960} y={Y} r={150 + abalo(campos.tempoOlhos, 8)} achata={0.5} s={4} olhos={olhos} olhar={limita((rota(lider)[0] - 700) / 520) * 70 - 35} />
          {fila.map((f, i) => {
            const [x, y] = rota(lider - f.d)
            return f.k === 'c' ? <Camelo key={i} x={x} y={y} s={0.72} T={T + i} /> : <Boneco key={i} x={x} y={y} s={0.62} passo={passo * (i ? -1 : 1)} cor="#5A2E1C"><path d="M 42 -10 L 46 -236" stroke="#111" strokeWidth={9} strokeLinecap="round" /><path d="M 32 -232 L 47 -284 L 62 -232 Z" fill="#D8DEE8" stroke="#111" strokeWidth={6} strokeLinejoin="round" /></Boneco>
          })}
        </g>
      </Desenho>
      <Texto x={330} y={985} tam={66} claro o={dist} dy={(1 - dist) * 60} giro={-2}>{quebra(campos.distancia)}</Texto>
      <Texto x={960} y={632} tam={84} claro o={casa} esc={mix(1.5, 1, casa)} giro={2}>{quebra(campos.casa)}</Texto>
    </Pagina>
  )
}
