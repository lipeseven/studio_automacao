import React from 'react'
import { staticFile } from 'remotion'
import { Video } from '@remotion/media'
import { Boneco } from '../alinhamento-c08/base'
import type { Arte, Pt } from '../alinhamento-c08/base'

// Partes comuns das peças do capítulo 10. A página, o quadro e a tela cheia são os mesmos do capítulo 8.
export * from '../alinhamento-c08/base'

export const LILAS = '#9D8BE8', VERDE = '#4FD08A', VERMELHO = '#D62828'
type PB = React.ComponentProps<typeof Boneco>

// Menina Rakkor: a mesma figura em todas as cenas do conto.
export const Menina = ({ children, ...p }: PB) => (
  <Boneco cor="#5A3324" {...p}>
    <path d="M -30 -160 Q -38 -208 2 -206 Q 38 -204 32 -156 L 44 -104 L 24 -122 L 21 -172 Q 0 -188 -20 -172 Z" fill="#C4572E" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    {children}
  </Boneco>
)
// Soraka em silhueta: um chifre só e cabelo claro.
export const Chifruda = ({ children, ...p }: PB) => (
  <Boneco cor={LILAS} {...p}>
    <path d="M -30 -164 Q -36 -206 4 -204 Q 36 -202 32 -150 L 52 -84 L 24 -108 L 21 -174 Q 0 -188 -18 -174 Z" fill="#F4F0FF" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    <path d="M -9 -200 Q 0 -232 10 -262 Q 18 -228 12 -199 Z" fill="#FFE2A0" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    {children}
  </Boneco>
)

// Montanha desenhada: base centrada em (0, 0), cume em (0, -600).
export const Monte = ({ cor = '#3A4163', neve = '#fff' }: { cor?: string; neve?: string }) => (
  <g stroke="#111" strokeWidth={9} strokeLinejoin="round">
    <path d="M -420 0 L -300 -170 L -236 -150 L -130 -380 L -86 -350 L 0 -600 L 70 -420 L 112 -440 L 220 -190 L 280 -220 L 420 0 Z" fill={cor} />
    <path d="M -51 -452 L 0 -600 L 62 -440 L 30 -474 L 4 -430 L -22 -474 Z" fill={neve} />
  </g>
)

// Lobo de perfil, olhando para a direita, patas em (0, 0).
export function Lobo({ x, y, s = 1, sy, passo = 0, cor = '#2B2F3C', olho = '#FFD75A', giro = 0, o = 1 }: { x: number; y: number; s?: number; sy?: number; passo?: number; cor?: string; olho?: string; giro?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s} ${sy ?? Math.abs(s)})`} opacity={o} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M -84 -70 L ${-88 + passo} -4 M -60 -64 L ${-58 - passo} -4 M 44 -64 L ${42 + passo} -4 M 64 -70 L ${68 - passo} -4`} stroke={cor} strokeWidth={19} />
      <path d="M -102 -92 Q -160 -112 -192 -66 Q -150 -62 -100 -64 Z" fill={cor} />
      <path d="M -110 -92 Q -60 -122 20 -112 Q 58 -114 82 -142 L 90 -178 L 110 -152 Q 142 -142 168 -120 L 162 -104 L 122 -98 Q 98 -68 70 -56 Q 10 -42 -60 -52 Q -102 -56 -110 -92 Z" fill={cor} />
      <path d="M 104 -134 L 122 -128" stroke={olho} strokeWidth={8} />
    </g>
  )
}

export const CORACAO = 'M 0 34 C -58 -4 -44 -46 -16 -42 Q -4 -40 0 -24 Q 4 -40 16 -42 C 44 -46 58 -4 0 34 Z'

// Círculo à mão: a volta passa um pouco do começo e o raio treme.
export function aro(x: number, y: number, r: number, s = 1): string {
  let d = ''
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, g = -1.9 + t * 6.7, k = r * (1 + 0.018 * Math.sin(g * 3 + s) + 0.012 * Math.sin(g * 5 + s * 2) + 0.03 * (t - 0.5))
    d += `${i ? 'L' : 'M'} ${(x + Math.cos(g) * k).toFixed(1)} ${(y + Math.sin(g) * k).toFixed(1)} `
  }
  return d
}

// Ponto na linha quebrada, de 0 a 1.
export function rota(pts: Pt[], q: number): Pt {
  const n = pts.length - 1, u = Math.min(0.9999, Math.max(0, q)) * n, i = Math.floor(u), t = u - i
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]
}

// Vídeo sem som dentro do quadro, com o mesmo enquadramento das imagens.
export const Filme = ({ src, a, inicio = 0, fps }: { src?: string; a: Arte; inicio?: number; fps: number }) => src ? (
  <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
    <Video src={staticFile(src)} muted trimBefore={Math.round(inicio * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
  </div>
) : null
