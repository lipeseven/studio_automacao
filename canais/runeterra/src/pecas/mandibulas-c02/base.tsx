import React from 'react'
import { Sequence, staticFile } from 'remotion'
import { Video } from '@remotion/media'
import { Desenho, Traco, mix, rnd, type Arte, type Pt } from '../alinhamento-c08/base'

// Partes comuns das peças do capítulo 2 (a página que é comida). O que é igual ao capítulo 8 do vídeo de Targon vem de lá.
export * from '../alinhamento-c08/base'
export const ABISMO = '#1B0B2E', ACIDO = '#8FD61F', ACIDO_CLARO = '#D4F77A', OSSO = '#EDE4CC'
export const tempos = (s: unknown) => String(s ?? '').split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite)

// Vídeo dentro de um quadro ou da tela, sem som; "de" é o instante da cena em que ele começa a tocar.
export const Filme = ({ src, inicio = 0, fps, a, de = 0 }: { src?: string; inicio?: number; fps: number; a: Arte; de?: number }) => src ? (
  <Sequence from={Math.round(de * fps)} layout="none">
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
      <Video src={staticFile(src)} muted trimBefore={Math.round(inicio * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
    </div>
  </Sequence>
) : null

// Duas mandíbulas em tela cheia: q = 0 fora da tela, q = 1 fechadas (cobrem tudo).
export function Mandibulas({ q, cor = ABISMO }: { q: number; cor?: string }) {
  if (q <= 0) return null
  const N = 9, L = 2040 / N
  const lado = (cima: boolean) => {
    const s = cima ? 1 : -1
    const borda = cima ? mix(-260, 570, q) : mix(1340, 510, q)
    const arco = (x: number) => -s * Math.sin((Math.PI * (x + 60)) / 2040) * 130 * (1 - q)
    let corpo = `M -60 ${cima ? -500 : 1580} L -60 ${borda + arco(-60)}`
    for (let i = 1; i <= 20; i++) { const x = -60 + i * 102; corpo += ` L ${x} ${borda + arco(x) + (rnd(i + (cima ? 3 : 60)) - 0.5) * 22}` }
    corpo += ` L 1980 ${cima ? -500 : 1580} Z`
    return (
      <g key={s} strokeLinejoin="round" stroke="#111" strokeWidth={9}>
        {Array.from({ length: N }, (_, i) => {
          const x = -60 + i * L + (cima ? 0 : L / 2), alt = 130 + rnd(i + (cima ? 11 : 31)) * 95, w = L * 0.86, y = borda + arco(x + w / 2) - s * 26
          const px = x + w * (0.4 + rnd(i + 71) * 0.25)
          return <path key={i} d={`M ${x} ${y} Q ${x + w * 0.16} ${y + s * alt * 0.6} ${px} ${y + s * (alt + 26)} Q ${x + w * 0.86} ${y + s * alt * 0.55} ${x + w} ${y} Z`} fill={OSSO} />
        })}
        <path d={corpo} fill={cor} />
      </g>
    )
  }
  return <Desenho>{lado(false)}{lado(true)}</Desenho>
}

// Rasgo torto na página: tudo o que vai em children aparece só dentro dele, em coordenadas da tela.
export function pontosDoRasgo(cx: number, cy: number, hw: number, hh: number, s = 1): Pt[] {
  const n = 16, zig = Math.min(1, hw / 60) * 26
  const eixo = (i: number) => (i === 0 || i === n ? 0 : (rnd(s + 50 + i) - 0.5) * 2 * zig)
  const larg = (i: number, k: number) => hw * Math.pow(Math.sin((Math.PI * i) / n), 0.75) * (0.78 + rnd(s + k + i) * 0.44)
  const y = (i: number) => cy - hh + (2 * hh * i) / n
  const esq: Pt[] = [], dir: Pt[] = []
  for (let i = 0; i <= n; i++) { esq.push([cx + eixo(i) - larg(i, 10), y(i)]); dir.push([cx + eixo(i) + larg(i, 30), y(i)]) }
  return [...esq, ...dir.reverse()]
}
export function Rasgo({ cx, cy, hw, hh, s = 1, cor = ABISMO, children }: { cx: number; cy: number; hw: number; hh: number; s?: number; cor?: string; children?: React.ReactNode }) {
  if (hw < 0.5) return null
  const p = pontosDoRasgo(cx, cy, hw, hh, s)
  return (
    <>
      <Desenho><path d={`M ${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`} fill={cor} stroke="#111" strokeWidth={16} strokeLinejoin="round" /></Desenho>
      <div style={{ position: 'absolute', inset: 0, background: cor, clipPath: `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})` }}>{children}</div>
    </>
  )
}

// Círculo e seta de marcação à mão, claros com contorno preto (para aparecer sobre a arte).
export function Volta({ x, y, r, q, s = 1, cor = '#fff', w = 11 }: { x: number; y: number; r: number; q: number; s?: number; cor?: string; w?: number }) {
  if (q <= 0) return null
  let d = ''
  for (let k = 0; k <= 48; k++) {
    const t = (k / 48) * Math.min(1, q), g = rnd(s) * 6 + Math.PI * 2.16 * t
    const rr = r * (1 + Math.sin(g * 2 + s) * 0.035 + t * 0.07)
    d += `${k ? 'L' : 'M'} ${(x + Math.cos(g) * rr * 1.12).toFixed(1)} ${(y + Math.sin(g) * rr).toFixed(1)} `
  }
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#111" strokeWidth={w + 11} /><path d={d} stroke={cor} strokeWidth={w} /></g>
}
export function Seta({ de, ate, q, s = 1, cor = '#fff', w = 11 }: { de: Pt; ate: Pt; q: number; s?: number; cor?: string; w?: number }) {
  if (q <= 0) return null
  const g = Math.atan2(ate[1] - de[1], ate[0] - de[0])
  const asa = (k: number): Pt => [ate[0] - Math.cos(g + k) * 56, ate[1] - Math.sin(g + k) * 56]
  const q1 = Math.min(1, q * 1.5), q2 = Math.max(0, (q - 0.66) * 3)
  return <>{[['#111', w + 12], [cor, w]].map(([c, l], i) => <g key={i}><Traco de={de} ate={ate} q={q1} s={s} cor={c as string} w={l as number} /><Traco de={ate} ate={asa(0.55)} q={q2} s={s + 2} cor={c as string} w={l as number} /><Traco de={ate} ate={asa(-0.55)} q={q2} s={s + 5} cor={c as string} w={l as number} /></g>)}</>
}

// Mancha de ácido com pontas irregulares, centrada em (x, y).
export function Mancha({ x, y, r, s = 1, cor = ACIDO, contorno = 9 }: { x: number; y: number; r: number; s?: number; cor?: string; contorno?: number }) {
  if (r <= 1) return null
  const n = 14, ang = (i: number) => (i / n) * Math.PI * 2
  let d = ''
  for (let i = 0; i < n; i++) {
    const longe = r * (0.92 + rnd(s + i) * 0.55), perto = r * 0.66
    const a0 = ang(i), a1 = ang(i + 0.5), a2 = ang(i + 1)
    const pt = (a: number, rr: number) => `${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`
    d += `${i ? '' : `M ${pt(a0, perto)} `}C ${pt(a0 + 0.1, longe)} ${pt(a1 - 0.12, longe * 1.08)} ${pt(a1, longe)} C ${pt(a1 + 0.12, longe * 0.96)} ${pt(a2 - 0.06, perto * 1.1)} ${pt(a2, perto)} `
  }
  return <path d={`${d}Z`} fill={cor} stroke="#111" strokeWidth={contorno} strokeLinejoin="round" />
}

// Fio que escorre para baixo e termina em gota.
export const Fio = ({ x, y, h, w = 22, cor = ACIDO }: { x: number; y: number; h: number; w?: number; cor?: string }) => h > 2 ? (
  <path d={`M ${x - w * 0.7} ${y} Q ${x - w * 0.35} ${y + h * 0.3} ${x - w * 0.35} ${y + h * 0.7} Q ${x - w * 0.8} ${y + h} ${x} ${y + h + w * 0.7} Q ${x + w * 0.8} ${y + h} ${x + w * 0.35} ${y + h * 0.7} Q ${x + w * 0.35} ${y + h * 0.3} ${x + w * 0.7} ${y} Z`} fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
) : null
