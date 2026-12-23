import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'O mundo muda de cor',
  descricao: 'A câmera desce do céu até o rosto numa arte alta em tela cheia; um cometa cai e, no impacto, uma onda troca as cores do mundo inteiro. Para mensageiros e presságios de mudança.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte (de preferência alta)' },
    palavra: { tipo: 'texto', rotulo: 'Palavra', padrao: '' }, tempoPalavra: num('Palavra entra em (s)', 1.1),
    tempoCometa: num('Cometa aparece em (s)', 2.5), tempoOnda: num('Impacto e onda em (s)', 3.5),
    alvoX: num('Impacto: X (0 a 1)', 0.2), alvoY: num('Impacto: Y (0 a 1)', 0.6),
    matiz: num('Quanto as cores giram (graus)', 150),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.05),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.1), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', 0.4),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.1 })
  const tc = campos.tempoCometa ?? 2.5, to = campos.tempoOnda ?? 3.5, tw = campos.tempoPalavra ?? 1.1
  const ax = (campos.alvoX ?? 0.2) * 1920, ay = (campos.alvoY ?? 0.6) * 1080
  const onda = P(to, 0.75, Easing.inOut(Easing.quad))
  const raio = onda * 2100
  const voo = P(tc, to - tc, Easing.in(Easing.quad))
  const baque = T > to ? Math.exp(-(T - to) * 6) : 0
  const pw = P(tw, 0.45, Easing.out(Easing.back(1.4)))
  const arte = (filtro?: string) => (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem, filter: filtro }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
    </div>
  )
  const cometa = (q: number, de: [number, number], para: [number, number], r: number, k: number) => q <= 0 || q >= 1 ? null : (
    <g key={k} opacity={r < 20 ? Math.sin(q * Math.PI) : 1}>
      {Array.from({ length: 14 }, (_, i) => {
        const s = Math.max(0, q - i * 0.022)
        return <circle key={i} cx={de[0] + (para[0] - de[0]) * s} cy={de[1] + (para[1] - de[1]) * s} r={r * (1 - i / 15)} fill={i === 0 ? '#fff' : i < 5 ? '#FFE79A' : '#FF9A4D'} opacity={1 - i / 15} />
      })}
    </g>
  )

  return (
    <AbsoluteFill style={{ background: '#0c1440', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${Math.sin(T * 74) * 22 * baque}px, ${Math.cos(T * 61) * 16 * baque}px) scale(${1 + baque * 0.045})` }}>
        {arte()}
        {onda > 0 ? <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${raio}px at ${ax}px ${ay}px)` }}>{arte(`hue-rotate(${campos.matiz ?? 150}deg) saturate(1.15)`)}</div> : null}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          {[0, 1, 2, 3].map((i) => cometa(interpolate(T, [0.15 + i * 0.75, 1.25 + i * 0.75], [0, 1], lim), [500 + i * 420, -80], [120 + i * 420, 760 + (i % 2) * 180], 13, i))}
          {cometa(voo, [1080, -160], [ax, ay], 46, 9)}
          {onda > 0 && onda < 1 ? <g fill="none"><circle cx={ax} cy={ay} r={raio} stroke="#fff" strokeWidth={26 * (1 - onda) + 6} /><circle cx={ax} cy={ay} r={raio * 0.86} stroke="#FFE79A" strokeWidth={12 * (1 - onda) + 2} opacity={0.8} /></g> : null}
          {baque > 0.05 ? <circle cx={ax} cy={ay} r={260 * (1 - baque) + 60} fill="#fff" opacity={baque} /> : null}
        </svg>
      </div>
      {campos.palavra ? <div style={{ position: 'absolute', left: 80, bottom: 70, fontSize: 112, fontWeight: 700, lineHeight: 1.1, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(7), opacity: Math.min(1, pw * 1.5), transform: `translateY(${(1 - pw) * -240}px)` }}>{campos.palavra}</div> : null}
    </AbsoluteFill>
  )
}
