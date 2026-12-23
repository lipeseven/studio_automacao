import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, Desenho, num, quica, suave, Tela, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Leva até ela',
  descricao: 'Pelo pé de uma arte escura em tela cheia, um jovem ampara um homem ferido, passo a passo; quando chegam, a figura enorme acende em violeta por cima dos dois. Para quem busca ajuda de algo maior.',
  motor: 'remotion',
  campos: { ...arte, brilho: num('Claridade da arte (1 = original)', 1.5), tempoLeva: num('Começam a andar em (s)', 0.84), tempoChega: num('Ela acende em (s)', 2.94), luzX: num('Luz, X (0 a 1)', 0.5), luzY: num('Luz, Y (0 a 1)', 0.62) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLeva ?? 0.84, tc = campos.tempoChega ?? 2.94, entra = P(0, 0.6, suave), anda = P(tl, Math.max(0.6, tc - tl), suave), luz = P(tc - 0.1, 0.6), para = P(tc, 0.35, quica)
  const x = -240 + entra * 400 + anda * 720, move = (entra < 1 || (anda > 0 && anda < 1)), manca = Math.abs(Math.sin(T * 6)), passo = move ? Math.sin(T * 6) * 30 || 1 : 0
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${(campos.brilho ?? 1.5) * (0.75 + luz * 0.45)})`}>
      <Brilho x={(campos.luzX ?? 0.5) * 1920} y={(campos.luzY ?? 0.62) * 1080} r={260 + luz * 420 + Math.sin(T * 5) * 16} o={0.18 + luz * 0.7} cor={VIOLETA} />
      <Desenho>
        <path d="M 0 1080 L 0 1030 Q 420 1000 960 1022 T 1920 1008 L 1920 1080 Z" fill="#07050C" />
        <g transform={`translate(${x} ${1036 - (move ? manca * 12 : 0)})`}>
          <Boneco x={0} y={0} s={1.25} cor={luz > 0.5 ? '#5A3420' : '#2B1A12'} passo={passo} giro={move ? 6 : 0} pose={para > 0.5 ? 'joelho' : 'pe'} />
          <Boneco x={112} y={2} s={1.4} cor={luz > 0.5 ? '#2E3A48' : '#141B24'} passo={passo ? -passo * 0.6 : 0} giro={-17 + manca * 5 * (move ? 1 : 0) + para * 5}><path d="M -26 -186 Q 0 -206 28 -184 L 28 -168 Q 0 -184 -26 -170 Z" fill="#E9E4D8" stroke="#111" strokeWidth={4} /><path d="M 4 -170 Q 22 -166 18 -150 Z" fill="#D65A2E" /></Boneco>
          <path d="M 24 -138 Q 60 -178 100 -152" stroke="#2B1A12" strokeWidth={17} fill="none" strokeLinecap="round" opacity={1 - para} />
        </g>
      </Desenho>
    </Tela>
  )
}
