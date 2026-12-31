import React from 'react'
import { Img, staticFile } from 'remotion'
import { rnd, type Pt } from '../alinhamento-c08/base'

// Partes comuns das peças do capítulo 3 (garras, recorte solto na página e números em lista). O resto vem da base do capítulo 8 de Targon.
export * from '../alinhamento-c08/base'
export const ABISMO = '#1B0B2E', SANGUE = '#6B25A8', PAPEL = '#F6EDD8', AMBAR = '#F2A71B'
export const lista = (s: unknown) => String(s ?? '').split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite)

// Personagem de fundo branco solto na página: o fundo claro some no branco do papel. Pés em (x, y).
// Precisa ficar direto na página, sem um elemento com transform em volta.
export const Solto = ({ src, x, y, h, giro = 0, esc = 1, o = 1 }: { src?: string; x: number; y: number; h: number; giro?: number; esc?: number; o?: number }) => src && o > 0 ? (
  <Img src={staticFile(src)} style={{ position: 'absolute', left: x, top: y, height: h, maxWidth: 'none', opacity: o, transform: `translate(-50%, -100%) rotate(${giro}deg) scale(${esc})`, transformOrigin: '50% 100%', mixBlendMode: 'multiply', filter: 'brightness(1.06)' }} />
) : null

// Corte de garra: lâmina fina que afina nas pontas, torta, revelada de uma ponta à outra.
export function Talho({ de, ate, q, w, s = 1, cor = '#fff', borda = '#111', o = 1 }: { de: Pt; ate: Pt; q: number; w: number; s?: number; cor?: string; borda?: string; o?: number }) {
  if (q <= 0 || o <= 0) return null
  const dx = ate[0] - de[0], dy = ate[1] - de[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = 14
  const a: string[] = [], b: string[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = u * Math.min(1, q), curva = Math.sin(Math.PI * t) * L * 0.035
    const l = (w / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7) * (0.8 + rnd(s * 7 + i) * 0.4)
    const x = de[0] + dx * t + nx * curva, y = de[1] + dy * t + ny * curva
    a.push(`${(x + nx * l).toFixed(1)} ${(y + ny * l).toFixed(1)}`)
    b.push(`${(x - nx * l).toFixed(1)} ${(y - ny * l).toFixed(1)}`)
  }
  return <path d={`M ${a.join(' L ')} L ${b.reverse().join(' L ')} Z`} fill={cor} stroke={borda} strokeWidth={7} strokeLinejoin="round" opacity={o} />
}
