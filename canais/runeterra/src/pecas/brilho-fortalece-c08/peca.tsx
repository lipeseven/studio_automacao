import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Desenho, Tela, Texto, cam, limita, mix, num, quica, rnd, solta, suave, txt, useArte, useCena, type C, type Pt } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Brilhos que fortalecem',
  descricao: 'Arte em tela cheia: um aviso bate na tela e sai; pequenas criaturas de luz acordam e flutuam, depois mergulham uma a uma nas barbatanas que rondam embaixo, e cada barbatana cresce a cada luz que recebe. Para quem alimenta o perigo.',
  motor: 'remotion',
  campos: {
    ...cam(), aviso: txt('Palavra do aviso'), tempoAviso: num('O aviso bate em (s)', 0.94), tempoAvisoSai: num('O aviso sai em (s)', 1.75),
    tempoBrilham: num('As criaturas de luz acordam em (s)', 2.36), tempoFortalece: num('Elas mergulham nas barbatanas em (s)', 4.28), nome: txt('Nome dos que crescem'), tempoNome: num('Nome em (s)', 5.22),
  },
}

const FERAS: [number, number, number][] = [[430, 1090, 1], [990, 1110, 1.25], [1540, 1085, 0.95]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.2)
  const tb = campos.tempoBrilham ?? 2.36, tf = campos.tempoFortalece ?? 4.28
  const av = P(campos.tempoAviso, 0.28, quica), sai = P(campos.tempoAvisoSai, 0.7, suave), n = P(campos.tempoNome, 0.35, quica)
  const luzes = Array.from({ length: 12 }, (_, i) => {
    const j = i % 3, nasce = P(tb + i * 0.07, 0.45, quica), vai = P(tf + i * 0.075, 0.42, (t) => t * t), alvo = FERAS[j]
    const casa: Pt = [230 + ((i * 397) % 1480) + Math.sin(T * 1.7 + i) * 46, 230 + rnd(i + 3) * 430 + Math.cos(T * 2.1 + i * 2) * 34]
    return { j, nasce, vai, x: mix(casa[0], alvo[0] + Math.sin(T * 1.3 + j) * 40, vai), y: mix(casa[1], alvo[1] - 130, vai) - Math.sin(vai * Math.PI) * 90 }
  })
  const forca = FERAS.map((_, j) => luzes.filter((l) => l.j === j).reduce((s, l) => s + limita((l.vai - 0.8) * 5), 0) / 4)
  const surge = P(tb + 0.55, 0.7, solta)
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(campos.tempoAviso, 16) + Math.sin(T * 50) * 5 * forca[1]}>
      {luzes.map((l, i) => <Brilho key={i} x={l.x} y={l.y} r={105 * l.nasce * (1 - l.vai * 0.5)} o={l.vai < 1 ? 0.8 + Math.sin(T * 6 + i) * 0.2 : 0} cor="255,120,225" />)}
      <Desenho>
        {FERAS.map(([x, y, s], j) => surge > 0 ? (
          <g key={j} transform={`translate(${x + Math.sin(T * 1.3 + j) * 40} ${y + (1 - surge) * 260}) rotate(${Math.sin(T * 2 + j) * 3}) scale(${s * (1.05 + quica(forca[j]) * 0.95)})`} strokeLinejoin="round">
            <path d="M -110 30 Q -52 -34 -10 -168 Q 24 -196 74 -188 Q 36 -122 92 30 Z" fill="#120A20" stroke="#8E4BE0" strokeWidth={5} />
            <path d="M -50 -8 Q -12 -66 12 -146 M 6 -4 Q 22 -52 34 -110 M 46 -2 Q 46 -30 50 -58" fill="none" stroke={forca[j] > 0 ? '#FF9BEF' : '#4E3A8A'} strokeWidth={7 + 5 * forca[j]} strokeLinecap="round" opacity={0.7 + 0.3 * Math.sin(T * 12 + j)} />
          </g>
        ) : null)}
        {luzes.map((l, i) => l.nasce > 0 && l.vai < 1 ? (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${Math.sin(T * 2 + i) * 22}) scale(${l.nasce * (0.85 + rnd(i) * 0.4) * (1 - l.vai * 0.45)})`}>
            {[-1, 1].map((d) => <path key={d} transform={`scale(${d * (0.45 + 0.55 * Math.abs(Math.sin(T * 11 + i)))} 1)`} d="M 3 0 Q 20 -40 46 -30 Q 50 -4 24 4 Q 40 18 24 30 Q 8 24 3 4 Z" fill="#FFC4F6" stroke="#C04DFF" strokeWidth={4} strokeLinejoin="round" />)}
            <path d="M 0 -16 L 0 22" stroke="#fff" strokeWidth={9} strokeLinecap="round" />
          </g>
        ) : null)}
      </Desenho>
      <Texto x={960} y={870} tam={210} claro o={av * (1 - sai)} esc={mix(1.7, 1, av)} giro={-4} dy={sai * 120}>{campos.aviso}</Texto>
      <Texto x={960} y={620} tam={170} claro o={n} dy={(1 - n) * 80}>{campos.nome}</Texto>
    </Tela>
  )
}
