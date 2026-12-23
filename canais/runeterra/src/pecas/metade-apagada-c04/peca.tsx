import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Metade apagada',
  descricao: 'Arte em tela cheia cuja metade direita é coberta por pinceladas pretas; o que foi escondido continua brilhando por baixo da tinta. Para negação e censura.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    tempoPinta: { tipo: 'numero', rotulo: 'Pinceladas começam em (s)', padrao: 2 },
    palavra: { tipo: 'texto', rotulo: 'Palavra sobre a tinta', padrao: '' },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra em (s)', padrao: 3 },
    brilhoX: { tipo: 'numero', rotulo: 'Lua que insiste: X (0 a 1)', padrao: 0.8 },
    brilhoY: { tipo: 'numero', rotulo: 'Lua que insiste: Y (0 a 1)', padrao: 0.38 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const TINTA = 'M 1130 10 Q 1500 60 1970 30 Q 1500 150 1145 190 Q 1560 200 1970 225 Q 1500 330 1120 375 Q 1540 390 1970 420 Q 1480 520 1150 560 Q 1560 590 1970 610 Q 1500 720 1125 750 Q 1550 770 1970 800 Q 1500 890 1150 930 Q 1560 960 1970 985 Q 1500 1060 1130 1090'

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const tp = campos.tempoPinta ?? 2
  const pinta = P(tp, 1.25, Easing.inOut(Easing.quad))
  const insiste = P(tp + 1.2, 0.7) * (0.6 + 0.4 * Math.sin(T * 6))
  const palavra = P(campos.tempoPalavra ?? 3, 0.35, Easing.out(Easing.back(1.6)))
  // Antes da tinta, a luz da arte respira de um lado para o outro.
  const vai = Math.sin(T * 1.9)

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: 0.3 + 0.2 * vai + pinta * 0.15, background: 'radial-gradient(circle at 27% 30%, rgba(255,170,60,0.9) 0%, rgba(255,140,30,0) 34%)' }} />
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: (0.3 - 0.2 * vai) * (1 - pinta), background: 'radial-gradient(circle at 80% 38%, rgba(90,160,255,0.9) 0%, rgba(60,120,255,0) 32%)' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {pinta > 0 ? <path d={TINTA} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - pinta} fill="none" stroke="#0B0B10" strokeWidth={186} strokeLinecap="round" strokeLinejoin="round" /> : null}
        <g transform={`translate(${(campos.brilhoX ?? 0.8) * 1920} ${(campos.brilhoY ?? 0.38) * 1080})`} opacity={Math.max(0, insiste)}>
          <circle r={150} fill="#4C7DFF" opacity={0.16} />
          <circle r={95} fill="#6E9BFF" opacity={0.2} />
          <path d="M 8 -58 A 58 58 0 1 1 -50 30 A 48 48 0 0 0 8 -58 Z" fill="#CFE0FF" />
        </g>
      </svg>
      {campos.palavra ? <div style={{ position: 'absolute', left: 1040, width: 880, top: 690, textAlign: 'center', fontSize: 128, fontWeight: 700, color: '#fff', textShadow: contorno(7), opacity: Math.min(1, palavra), transform: `scale(${0.75 + 0.25 * palavra})` }}>{campos.palavra}</div> : null}
    </AbsoluteFill>
  )
}
