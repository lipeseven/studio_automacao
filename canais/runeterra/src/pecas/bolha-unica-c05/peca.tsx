import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'A única bolha',
  descricao: 'Arte de bolhas sobre fundo preto percorrida pela câmera: as outras estouram uma a uma e só a escolhida fica, circulada à mão, com as palavras ao lado. Para o que nunca tinha acontecido antes.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte (fundo preto)' },
    proporcao: num('Largura da arte dividida pela altura', 2.758),
    unicaX: num('Bolha única: X na arte (0 a 1)', 0.418), unicaY: num('Bolha única: Y na arte (0 a 1)', 0.635),
    fonte: { tipo: 'texto', rotulo: 'De onde vem', padrao: '' }, tempoFonte: num('Fonte entra em (s)', 0.5),
    palavra: { tipo: 'texto', rotulo: 'Palavra principal', padrao: '' }, tempoPalavra: num('Palavra entra em (s)', 2.1),
    complemento: { tipo: 'texto', rotulo: 'Complemento', padrao: '' }, tempoComplemento: num('Complemento entra em (s)', 2.7),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12),
    focoX: num('Foco X', 0), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', 0.42), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
// Bolhas que estouram: x, y (0 a 1 da arte) e raio (fração da largura da arte), na ordem do estouro.
const OUTRAS: [number, number, number][] = [[0.67, 0.29, 0.095], [0.606, 0.17, 0.045], [0.491, 0.342, 0.05], [0.765, 0.72, 0.09], [0.84, 0.57, 0.093], [0.825, 0.69, 0.05], [0.278, 0.332, 0.043], [0.24, 0.52, 0.052], [0.142, 0.655, 0.06]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.5 })
  const [fx, fy] = origem.split(' ').map((v) => parseFloat(v) / 100)
  const prop = campos.proporcao ?? 2.758
  const w = Math.max(1920, 1080 * prop), h = w / prop
  // Onde um ponto da arte está na camada (antes do zoom, que é do contêiner).
  const px = (u: number) => (1920 - w) * fx + u * w, py = (v: number) => (1080 - h) * fy + v * h
  const tw = campos.tempoPalavra ?? 2.1, tk = campos.tempoComplemento ?? 2.7
  const ux = px(campos.unicaX ?? 0.418), uy = py(campos.unicaY ?? 0.635)
  const pw = P(tw, 0.4, Easing.out(Easing.back(1.5))), pk = P(tk, 0.4), pf = P(campos.tempoFonte ?? 0.5, 0.35)
  const anel = P(tw + 0.1, 0.55, Easing.inOut(Easing.quad))
  const texto = (t: string, tam: number): React.CSSProperties & { children?: never } => ({ fontSize: tam, fontWeight: 700, lineHeight: 1.12, color: '#fff', textShadow: contorno(Math.max(4, tam * 0.06)) })

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${Math.sin(T * 1.6) * 8}px) scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {OUTRAS.map(([u, v, r], i) => {
            const t0 = tw - 0.12 + i * 0.1
            const q = P(t0, 0.14)
            if (q <= 0) return null
            const R = r * w, s = P(t0, 0.45)
            return (
              <g key={i} transform={`translate(${px(u)} ${py(v)})`}>
                <circle r={R * 1.12 * q} fill="#000" />
                <g stroke={['#FFE79A', '#C9A2FF', '#9DEBE0'][i % 3]} strokeWidth={9} strokeLinecap="round" opacity={1 - s}>
                  {Array.from({ length: 9 }, (_, k) => {
                    const a = (k / 9) * Math.PI * 2 + i
                    return <line key={k} x1={Math.cos(a) * R * (0.6 + s * 0.5)} y1={Math.sin(a) * R * (0.6 + s * 0.5)} x2={Math.cos(a) * R * (0.78 + s * 0.6)} y2={Math.sin(a) * R * (0.78 + s * 0.6)} />
                  })}
                </g>
              </g>
            )
          })}
          {anel > 0 ? <path transform={`translate(${ux} ${uy}) scale(${1 + Math.sin(T * 5) * 0.012})`} d="M -30 -284 C -190 -296 -276 -130 -262 20 C -250 190 -120 296 20 284 C 190 270 280 120 262 -40 C 246 -190 130 -300 -70 -272" fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - anel} /> : null}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 1130, top: 90, ...texto('', 84), opacity: pf, transform: `translateY(${(1 - pf) * -90}px)` }}>{campos.fonte}</div>
      <div style={{ position: 'absolute', left: 1130, top: 380, ...texto('', 172), whiteSpace: 'nowrap', opacity: Math.min(1, pw * 1.5), transform: `scale(${0.6 + 0.4 * pw}) rotate(${(1 - pw) * -7}deg)`, transformOrigin: '0% 60%' }}>{campos.palavra}</div>
      <div style={{ position: 'absolute', left: 1130, width: 730, top: 640, ...texto('', 92), opacity: pk, transform: `translateY(${(1 - pk) * 70}px)` }}>{campos.complemento}</div>
    </AbsoluteFill>
  )
}
