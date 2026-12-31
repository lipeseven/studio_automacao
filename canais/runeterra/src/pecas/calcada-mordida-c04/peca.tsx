import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Risca, Tela, Texto, cam, naTela, num, quica, rnd, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Parada na calçada, depois mordida',
  descricao: 'Tela cheia: uma calçada é riscada à mão embaixo de uma figura sentada, com uma palavra em cima; depois a câmera abre e a própria tela é comida a dentadas pelas bordas, até sobrar a palavra final.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.857),
    calcadaY: num('Altura da calçada na arte (0 a 1)', 0.43), palavra: txt('Palavra em cima da figura'), tempoPalavra: num('Palavra em (s)', 1.4), tempoCalcada: num('A calçada é riscada em (s)', 2.1), tempoSaem: num('Palavra e calçada saem em (s)', 3.2),
    temposMordidas: txt('Mordidas em (s, separadas por espaço; até 4)', '4.7 5 5.3 5.9'), final: txt('Palavra final'), tempoFinal: num('Palavra final em (s)', 6.2),
  },
}

// Cada mordida é um grupo de dentadas vindas de um canto: x, y, raio.
const MORDIDAS = [
  [[1930, 40, 190], [1760, -20, 170], [1900, 230, 150], [1610, -50, 130]],
  [[-20, 1040, 200], [150, 1110, 180], [-30, 850, 150], [320, 1130, 130]],
  [[1940, 1010, 210], [1770, 1100, 180], [1920, 810, 150], [1590, 1130, 140]],
  [[-20, 60, 200], [150, -30, 180], [-30, 260, 140], [330, -50, 130]],
]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5), y = naTela(a, campos.proporcaoArte || 1.857)(0, campos.calcadaY ?? 0.43)[1]
  const p = P(campos.tempoPalavra, 0.4, quica), some = P(campos.tempoSaem, 0.7, suave), f = P(campos.tempoFinal, 0.45, quica), tc = campos.tempoCalcada ?? 2.1
  const ts = tempos(campos.temposMordidas).slice(0, 4), treme = ts.reduce((s, t) => s + abalo(t, 13), 0)
  const bocas = ts.flatMap((t, i) => MORDIDAS[i].map(([bx, by, r], j) => [bx, by, r * P(t + j * 0.05, 0.22, quica)])).filter((b) => b[2] > 1)
  const linhas = [`M -20 ${y} Q 500 ${y - 9} 960 ${y + 3} T 1940 ${y - 4}`, `M -20 ${y + 62} Q 520 ${y + 70} 960 ${y + 60} T 1940 ${y + 66}`]
  return (
    <AbsoluteFill>
      <Tela src={campos.imagem} a={a} dx={treme + Math.sin(T * 0.9) * 8} dy={Math.sin(T * 1.2) * 6}>
        <Desenho>
          <g opacity={1 - some}>
            {P(tc, 0.5) > 0 ? <path d={`M -20 ${y} Q 500 ${y - 9} 960 ${y + 3} T 1940 ${y - 4} L 1940 ${y + 66} Q 1400 ${y + 56} 960 ${y + 60} T -20 ${y + 62} Z`} fill="#8E8A99" opacity={0.75 * P(tc + 0.2, 0.4)} /> : null}
            {linhas.map((d, i) => <Risca key={i} d={d} q={P(tc + i * 0.12, 0.5)} cor="#fff" w={9} />)}
            {Array.from({ length: 7 }, (_, i) => <Risca key={i} d={`M ${130 + i * 280 + rnd(i) * 30} ${y + 2} L ${112 + i * 280 + rnd(i) * 30} ${y + 62}`} q={P(tc + 0.25 + i * 0.05, 0.2)} cor="#fff" w={7} />)}
          </g>
        </Desenho>
        <Texto x={960} y={y + 210} tam={138} claro o={p * (1 - some)} dy={(1 - p) * 110 + some * 60}>{campos.palavra}</Texto>
      </Tela>
      <Desenho>
        {bocas.map(([bx, by, r], i) => <circle key={`c${i}`} cx={bx} cy={by} r={r + 10} fill="#111" stroke="#fff" strokeWidth={4} />)}
        {bocas.map(([bx, by, r], i) => <circle key={`b${i}`} cx={bx} cy={by} r={r} fill={identidade.paleta.fundo ?? '#fff'} />)}
        {ts.map((t, i) => { const d = T - t - 0.05, [bx, by] = MORDIDAS[i][0]; return d > 0 && d < 1.2 ? Array.from({ length: 6 }, (_, j) => <path key={`${i}-${j}`} transform={`translate(${bx + (960 - bx) * (0.2 + rnd(i * 9 + j) * 0.35 * (1 + d))} ${by + (540 - by) * (0.3 + rnd(i * 5 + j + 3) * 0.3) + d * d * 950}) rotate(${d * 360 + j * 50}) scale(${1.1 - d * 0.6})`} d="M -16 -8 L 6 -16 L 18 4 L -4 14 Z" fill="#1D1820" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />) : null })}
      </Desenho>
      <Texto x={960} y={540} tam={230} claro o={f} esc={0.4 + 0.6 * f} giro={-3 + Math.sin(T * 3) * 0.8}>{campos.final}</Texto>
    </AbsoluteFill>
  )
}
