import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Desenho, num, pag, Pagina, Penas, quica, Quadro, ROXO, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Parte calada',
  descricao: 'Uma figura pequena no chão pergunta para um quadro que paira; o quadro não responde, a interrogação cai no chão e ele sobe para fora da tela soltando penas. Para quem vai embora sem dizer nada.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoCala: num('A pergunta cai em (s)', 0.52), tempoVai: num('O quadro vai embora em (s)', 1.74) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCala ?? 0.52, tv = campos.tempoVai ?? 1.74, entra = P(0, 0.4), per = P(0.05, 0.3, quica), queda = P(tc + 0.25, 0.4, cai), vai = P(tv, 0.95, cai), agacha = P(tv - 0.25, 0.25), triste = P(tv + 0.5, 0.3)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><Traco de={[120, 1030]} ate={[1800, 1026]} q={1} s={8} /></Desenho>
      <Quadro src={campos.imagem} a={a} x={450} y={150} w={1020} h={600} transform={`translateY(${(1 - entra) * -760 + Math.sin(T * 2.6) * 10 + agacha * 26 - vai * 980}px) rotate(${P(tc, 0.5) * -2.5 + vai * 7}deg)`} filtro={`brightness(${1 + vai * 0.2})`} />
      <Desenho>
        <Penas T={T} t0={tv + 0.15} n={11} x0={450} x1={1500} y0={320} v={300} />
        <Boneco x={960} y={1026} s={1.05} cor="#3A1758" asas={ROXO} abre={0.75 + Math.sin(T * 3) * 0.05 - triste * 0.35} pose={triste > 0.5 ? 'joelho' : 'pe'} />
        <g transform={`translate(${1130 + queda * 90} ${840 + queda * 150 + abalo(tc + 0.65, 8)}) rotate(${queda * 96}) scale(${per})`}>
          <path d="M -34 -40 Q -34 -88 6 -88 Q 50 -84 42 -40 Q 36 -10 6 2 L 4 26" stroke="#111" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={4} cy={62} r={14} fill="#111" />
        </g>
      </Desenho>
    </Pagina>
  )
}
