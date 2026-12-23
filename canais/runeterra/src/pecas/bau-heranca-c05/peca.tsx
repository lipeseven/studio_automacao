import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Baú na cabeça',
  descricao: 'Uma sombra cresce sobre o quadro do personagem e um baú pesado, com uma palavra escrita, despenca em cima dele e o amassa. Para encargos e heranças que ninguém pediu.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    palavra: { tipo: 'texto', rotulo: 'Palavra no baú', padrao: '' },
    tempoSombra: num('Sombra cresce em (s)', 0.6), tempoCai: num('O baú bate em (s)', 1.6),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.25), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 1060, H = 590, BASE = 1010

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.25 })
  const ts = campos.tempoSombra ?? 0.6, tc = campos.tempoCai ?? 1.6
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.45, Easing.out(Easing.back(1.4)))
  const queda = P(tc - 0.36, 0.36, Easing.in(Easing.quad))
  const mola = T > tc ? 1 - Math.exp(-(T - tc) * 8) * Math.cos((T - tc) * 24) : 0
  const amassa = mola * 0.13
  const topo = BASE - H * (1 - amassa)
  const giro = mola * -3.5 + Math.sin(T * 3) * 1.2 * (1 - P(tc, 0.1))
  const sombra = P(ts, tc - ts, Easing.in(Easing.quad))

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M 240 ${BASE + 4} Q 900 ${BASE - 5} 1690 ${BASE + 5}`} stroke={cor} strokeWidth={9} strokeLinecap="round" fill="none" />
        {T > tc ? [-1, 1].map((l) => [0, 1, 2, 3].map((i) => {
          const q = P(tc + i * 0.03, 0.6)
          return <circle key={`${l}${i}`} cx={960 + l * (560 + q * (90 + i * 70))} cy={BASE - 14 - q * i * 26} r={(26 + i * 9) * q} fill="#E2DCCF" stroke={cor} strokeWidth={6} opacity={1 - P(tc + 0.25 + i * 0.05, 0.5)} />
        })) : null}
      </svg>
      <div style={{ position: 'absolute', left: 960 - W / 2, top: BASE - H + (1 - chega) * 820, width: W, height: H, transform: `rotate(${giro}deg) scale(${1 + amassa * 0.45}, ${1 - amassa})`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          <div style={{ position: 'absolute', left: '50%', top: -160, width: 1100, height: 420, marginLeft: -550, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.75), rgba(0,0,0,0))', opacity: sombra, transform: `scale(${0.35 + 0.65 * sombra})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${960 + mola * 18} ${topo + 14 - (1 - queda) * 900}) rotate(${giro * 1.3 + (1 - queda) * 14})`} stroke={cor} strokeWidth={8} strokeLinejoin="round">
          <path d="M -330 0 V -150 H 330 V 0 Z" fill="#A8703C" /><path d="M -340 -150 Q -336 -262 -240 -268 H 240 Q 336 -262 340 -150 Z" fill="#8A5A2B" />
          {[-262, 262].map((x) => <path key={x} d={`M ${x - 24} 0 V -266 H ${x + 24} V 0 Z`} fill="#F2AE2E" />)}
          <path d="M -34 -178 H 34 V -128 Q 0 -104 -34 -128 Z" fill="#F2AE2E" />
          <text x={0} y={-30} textAnchor="middle" fontSize={98} fontWeight={700} fill="#fff" stroke="#111" strokeWidth={14} paintOrder="stroke" style={{ fontFamily: 'inherit' }}>{campos.palavra}</text>
        </g>
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
