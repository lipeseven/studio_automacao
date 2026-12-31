import React from 'react'
import { Boneco, type Pt } from '../conto-ergue-c05/base'

// Partes comuns das peças do capítulo 7: a família de bonecos (pai, mãe, menina), casas de barro, balão e palavras em fileira. O resto vem da base do capítulo 5.
export * from '../conto-ergue-c05/base'
export const PELE = '#A9744F', CABELO = '#2B1A14', BARRO = '#D9A566'
export const partes = (s: unknown) => String(s ?? '').split('|').map((t) => t.trim()).filter(Boolean)

type B = React.ComponentProps<typeof Boneco>
const Rosto = ({ joelho, children }: { joelho?: boolean; children: React.ReactNode }) => (
  <g transform={joelho ? 'translate(14 44)' : undefined} stroke="#111" strokeWidth={5} strokeLinejoin="round">
    <circle cy={-172} r={25} fill={PELE} />
    <circle cx={-8} cy={-172} r={3.4} fill="#111" stroke="none" /><circle cx={9} cy={-172} r={3.4} fill="#111" stroke="none" />
    {children}
  </g>
)
export const Pai = ({ children, ...p }: B) => (
  <Boneco cor="#7C5230" {...p}>
    <Rosto joelho={p.pose === 'joelho'}>
      <path d="M -24 -166 Q -20 -134 0 -132 Q 20 -134 24 -166 Q 10 -156 0 -158 Q -10 -156 -24 -166 Z" fill={CABELO} strokeWidth={3} />
      <path d="M -31 -178 Q -36 -214 2 -215 Q 38 -212 31 -178 Q 0 -192 -31 -178 Z" fill="#4A3B78" />
    </Rosto>
    {children}
  </Boneco>
)
export const Mae = ({ children, ...p }: B) => (
  <Boneco cor="#8C2F4B" {...p}>
    <Rosto><path d="M -36 -128 Q -42 -210 1 -214 Q 44 -210 36 -128 L 22 -142 Q 30 -190 0 -192 Q -30 -190 -22 -142 Z" fill="#D9A441" /><path d="M -8 -159 Q 0 -152 9 -159" fill="none" strokeWidth={4} /></Rosto>
    {children}
  </Boneco>
)
export const Menina = ({ children, ...p }: B) => (
  <Boneco cor="#3E7FA8" {...p}>
    <Rosto><circle cx={30} cy={-200} r={14} fill={CABELO} /><path d="M -29 -160 Q -36 -211 0 -211 Q 36 -211 29 -160 Q 24 -186 0 -190 Q -24 -186 -29 -160 Z" fill={CABELO} /><path d="M -9 -160 Q 0 -150 10 -160" fill="none" strokeWidth={4} /></Rosto>
    {children}
  </Boneco>
)

// Casa de barro, base centrada em (0, 0), cerca de 320 x 260.
export const CASA = 'M -150 0 L -140 -170 L -160 -176 L -158 -204 L -74 -206 Q 0 -300 74 -206 L 158 -204 L 160 -176 L 140 -170 L 150 0 Z'
export const PORTA = 'M -34 0 L -34 -78 Q 0 -122 34 -78 L 34 0 Z'
export const Casa = ({ x, y, s = 1, q = 1, giro = 0, cor = BARRO }: { x: number; y: number; s?: number; q?: number; giro?: number; cor?: string }) => q > 0 ? (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s * q})`} stroke="#111" strokeWidth={8 / s} strokeLinejoin="round">
    <path d={CASA} fill={cor} /><path d={PORTA} fill="#5B3420" /><path d="M -108 -92 L -106 -136 L -66 -136 L -66 -92 Z M 66 -92 L 66 -136 L 106 -136 L 108 -92 Z" fill="#FFE39A" />
  </g>
) : null

export const Coracao = ({ x, y, s, cor = '#C8324A' }: { x: number; y: number; s: number; cor?: string }) => s > 0 ? <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0 88 Q -108 12 -92 -46 Q -70 -96 -22 -74 Q -6 -66 2 -44 Q 14 -76 44 -78 Q 96 -76 90 -28 Q 82 24 0 88 Z" fill={cor} stroke="#111" strokeWidth={9} strokeLinejoin="round" /> : null

// Balão de fala com o rabo saindo da base, na altura de tx, até a ponta.
export const Balao = ({ x, y, w, h, tx, ponta, q = 1, children }: { x: number; y: number; w: number; h: number; tx: number; ponta: Pt; q?: number; children?: React.ReactNode }) => {
  if (q <= 0) return null
  const r = 70, X = x + w, Y = y + h
  return (
    <g transform={`translate(${ponta[0]} ${ponta[1]}) scale(${q}) translate(${-ponta[0]} ${-ponta[1]})`}>
      <path d={`M ${x + r} ${y + 4} Q ${x + w / 2} ${y - 10} ${X - r} ${y} Q ${X} ${y} ${X} ${y + r} L ${X - 5} ${Y - r} Q ${X} ${Y} ${X - r} ${Y} L ${tx + 44} ${Y} L ${ponta[0]} ${ponta[1]} L ${tx - 44} ${Y} L ${x + r} ${Y - 4} Q ${x} ${Y} ${x} ${Y - r} L ${x + 5} ${y + r} Q ${x} ${y} ${x + r} ${y + 4} Z`} fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
      {children}
    </g>
  )
}

// Centros (x) de palavras lado a lado, pela contagem de letras.
export function fileira(ws: string[], tam: number, cx = 960, vao = 0.45): number[] {
  const l = ws.map((w) => w.length * tam * 0.6), total = l.reduce((s, v) => s + v, 0) + tam * vao * (ws.length - 1)
  let x = cx - total / 2
  return l.map((v) => { const c = x + v / 2; x += v + tam * vao; return c })
}
// Onde cada palavra embolada repousa: torta e fora da linha. Igual nas peças que se emendam.
export const torto = (i: number) => ({ giro: [-7, 6, -11, 8][i % 4], dy: [-14, 20, -26, 12][i % 4] })

// Barbatana de fera que corre por baixo da areia, base em (x, y); s negativo vira para a esquerda.
export const Barbatana = ({ x, y, s = 1, T, i = 0 }: { x: number; y: number; s?: number; T: number; i?: number }) => (
  <g transform={`translate(${x} ${y + Math.sin(T * 9 + i * 2) * 8}) scale(${s} ${Math.abs(s)})`} stroke="#111" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
    <path d="M -78 6 Q -96 -84 -20 -142 Q -10 -76 70 6 Z" fill="#3A1F5E" /><path d="M -52 0 Q -62 -62 -30 -100 Q -18 -54 20 0 Z" fill="#38B6D8" strokeWidth={4} />
    <path d="M -120 14 Q -70 -22 0 -8 Q 70 -24 116 14 Q 0 34 -120 14 Z" fill="#B98646" />
    {[0, 1, 2].map((k) => { const u = (T * 2.4 + k / 3 + i * 0.2) % 1; return <circle key={k} cx={-90 - u * 80} cy={-Math.sin(u * Math.PI) * 60} r={11 * (1 - u)} fill="#E6C28A" strokeWidth={3} /> })}
  </g>
)
