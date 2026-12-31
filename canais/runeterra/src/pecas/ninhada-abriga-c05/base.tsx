import React from 'react'

// Filhote de Xer'Sai, virado para a direita, patas em (x, y), cerca de 130 de altura: carapaça escura, crista azul e dentes, como a rainha.
export function Filhote({ x, y, s = 1, T, i = 0, q = 1, vira = 1, corre = 0 }: { x: number; y: number; s?: number; T: number; i?: number; q?: number; vira?: number; corre?: number }) {
  if (q <= 0) return null
  const p = Math.sin(T * 20 + i * 2) * 12 * corre, boca = 5 + Math.max(0, Math.sin(T * 6 + i * 1.7)) * 9
  return (
    <g transform={`translate(${x} ${y - Math.abs(p) * 0.5}) scale(${s * vira} ${s * q}) rotate(${Math.sin(T * 4 + i) * 3})`} stroke="#111" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
      {[-44, -14, 20].map((l, k) => <path key={l} d={`M ${l} -34 L ${l - 12 + (k % 2 ? p : -p)} -18 L ${l - 4 + (k % 2 ? p : -p)} 0 L ${l + 12} -30 Z`} fill="#A23A6B" />)}
      <path d="M -84 -30 Q -78 -78 -20 -84 Q 24 -90 48 -66 L 44 -28 Q -16 -12 -84 -30 Z" fill="#2B1746" />
      <path d={`M 30 -34 L 88 ${-30 + boca} L 40 -16 Z`} fill="#A23A6B" />
      <path d="M 12 -78 Q 58 -92 102 -44 L 90 -34 L 82 -44 L 74 -32 L 64 -44 L 54 -32 L 34 -40 Z" fill="#3A1F5E" />
      <path d="M 84 -58 Q 40 -104 -30 -132 Q -20 -92 14 -72 Q 48 -62 84 -58 Z" fill="#38B6D8" />
    </g>
  )
}
