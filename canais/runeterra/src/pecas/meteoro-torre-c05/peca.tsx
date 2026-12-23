import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Meteoro na torre',
  descricao: 'Arte em tela cheia: um meteoro é puxado até a personagem, desviado por cima dela e jogado nos guardas em silhueta; a torre ao lado racha e tomba. Para poder usado sem noção do estrago.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    tempoPuxa: num('Puxa o meteoro em (s)', 0.3), tempoDesvia: num('Desvia em (s)', 1.6), tempoImpacto: num('Impacto em (s)', 2.6), tempoTorre: num('A torre começa a cair em (s)', 3.3),
    maoX: num('Ponto para onde ela puxa: X (0 a 1)', 0.25), maoY: num('Ponto para onde ela puxa: Y (0 a 1)', 0.42),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.36), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 8.3) * 43758.5453; return x - Math.floor(x) }
const IX = 1330, IY = 965

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.36 })
  const tp = campos.tempoPuxa ?? 0.3, td = campos.tempoDesvia ?? 1.6, ti = campos.tempoImpacto ?? 2.6, tt = campos.tempoTorre ?? 3.3
  const mx = (campos.maoX ?? 0.25) * 1920, my = (campos.maoY ?? 0.42) * 1080
  const onde = (t: number): [number, number] => {
    const bez = (a: number[], c: number[], b: number[], q: number): [number, number] => [0, 1].map((k) => (1 - q) ** 2 * a[k] + 2 * (1 - q) * q * c[k] + q * q * b[k]) as [number, number]
    if (t < td) return bez([-220, -260], [-60, my + 330], [mx, my], Easing.out(Easing.quad)(interpolate(t, [tp, td - 0.15], [0, 1], lim)))
    return bez([mx, my], [mx + 330, -620], [IX, IY], Easing.in(Easing.quad)(interpolate(t, [td, ti], [0, 1], lim)))
  }
  const [x, y] = onde(T)
  const voando = T > tp && T < ti
  const baque = T > ti ? Math.exp(-(T - ti) * 4) : 0
  const baque2 = T > tt + 0.85 ? Math.exp(-(T - tt - 0.85) * 5) : 0
  const luz = T > ti ? Math.exp(-(T - ti) * 7) : 0
  const sobe = P(0, 0.5, Easing.out(Easing.back(1.1)))
  const racha = P(ti + 0.05, 0.3)
  const tomba = P(tt, 0.85, Easing.in(Easing.cubic))
  const abalo = baque * 26 + baque2 * 16
  const fogo = P(ti, 0.5)

  return (
    <AbsoluteFill style={{ background: '#0a0716', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -30, transform: `translate(${Math.sin(T * 73) * abalo}px, ${Math.cos(T * 58) * abalo * 0.8}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        </div>
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} strokeLinejoin="round" strokeLinecap="round">
        <g transform={`translate(0 ${(1 - sobe) * 640})`}>
          <g transform={`rotate(${tomba * -84 + Math.sin(T * 40) * racha * (1 - tomba) * 0.7} 1590 1060)`} stroke="#A79BEF" strokeWidth={7}>
            <path d="M 1590 1100 L 1606 470 H 1794 L 1810 1100 Z" fill="#17132F" />
            <path d="M 1568 470 V 380 H 1618 V 424 H 1668 V 380 H 1732 V 424 H 1782 V 380 H 1832 V 470 Z" fill="#241D47" />
            <path d="M 1676 620 v -62 q 24 -36 48 0 v 62 Z" fill="#FFC93C" />
            {racha > 0 ? <path d="M 1594 900 L 1650 860 L 1664 800 L 1720 770 L 1730 700 L 1798 660" fill="none" stroke="#fff" strokeWidth={9} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - racha} /> : null}
          </g>
          <path d="M 860 1100 Q 1100 1036 1400 1048 T 1950 1040 V 1100 Z" fill="#17132F" stroke="#A79BEF" strokeWidth={7} />
        </g>
        {[1060, 1190, 1320, 1450].map((gx, i) => {
          const q = Math.max(0, T - ti)
          const lado = gx < IX ? -1 : 1
          const medo = P(td + 0.3, 0.3)
          return (
            <g key={i} transform={`translate(${gx + lado * q * (460 + i * 90)} ${1070 + (1 - P(0.1 + i * 0.07, 0.45, Easing.out(Easing.back(1.3)))) * 420 - q * 1350 + q * q * 1500}) rotate(${lado * q * 400 - medo * 8})`} stroke="#A79BEF" strokeWidth={6}>
              <path d={`M 52 20 L ${62 + medo * 20} -290`} strokeWidth={13} stroke="#8A5A2B" /><path d={`M ${44 + medo * 20} -286 L ${64 + medo * 20} -350 L ${82 + medo * 20} -286 Z`} fill="#E6EDF5" />
              <path d="M -48 10 Q -56 -120 -32 -148 Q 0 -162 32 -148 Q 56 -120 48 10 Z" fill="#241D47" /><circle cy={-186} r={36} fill="#241D47" /><path d="M -42 -190 Q -40 -238 0 -240 Q 40 -238 42 -190 Z" fill="#4A3E8C" />
            </g>
          )
        })}
        {T > ti ? (
          <g>
            {[{ c: '#FF7A2E', r: 330 }, { c: '#FFC93C', r: 230 }, { c: '#fff', r: 120 }].map((k) => <circle key={k.c} cx={IX} cy={IY} r={k.r * fogo} fill={k.c} opacity={(1 - P(ti + 0.25, 0.75)) * 0.92} />)}
            {Array.from({ length: 16 }, (_, i) => {
              const q = T - ti, a = -Math.PI * (0.06 + 0.88 * rnd(i)), v = 700 + rnd(i + 30) * 700
              return <path key={i} d="M -20 9 L -7 -20 L 19 -11 L 21 14 Z" fill={i % 3 ? '#4A3E8C' : '#FFC93C'} stroke="#A79BEF" strokeWidth={4} transform={`translate(${IX + Math.cos(a) * v * q} ${IY + Math.sin(a) * v * q + q * q * 1100}) rotate(${q * 500 * (i % 2 ? 1 : -1)}) scale(${0.8 + rnd(i + 60)})`} />
            })}
          </g>
        ) : null}
        {T > tt + 0.7 ? Array.from({ length: 12 }, (_, i) => {
          const q = P(tt + 0.75 + rnd(i) * 0.1, 0.9)
          return <circle key={i} cx={900 + i * 68} cy={1070 - q * (90 + rnd(i + 5) * 170)} r={(50 + rnd(i + 8) * 70) * q} fill="#8D84B8" opacity={(1 - q) * 0.85 + 0.12} />
        }) : null}
        {voando ? (
          <g>
            {Array.from({ length: 20 }, (_, i) => { const [gx, gy] = onde(T - i * 0.022); return <circle key={i} cx={gx} cy={gy} r={78 * (1 - i / 21)} fill={i < 5 ? '#FFE79A' : i < 12 ? '#FF9A3D' : '#C94BD6'} opacity={0.75 * (1 - i / 21)} /> })}
            <g transform={`translate(${x} ${y}) rotate(${T * 330})`} stroke="#111" strokeWidth={6}><path d="M -58 -20 L -26 -58 L 22 -54 L 60 -18 L 50 34 L 10 60 L -42 46 Z" fill="#7A5A86" /><circle cx={-16} cy={-16} r={14} fill="#5C416B" /><circle cx={24} cy={18} r={10} fill="#5C416B" /></g>
          </g>
        ) : null}
      </svg>
      <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: luz * 0.85 }} />
    </AbsoluteFill>
  )
}
