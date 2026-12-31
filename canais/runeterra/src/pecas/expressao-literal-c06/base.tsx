import React from 'react'
import { ABISMO, contorno, limita, mix, quica, rnd, solta, type Pt } from '../conto-ergue-c05/base'

// Partes comuns das peças do capítulo 6 (tentáculo, olho de fenda, pasta de arquivo, citação). O resto vem da base do capítulo 5.
export * from '../conto-ergue-c05/base'
export const VIOLETA = '#C04DFF', COURO = '#3A2450'
export const PARADO = { z: 1, origem: '50% 50%' }

export const bezier = (p: [Pt, Pt, Pt, Pt], t: number): Pt => {
  const u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [0, 1].map((k) => p.reduce((s, q, i) => s + q[k] * c[i], 0)) as Pt
}

// Tentáculo que sai de p[0] e chega a p[3]; q revela da base à ponta, que termina em garra luminosa.
export function Tentaculo({ p, q, w = 64, T = 0 }: { p: [Pt, Pt, Pt, Pt]; q: number; w?: number; T?: number }) {
  if (q <= 0.01) return null
  const n = 28, meio: Pt[] = [], a: string[] = [], b: string[] = []
  let ang = 0
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = u * Math.min(1, q), [x, y] = bezier(p, t), [x2, y2] = bezier(p, t + 0.01), [x1, y1] = bezier(p, t - 0.01)
    ang = Math.atan2(y2 - y1, x2 - x1)
    const onda = Math.sin(T * 4 - u * 7) * 14 * Math.sin(Math.PI * u), l = (w / 2) * (1 - u * 0.74)
    const c: Pt = [x - Math.sin(ang) * onda, y + Math.cos(ang) * onda]
    meio.push(c)
    a.push(`${(c[0] - Math.sin(ang) * l).toFixed(1)} ${(c[1] + Math.cos(ang) * l).toFixed(1)}`)
    b.push(`${(c[0] + Math.sin(ang) * l).toFixed(1)} ${(c[1] - Math.cos(ang) * l).toFixed(1)}`)
  }
  const [fx, fy] = meio[n]
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g transform={`translate(${fx} ${fy}) rotate(${(ang * 180) / Math.PI}) scale(${w / 64})`} fill={VIOLETA} stroke="#111" strokeWidth={6}>
        <path d="M -8 -8 Q 26 -44 62 -14 Q 34 -20 12 4 Z" /><path d="M -8 8 Q 26 44 62 14 Q 34 20 12 -4 Z" />
      </g>
      <path d={`M ${a.join(' L ')} L ${b.reverse().join(' L ')} Z`} fill={COURO} stroke="#111" strokeWidth={8} />
      <path d={`M ${meio.slice(8).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`} fill="none" stroke={VIOLETA} strokeWidth={w * 0.09} />
    </g>
  )
}

// Olho de fenda, largura 2r; abre 0 a 1, olhar de -1 a 1, bravo inclina a pálpebra.
export function OlhoFenda({ x, y, r, abre = 1, olhar = 0, giro = 0, o = 1 }: { x: number; y: number; r: number; abre?: number; olhar?: number; giro?: number; o?: number }) {
  const k = Math.max(0.02, abre)
  return o > 0 ? (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${r / 100})`} opacity={Math.min(1, o)} strokeLinejoin="round">
      <g transform={`scale(1 ${k})`}>
        <path d="M -100 0 Q 0 -104 100 0 Q 0 104 -100 0 Z" fill="#4A1170" stroke="#111" strokeWidth={9} />
        <circle cx={olhar * 34} r={43} fill="#D85CFF" /><circle cx={olhar * 34} r={29} fill="#F6C6FF" />
        <ellipse cx={olhar * 36} rx={8} ry={35} fill="#1B0B2E" />
      </g>
      <path d="M -100 0 Q 0 6 100 0" fill="none" stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={limita(1 - k * 5)} />
    </g>
  ) : null
}

// Pasta de arquivo com aba, texto claro e um olho carimbado (carimbo 0 a 1).
export function Pasta({ x, y, w, h, texto, tam, transform, carimbo = 0, o = 1 }: { x: number; y: number; w: number; h: number; texto?: string; tam: number; transform?: string; carimbo?: number; o?: number }) {
  return o > 0 ? (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform, opacity: Math.min(1, o) }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path d={`M 6 -24 L ${w * 0.32} -28 L ${w * 0.38} 4 L ${w - 4} 0 L ${w} ${h - 4} L 2 ${h} Z`} fill="#6B3A9E" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
        <path d={`M 18 22 L ${w - 20} 18`} stroke="#9A67CF" strokeWidth={6} strokeLinecap="round" />
        {carimbo > 0 ? <OlhoFenda x={w - 95} y={h / 2 + 6} r={mix(110, 66, carimbo)} o={carimbo} giro={-8} /> : null}
      </svg>
      <div style={{ position: 'absolute', left: 34, top: h / 2 + 4, transform: 'translateY(-50%)', fontSize: tam, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(Math.max(4, tam * 0.06)) }}>{texto}</div>
    </div>
  ) : null
}

const limpa = (w: string) => w.toLowerCase().replace(/[.,!?;:"“”…]/g, '')
// Linha de citação: cada palavra entra no seu instante; as dos destaques ficam vermelhas.
export function LinhaCitada({ texto, ts, y, tam, T, destaques, vermelho }: { texto?: string; ts: number[]; y: number; tam: number; T: number; destaques?: string; vermelho: string }) {
  const alvos = String(destaques ?? '').split('|').map((s) => limpa(s.trim()))
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: tam * 0.27, fontSize: tam, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap' }}>
      {String(texto ?? '').split(/\s+/).filter(Boolean).map((w, i) => {
        const t = limita((T - (ts[i] ?? 0)) / 0.35)
        return <span key={i} style={{ display: 'inline-block', opacity: solta(t), color: alvos.includes(limpa(w)) ? vermelho : '#fff', textShadow: contorno(Math.max(4, tam * 0.06)), transform: `translateY(${(1 - quica(t)) * 60}px)` }}>{w}</span>
      })}
    </div>
  )
}

// Linha de escrita à mão ilegível, para páginas e documentos.
export function rabisco(x: number, y: number, larg: number, s = 1) {
  let d = `M ${x} ${y}`
  for (let k = 0; k * 36 < larg; k++) d += ` q 9 ${-18 - rnd(s * 9 + k) * 16} 18 0 t 18 ${(rnd(s + k * 3) - 0.5) * 6}`
  return d
}
export const FUNDO_ESCURO = ABISMO
