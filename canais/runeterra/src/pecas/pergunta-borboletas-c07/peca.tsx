import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Desenho, num, quica, Risca, rnd, suave, Tela, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Pergunta com borboletas',
  descricao: 'Borboletas luminosas levantam voo da arte em tela cheia enquanto um ponto de interrogação enorme é riscado à mão ao lado do rosto. Para anunciar uma pergunta difícil.',
  motor: 'remotion',
  campos: { ...arte, tempoPergunta: num('A interrogação é riscada em (s)', 0.48), posX: num('Interrogação, X (0 a 1)', 0.8) },
}

const D = 'M -120 -150 Q -110 -300 30 -296 Q 176 -280 150 -130 Q 130 -30 30 10 Q -8 40 0 130'
export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const t0 = campos.tempoPergunta ?? 0.48, q = P(t0, 0.55, suave), ponto = P(t0 + 0.5, 0.3, quica), x = (campos.posX ?? 0.8) * 1920
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 - q * 0.15})`}>
      <Desenho>
        {Array.from({ length: 9 }, (_, i) => {
          const t = T * (0.8 + rnd(i) * 0.5), bate = Math.abs(Math.sin(T * 13 + i * 2)), bx = 120 + rnd(i + 3) * 1000 + t * (180 + rnd(i) * 220), by = 1000 - rnd(i + 7) * 560 - t * 170 + Math.sin(T * 4 + i) * 40
          return <g key={i} transform={`translate(${bx} ${by}) rotate(${18 + Math.sin(T * 3 + i) * 14}) scale(${0.7 + rnd(i + 1) * 0.6})`} opacity={Math.min(1, T * 4)}>{[1, -1].map((k) => <path key={k} transform={`scale(${k * (0.25 + 0.75 * bate)} 1)`} d="M 0 0 Q 26 -50 58 -34 Q 60 0 0 4 Q 44 14 30 40 Q 8 40 0 8 Z" fill="#39B6FF" stroke="#BDEBFF" strokeWidth={4} strokeLinejoin="round" />)}</g>
        })}
        <g transform={`translate(${x} 560) rotate(${Math.sin(T * 5) * 2 + 4}) scale(1.25)`}>
          <Risca d={D} q={q} w={74} /><Risca d={D} q={q} cor="#fff" w={46} />
          <circle cy={226} r={42 * ponto} fill="#fff" stroke="#111" strokeWidth={14} />
        </g>
      </Desenho>
    </Tela>
  )
}
