import React from 'react'
import { Boneco } from '../alinhamento-c08/base'

// Vidente de Shurima como boneco: capuz e lenço vinho, faixa azul (cores do visual oficial do Malzahar). Pés em (x, y), cerca de 215 de altura.
export function Vidente({ x, y, s = 1, sy, passo = 0, giro = 0, o = 1, pose = 'pe' }: { x: number; y: number; s?: number; sy?: number; passo?: number; giro?: number; o?: number; pose?: 'pe' | 'bracos' }) {
  return (
    <Boneco x={x} y={y} s={s} sy={sy} passo={passo} giro={giro} o={o} pose={pose} cor="#2A2338">
      <path d="M -37 -136 Q -46 -206 4 -222 Q 46 -206 37 -136 Q 0 -118 -37 -136 Z" fill="#7A1F3D" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      <path d="M -20 -150 Q -22 -192 2 -196 Q 24 -192 21 -150 Q 0 -142 -20 -150 Z" fill="#B98A6A" />
      <circle cx={-8} cy={-172} r={3.6} fill="#111" /><circle cx={9} cy={-172} r={3.6} fill="#111" />
      <path d="M -27 -72 Q 0 -60 28 -72 L 30 -52 Q 0 -40 -29 -52 Z" fill="#2F6FB3" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <path d="M 12 -54 L 10 -12 L 26 -16 L 25 -56 Z" fill="#2F6FB3" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    </Boneco>
  )
}
