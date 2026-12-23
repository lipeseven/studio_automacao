import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Desenho, num, pag, Pagina, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Pergaminho e cume',
  descricao: 'Um documento largo se desenrola do centro para os lados e um cume sobe na frente dele com um condenado de joelhos no topo. Para retomar um caso já contado.',
  motor: 'remotion',
  campos: { ...pag, ...arte, lugar: txt('Nome do lugar'), tempoCume: num('O condenado sobe em (s)', 1.1), tempoLugar: num('O nome entra em (s)', 1.9) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const abre = P(0, 0.85, suave), sobe = P(campos.tempoCume, 0.5, quica), nome = P(campos.tempoLugar, 0.4, quica), w = 1500, borda = (w / 2) * abre
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={210} y={150} w={w} h={650} recorte={`inset(0 ${(1 - abre) * 50}% 0 ${(1 - abre) * 50}%)`} />
      <Desenho>
        {[-1, 1].map((k) => <g key={k} transform={`translate(${960 + k * (borda + 8)} 0)`} stroke="#111" strokeWidth={7}><rect x={-20} y={128} width={40} height={694} rx={18} fill="#8A5A3A" /><circle cy={122} r={25} fill="#C98A1E" /><circle cy={828} r={25} fill="#C98A1E" /></g>)}
        <g transform={`translate(0 ${(1 - sobe) * 620})`}>
          <Boneco x={960} y={596 + Math.sin(T * 9) * 2} s={1.15} pose="joelho" cor="#1A1420"><path d="M 34 -92 L 70 -88 L 62 -112" stroke="#9AA0AC" strokeWidth={9} fill="none" /></Boneco>
          <path d="M 420 1100 L 560 930 L 640 900 L 760 720 L 830 690 L 890 590 L 1010 596 L 1090 700 L 1150 726 L 1270 890 L 1370 940 L 1500 1100 Z" fill="#59607A" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
          <path d="M 890 590 L 1010 596 L 1060 662 L 990 640 L 950 700 L 900 650 L 852 668 Z" fill="#fff" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
        </g>
      </Desenho>
      <Texto x={960} y={960} tam={96} claro o={nome} dy={(1 - nome) * 90}>{campos.lugar}</Texto>
    </Pagina>
  )
}
