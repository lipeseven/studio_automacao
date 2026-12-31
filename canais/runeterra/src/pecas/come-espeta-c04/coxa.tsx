import React from 'react'

// Coxa assada com pernas e olhos assustados, centrada em (0, 0), cerca de 200 de altura. passo = abertura das pernas; medo de 0 a 1.
export function Coxa({ x, y, s = 1, giro = 0, passo = 0, medo = 0, pernas = true }: { x: number; y: number; s?: number; giro?: number; passo?: number; medo?: number; pernas?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`} stroke="#111" strokeLinecap="round" strokeLinejoin="round">
      {pernas ? <path d={`M -16 58 L ${-18 + passo} 108 l 16 2 M 18 58 L ${20 - passo} 108 l 16 2`} fill="none" strokeWidth={8} /> : null}
      <path d="M -10 -50 L -13 -100 Q -36 -108 -26 -126 Q -12 -138 0 -122 Q 14 -138 27 -124 Q 34 -106 13 -100 L 12 -50 Z" fill="#F4EAD2" strokeWidth={7} />
      <path d="M -22 -58 Q -78 -14 -62 34 Q -40 74 4 70 Q 58 68 66 26 Q 70 -22 24 -58 Q 0 -68 -22 -58 Z" fill="#C4702D" strokeWidth={8} />
      <path d="M -44 8 Q -46 -14 -28 -32" fill="none" stroke="#F0B070" strokeWidth={9} />
      {[-20, 20].map((k) => <g key={k}><circle cx={k} cy={4} r={14 + medo * 4} fill="#fff" strokeWidth={5} /><circle cx={k - 3} cy={4 + medo * 2} r={5} fill="#111" stroke="none" /></g>)}
      <ellipse cx={0} cy={38} rx={8 + medo * 6} ry={4 + medo * 9} fill="#5A1F12" strokeWidth={4} />
    </g>
  )
}
