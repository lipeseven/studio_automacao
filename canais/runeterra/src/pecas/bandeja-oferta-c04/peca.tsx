import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, Texto, cam, num, pag, quica, solta, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Oferta na bandeja',
  descricao: 'Página branca: ao lado da arte, uma bandeja coberta desliza, treme de suspense e a tampa voa na palavra, mostrando servida a palavra oferecida.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), oferta: txt('O que está na bandeja'), tempoBandeja: num('A bandeja chega em (s)', 0.3), tempoTreme: num('A tampa treme em (s)', 1.2), tempoAbre: num('A tampa voa em (s)', 2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const ta = campos.tempoAbre ?? 2, entra = P(0, 0.45, quica), chega = P(campos.tempoBandeja, 0.55, quica), abre = P(ta, 0.55, solta), serve = P(ta, 0.45, quica)
  const treme = P(campos.tempoTreme, 0.4) * (1 - abre) * Math.sin(T * 38) * 2.4
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={110} y={270} w={760} h={620} origem="50% 100%" transform={`translateX(${(1 - entra) * -1000}px) rotate(${Math.sin(T * 2) * 0.8 + serve * 2.5}deg)`} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - chega) * 1100}px)` }}>
        <Desenho>
          {[-150, 0, 150].map((k, i) => <Risca key={k} d={`M ${1400 + k} 600 q ${28 * Math.sin(T * 3 + i)} -46 0 -92 q ${-28 * Math.sin(T * 3 + i)} -46 0 -92`} q={P(ta + 0.15 + i * 0.08, 0.6)} w={9} o={0.35} />)}
          <path d="M 1010 838 Q 1400 868 1790 838 Q 1770 902 1400 908 Q 1030 902 1010 838 Z" fill="#AEB6C2" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <ellipse cx={1400} cy={838} rx={390} ry={36} fill="#D9DFE7" stroke="#111" strokeWidth={9} />
        </Desenho>
        <Texto x={1400} y={740 + Math.sin(T * 4) * 4 * serve} tam={122} o={serve} esc={0.6 + 0.4 * serve}>{campos.oferta}</Texto>
        <Desenho>
          <g transform={`translate(${abre * 260} ${-abre * 1050}) rotate(${treme + abre * 38} 1400 830)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            <circle cx={1400} cy={462} r={27} fill="#C98A1E" /><path d="M 1052 834 Q 1062 492 1400 486 Q 1738 492 1748 834 Q 1400 868 1052 834 Z" fill="#C3CAD5" />
            <path d="M 1136 754 Q 1158 614 1268 560" fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" />
          </g>
        </Desenho>
      </div>
    </Pagina>
  )
}
