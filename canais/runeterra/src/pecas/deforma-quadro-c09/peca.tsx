import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Midia, Pagina, cam, caminho, limita, num, pag, quica, recorte, rnd, solta, tempos, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro que se deforma a cada contato',
  descricao: 'Página branca: um globo esbarra no quadro várias vezes e, a cada toque, a própria moldura se deforma e cria pontas naquele lado; na última palavra ela se eriça inteira e a câmera mostra a criatura. Para quem virou monstro aos poucos.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), temposContato: txt('Cada esbarrão em (s, até 4)', '0.52 1.32 1.8 2.66'), tempoMonstro: num('A moldura se eriça inteira em (s)', 3.26) },
}

const W = 1000, H = 600, F = 150, N = 88 // F = folga em volta, onde as pontas crescem
const LADOS = [-0.35, 2.65, 0.75, 3.75] // direção de cada esbarrão (radianos)
const naBorda = (g: number): Pt => { const c = Math.cos(g), s = Math.sin(g), k = Math.min(W / 2 / Math.max(0.001, Math.abs(c)), H / 2 / Math.max(0.001, Math.abs(s))); return [c * k, s * k] }
const perto = (g: number, h: number) => { const d = Math.atan2(Math.sin(g - h), Math.cos(g - h)); return Math.exp(-((d / 0.42) ** 2)) }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.45)
  const ts = tempos(campos.temposContato ?? '0.52 1.32 1.8 2.66').slice(0, 4), tm = campos.tempoMonstro ?? 3.26
  const entra = P(0, 0.38, quica), fim = P(tm, 0.35, quica), toques = ts.map((t) => P(t, 0.4, quica))
  const pts: Pt[] = Array.from({ length: N }, (_, i) => {
    const g = (i / N) * Math.PI * 2, [x, y] = naBorda(g), d = Math.hypot(x, y), ponta = i % 4 === 0 ? 1 : i % 4 === 2 ? -0.32 : 0.12
    const forca = toques.reduce((s, q, k) => s + q * perto(g, LADOS[k]), 0) * 0.62 + fim * 0.55
    const fora = Math.min(F - 14, Math.max(-40, forca * ponta * (92 + rnd(i) * 52) + Math.sin(T * 7 + i) * 4 * Math.min(1, forca)))
    return [x + (x / d) * fora + W / 2 + F, y + (y / d) * fora + H / 2 + F]
  })
  const sx = ts.reduce((s, t, k) => s - Math.cos(LADOS[k]) * abalo(t, 26, 6), 0), sy = ts.reduce((s, t, k) => s - Math.sin(LADOS[k]) * abalo(t, 18, 6), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 960 - W / 2 - F, top: 610 - H / 2 - F, width: W + 2 * F, height: H + 2 * F, transform: `translate(${sx}px, ${sy + (1 - entra) * 1000}px) rotate(${Math.sin(T * 1.7) * 0.8 + abalo(tm, 3)}deg) scale(${1 + fim * 0.04})` }}>
        <div style={{ position: 'absolute', inset: 0, clipPath: recorte(pts) }}><Midia src={campos.imagem} a={a} /></div>
        <svg width={W + 2 * F} height={H + 2 * F} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d={caminho(pts)} fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" /></svg>
      </div>
      <Desenho>
        {ts.map((t, k) => {
          const d = Math.abs(T - t); if (d > 0.75) return null
          const g = LADOS[k], [bx, by] = naBorda(g), longe = 92 + (d < 0.03 ? 0 : solta(limita(d / 0.75)) * 1150)
          return (
            <g key={k} transform={`translate(${960 + bx + Math.cos(g) * longe} ${610 + by + Math.sin(g) * longe}) rotate(${T * 160 * (k % 2 ? -1 : 1)})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
              <circle r={82} fill="#4BA3D3" /><path d="M -60 -34 Q -30 -74 6 -58 Q 14 -30 -14 -22 Q -20 10 -48 6 Z M 18 4 Q 54 -12 66 18 Q 52 58 22 52 Q 6 30 18 4 Z M -34 40 Q -14 30 -6 52 Q -20 66 -34 40 Z" fill="#6DB65B" strokeWidth={5} />
            </g>
          )
        })}
      </Desenho>
    </Pagina>
  )
}
