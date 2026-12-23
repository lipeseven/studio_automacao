import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, ASA, C, Desenho, num, pag, Pagina, Penas, quica, Quadro, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro ganha asas',
  descricao: 'Asas escuras brotam de trás do quadro e o erguem; ele se sacode para se livrar delas e não consegue. Para dons indesejados.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoAsas: num('As asas brotam em (s)', 0.6), tempoRecusa: num('O quadro se sacode em (s)', 1.7) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAsas ?? 0.6, tr = campos.tempoRecusa ?? 1.7
  const entra = P(0, 0.45, quica), abre = P(ta, 0.45, quica), rec = P(tr, 0.2) * (1 - P(tr + 1, 0.5))
  const bate = Math.sin(T * (5 + rec * 6)) * 0.14 * abre, sobe = abre * (-34 + Math.sin(T * 5) * 12), sac = Math.sin((T - tr) * 26) * rec
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${sac * 26} ${sobe})`}>
          {[1, -1].map((k) => <g key={k} transform={`translate(${960 + k * 330} 820) rotate(${-k * bate * 60}) scale(${k * 2.7 * abre} ${2.7 * (0.35 + 0.65 * abre + bate)})`}><path d={ASA} fill="#3A1758" stroke="#111" strokeWidth={4} strokeLinejoin="round" /><path d="M 30 -100 Q 60 -180 150 -214 M 34 -92 Q 80 -140 140 -168" stroke="#8A3FC4" strokeWidth={5} fill="none" strokeLinecap="round" /></g>)}
        </g>
        <Penas T={T} t0={ta + 0.1} n={9} cor="#4B2370" x0={250} x1={1700} y0={300} v={260} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={560} y={230} w={800} h={740} transform={`translate(${sac * 30}px, ${sobe + (1 - entra) * 1000}px) rotate(${sac * 5}deg)`} />
    </Pagina>
  )
}
