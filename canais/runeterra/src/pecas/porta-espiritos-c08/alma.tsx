import React from 'react'

// Alma desenhada à mão (cerca de 100 de altura), centrada em (x, y). triste = olhos abertos e boca caída; senão, serena.
export function Alma({ x, y, s = 1, o = 1, T, i = 0, triste, cor = '#CFE9FF' }: { x: number; y: number; s?: number; o?: number; T: number; i?: number; triste?: boolean; cor?: string }) {
  if (o <= 0 || s <= 0) return null
  const v = Math.sin(T * 3.4 + i * 1.9) * 9
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, o)} strokeLinecap="round" strokeLinejoin="round">
      <circle r={64} fill={cor} opacity={0.3} />
      <path d={`M 0 -50 Q 40 -46 38 -4 Q 36 26 ${16 + v} 40 Q ${10 + v} 56 ${v * 1.8} 70 Q ${-6 + v} 50 -20 38 Q -38 24 -38 -6 Q -38 -48 0 -50 Z`} fill={cor} stroke="#111" strokeWidth={6} />
      {triste ? (
        <><circle cx={-13} cy={-10} r={5} fill="#111" /><circle cx={14} cy={-10} r={5} fill="#111" /><path d="M -10 14 Q 1 4 12 14" fill="none" stroke="#111" strokeWidth={5} /></>
      ) : (
        <><path d="M -21 -10 Q -14 -3 -7 -10 M 8 -10 Q 15 -3 22 -10" fill="none" stroke="#111" strokeWidth={5} /><path d="M -8 8 Q 1 16 10 8" fill="none" stroke="#111" strokeWidth={5} /></>
      )}
    </g>
  )
}
