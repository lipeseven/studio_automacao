import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Bola que quica',
  descricao: 'Arte em tela cheia com uma bola que bate na borda da tela, quica na cabeça de sacerdotes em silhueta e para no meio deles; na fuga, eles ficam para trás e a câmera segue o personagem. Para distrações e fugas divertidas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    imagem2: { tipo: 'imagem', rotulo: 'Foto da bola (recortada em círculo)' },
    tempoChute: num('Chute em (s)', 0.3), tempoParede: num('Bate na parede em (s)', 1.1), tempoCanta: num('Notas de música em (s)', 1.9),
    tempoPara: num('A bola para em (s)', 4), tempoEscapa: num('Escapa em (s)', 5.4),
    cantoX: num('Notas saem de: X (0 a 1)', 0.63), cantoY: num('Notas saem de: Y (0 a 1)', 0.28),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.05),
    focoX: num('Foco X', 0.6), focoY: num('Foco Y', 0.2), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    zoomDe2: num('Bola: zoom', 1.165), zoomAte2: num('Bola: zoom final', 1.165), focoX2: num('Bola: foco X', 0.38), focoY2: num('Bola: foco Y', 0.47), focoXAte2: num('Bola: foco X no fim', -1), focoYAte2: num('Bola: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const D = 210
const CABECA = [330, 640, 1270, 1580]

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.2 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.165, focoY: 0.47 })
  const tc = campos.tempoChute ?? 0.3, tw = campos.tempoParede ?? 1.1, tm = campos.tempoCanta ?? 1.9, tp = campos.tempoPara ?? 4, te = campos.tempoEscapa ?? 5.4
  const v = tp - tw
  // Contatos: [tempo, x, y do centro da bola, altura do arco até o próximo contato]
  const C: [number, number, number, number][] = [
    [tc, 960, 555, 40], [tw, 1812, 330, 60], [tw + v * 0.24, 1580, 610, 260], [tw + v * 0.44, 1270, 610, 250], [tw + v * 0.63, 640, 610, 300], [tw + v * 0.8, 330, 610, 250],
    [tp, 960, 940, 130], [tp + 0.32, 960, 940, 44], [tp + 0.52, 960, 940, 0],
  ]
  let bx = 960, by = 555
  for (let i = 0; i < C.length; i++) {
    const [t0, x0, y0, h] = C[i]
    if (T < t0) break
    const n = C[i + 1]
    if (!n) { bx = x0; by = y0; break }
    const q = Math.min(1, (T - t0) / (n[0] - t0))
    bx = x0 + (n[1] - x0) * q
    by = y0 + (n[2] - y0) * q - 4 * h * q * (1 - q)
  }
  const contato = C.reduce((s, [t]) => (T >= t && t > tc ? Math.max(s, Math.exp(-(T - t) * 16)) : s), 0)
  const encolhe = 1 + 1.8 * (1 - P(0, tc + 0.35))
  const some = P(te, 0.6, Easing.in(Easing.cubic))
  const choque = T > tw ? Math.exp(-(T - tw) * 8) : 0
  const racha = P(tw, 0.12)

  return (
    <AbsoluteFill style={{ background: '#0b0a18', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -24, transform: `translate(${Math.sin(T * 80) * 16 * choque}px, ${Math.cos(T * 66) * 9 * choque}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        </div>
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {racha > 0 ? (
          <g fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={1 - P(tw + 1.6, 0.8)}>
            {['M 1920 330 L 1862 300 L 1840 236 L 1790 196', 'M 1920 330 L 1850 346 L 1800 330 L 1742 362', 'M 1920 330 L 1874 392 L 1880 452 L 1830 508', 'M 1862 300 L 1800 282'].map((d, i) => <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - racha} />)}
          </g>
        ) : null}
        {Array.from({ length: 9 }, (_, i) => {
          const q = (T - tm - i * 0.24) / 1.5
          if (q < 0 || q > 1) return null
          const x = (campos.cantoX ?? 0.63) * 1920 + (i % 2 ? 1 : -1) * q * (150 + i * 32) + Math.sin(q * 9 + i) * 26
          const y = (campos.cantoY ?? 0.28) * 1080 - q * 250
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(q * 8 + i) * 16}) scale(${Math.min(1, q * 6) * 1.35})`} opacity={Math.min(1, (1 - q) * 3)} stroke="#111" strokeWidth={5} fill={['#FFE066', '#7DF0E2', '#FF9AD5'][i % 3]} strokeLinejoin="round">
              {i % 2 ? <path d="M -30 28 a 17 13 0 1 1 -6 -14 L -26 -48 L 34 -62 L 34 14 a 17 13 0 1 1 -10 -12 L 24 -38 L -16 -29 L -18 26 Z" /> : <path d="M -4 30 a 19 14 0 1 1 -6 -16 L -10 -56 Q 34 -44 26 -4 Q 14 -26 2 -28 Z" />}
            </g>
          )
        })}
      </svg>
      {[0, 1].map((camada) => (
        <svg key={camada} width={1920} height={1080} style={{ position: 'absolute', inset: 0, zIndex: camada ? 3 : 1 }}>
          {CABECA.map((x, i) => {
            if ((i === 0 || i === 3 ? 1 : 0) !== camada) return null
            const t0 = [C[5][0], C[4][0], C[3][0], C[2][0]][i]
            const abaixa = T > t0 ? Math.exp(-(T - t0) * 7) * Math.cos((T - t0) * 13) : 0
            const sobe = P(0.15 + i * 0.07, 0.5, Easing.out(Easing.back(1.2)))
            const olha = Math.max(-13, Math.min(13, (bx - x) / 45)) * P(tw, 0.3)
            return (
              <g key={i} transform={`translate(${x} ${1140 + (1 - sobe) * 560 + abaixa * 46 + some * 620})`} stroke="#A79BEF" strokeWidth={6} strokeLinejoin="round">
                <path d="M -128 40 Q -120 -250 -62 -300 Q 0 -326 62 -300 Q 120 -250 128 40 Z" fill="#17132F" />
                <g transform={`rotate(${olha} 0 -290)`}>
                  <path d="M -56 -300 Q -62 -390 0 -398 Q 62 -390 56 -300 Q 0 -270 -56 -300 Z" fill="#241D47" />
                  <path d="M -70 -376 L -94 -444 L 0 -424 L 94 -444 L 70 -376 Q 0 -404 -70 -376 Z" fill="#17132F" />
                  <circle cx={olha * 2 - 18} cy={-346} r={8} fill="#fff" stroke="none" /><circle cx={olha * 2 + 20} cy={-346} r={8} fill="#fff" stroke="none" />
                </g>
              </g>
            )
          })}
        </svg>
      ))}
      <div style={{ position: 'absolute', zIndex: 2, left: bx - D / 2, top: by - D / 2 + some * 620, width: D, height: D, transform: `scale(${encolhe * (1 + contato * 0.16)}, ${encolhe * (1 - contato * 0.2)}) rotate(${(bx - 960) * 0.5}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden' }}>
          <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
        </div>
        <div style={{ position: 'absolute', inset: -2, borderRadius: '50%', border: '5px solid #111' }} />
      </div>
    </AbsoluteFill>
  )
}
