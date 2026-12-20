import React from 'react'

// Risco feito à mão por cima de um texto: duas ou três passadas tortas, inclinação diferente a cada semente
// (reto, para cima, para baixo), com tremor no traçado. Nunca é o mesmo risco duas vezes.
const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const INCLINACOES = [-6, 0, 3.5, -2.5, 6, 1.5]

export function Rasura({ progresso, cor, semente = 1, espessura = 12 }: { progresso: number; cor: string; semente?: number; espessura?: number }) {
  if (progresso <= 0) return null
  const ang = INCLINACOES[Math.floor(rnd(semente, 0) * INCLINACOES.length)] + (rnd(semente, 1) - 0.5) * 2
  const passadas = 2 + (rnd(semente, 2) > 0.45 ? 1 : 0)
  let d = ''
  for (let p = 0; p < passadas; p++) {
    const volta = p % 2 === 1
    const x0 = volta ? 100 + (rnd(semente, 10 + p) - 0.3) * 5 : -2 + (rnd(semente, 10 + p) - 0.5) * 5
    const x1 = volta ? -2 + (rnd(semente, 20 + p) - 0.5) * 5 : 100 + (rnd(semente, 20 + p) - 0.3) * 5
    const y = 50 + (p - (passadas - 1) / 2) * 17 + (rnd(semente, 30 + p) - 0.5) * 9
    const y1 = y + (rnd(semente, 40 + p) - 0.5) * 12
    const cx = (x0 + x1) / 2 + (rnd(semente, 50 + p) - 0.5) * 18
    const cy = (y + y1) / 2 + (rnd(semente, 60 + p) - 0.5) * 22
    d += `${p === 0 ? 'M' : 'L'} ${x0.toFixed(1)} ${y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} `
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: -12, top: 0, width: 'calc(100% + 24px)', height: '100%', overflow: 'visible', transform: `rotate(${ang}deg)`, clipPath: `inset(-60% ${(1 - Math.min(1, progresso)) * 118 - 18}% -60% -18%)`, pointerEvents: 'none' }}>
      <path d={d} fill="none" stroke={cor} strokeWidth={espessura} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
