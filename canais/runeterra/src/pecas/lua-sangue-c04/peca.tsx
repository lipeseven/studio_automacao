import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Lua de sangue',
  descricao: 'Uma lua desce sobre a arte em tela cheia e, na palavra, o vermelho escorre por ela e pinga. Para culpa assumida.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    luaX: { tipo: 'numero', rotulo: 'Lua: X (0 a 1)', padrao: 0.5 },
    luaY: { tipo: 'numero', rotulo: 'Lua: Y (0 a 1)', padrao: 0.35 },
    raio: { tipo: 'numero', rotulo: 'Raio da lua (px)', padrao: 260 },
    tempoSangue: { tipo: 'numero', rotulo: 'Vermelho escorre em (s)', padrao: 1.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 41.3 + 6.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const ts = campos.tempoSangue ?? 1.5, R = campos.raio ?? 260
  const desce = P(0, 1, Easing.bezier(0.16, 1, 0.3, 1))
  const cx = (campos.luaX ?? 0.5) * 1920, cy = (campos.luaY ?? 0.35) * 1080 - (1 - desce) * 800 + Math.sin(T * 1.8) * 6
  const sangue = P(ts, 1.05, Easing.out(Easing.quad))
  // Borda do vermelho: nove escorridos de comprimentos diferentes.
  const n = 9, passo = (2 * R) / n
  let d = `M ${-R} ${-R - 20} L ${-R} ${-R + sangue * R * 0.7}`
  for (let i = 0; i < n; i++) {
    const x0 = -R + i * passo, fundo = -R + sangue * R * (0.9 + rnd(i) * 1.1), alto = -R + sangue * R * 0.7
    d += ` C ${x0 + passo * 0.1} ${fundo} ${x0 + passo * 0.7} ${fundo + 14} ${x0 + passo * 0.75} ${(alto + fundo) / 2} Q ${x0 + passo * 0.86} ${alto - 6} ${x0 + passo} ${alto}`
  }
  d += ` L ${R} ${-R - 20} Z`

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, filter: `brightness(${0.72 + sangue * 0.4})` }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="lua-sangue-c04"><circle r={R} /></clipPath>
          <radialGradient id="lua-sangue-c04-g" cx="42%" cy="38%"><stop offset="0%" stopColor="#fff" /><stop offset="70%" stopColor="#D5DEF2" /><stop offset="100%" stopColor="#9FAFD2" /></radialGradient>
        </defs>
        <g transform={`translate(${cx} ${cy})`}>
          <circle r={R * 1.45} fill={sangue > 0.5 ? '#FF3B2F' : '#BFD2FF'} opacity={0.08 + Math.abs(sangue - 0.5) * 0.18} />
          <circle r={R * 1.2} fill={sangue > 0.5 ? '#FF3B2F' : '#BFD2FF'} opacity={0.08 + Math.abs(sangue - 0.5) * 0.24} />
          <circle r={R} fill="url(#lua-sangue-c04-g)" />
          <g fill="#A9B7D6" opacity={0.6}>
            <circle cx={-R * 0.4} cy={-R * 0.2} r={R * 0.17} /><circle cx={R * 0.3} cy={R * 0.34} r={R * 0.22} /><circle cx={R * 0.35} cy={-R * 0.45} r={R * 0.1} /><circle cx={-R * 0.25} cy={R * 0.52} r={R * 0.12} />
          </g>
          <g clipPath="url(#lua-sangue-c04)">
            {sangue > 0 ? <path d={d} fill="#C81E1E" stroke="#7E0D0D" strokeWidth={7} strokeLinejoin="round" /> : null}
          </g>
          <circle r={R} fill="none" stroke="#111" strokeWidth={8} />
          {[0, 1, 2, 3].map((i) => {
            const k = T - ts - 0.45 - i * 0.17
            if (k <= 0) return null
            const x = (-0.45 + i * 0.32) * R, y0 = Math.sqrt(R * R - x * x)
            return <path key={i} d="M 0 -34 Q 20 4 14 16 Q 0 32 -14 16 Q -20 4 0 -34 Z" transform={`translate(${x} ${y0 + 1100 * k * k}) scale(${Math.min(1, k * 6)})`} fill="#C81E1E" stroke="#111" strokeWidth={5} />
          })}
        </g>
      </svg>
    </AbsoluteFill>
  )
}
