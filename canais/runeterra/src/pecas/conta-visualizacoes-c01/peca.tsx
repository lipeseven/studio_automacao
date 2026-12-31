import React from 'react'
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Contador sobre o clipe',
  descricao: 'Vídeo em tela cheia, limpo, com um contador no pé da tela que dispara até o número dito e ganha o sinal de mais quando passa dele. Para números de alcance.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    numero: { tipo: 'numero', rotulo: 'Número final', padrao: 600000000 },
    unidade: { tipo: 'texto', rotulo: 'O que está sendo contado', padrao: 'visualizações' },
    tempoConta: { tipo: 'numero', rotulo: 'Contador dispara em (s)', padrao: 2 },
    tempoChega: { tipo: 'numero', rotulo: 'Chega ao número em (s)', padrao: 3.9 },
    tempoUnidade: { tipo: 'numero', rotulo: 'Unidade entra em (s)', padrao: 4.2 },
  },
}

type Campos = CamposEnquadre & { video: string; videoInicio?: number; numero?: number; unidade?: string; tempoConta?: number; tempoChega?: number; tempoUnidade?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * 8).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * 8).toFixed(1)}px 0 #000`).join(', ')
const pontos = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const t0 = campos.tempoConta ?? 2, t1 = Math.max(t0 + 0.1, campos.tempoChega ?? 3.9)
  const conta = interpolate(T, [t0, t1], [0, 1], { ...lim, easing: Easing.inOut(Easing.quad) })
  const entra = interpolate(T, [t0, t0 + 0.3], [0, 1], { ...lim, easing: Easing.out(Easing.cubic) })
  const un = interpolate(T, [campos.tempoUnidade ?? 4.2, (campos.tempoUnidade ?? 4.2) + 0.3], [0, 1], { ...lim, easing: Easing.out(Easing.cubic) })
  const salto = T >= t1 ? Math.exp(-(T - t1) * 7) : 0
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 36, color: '#fff', fontWeight: 700, lineHeight: 1.3, textShadow: contorno, whiteSpace: 'nowrap', opacity: entra, transform: `translateY(${(1 - entra) * 120}px)` }}>
        <div style={{ width: 960, textAlign: 'right', fontSize: 132, transform: `scale(${1 + salto * 0.12})`, transformOrigin: '70% 60%' }}>{conta >= 1 ? '+' : ''}{pontos((campos.numero ?? 0) * conta)}</div>
        <div style={{ width: 620, fontSize: 82, opacity: un, transform: `translateX(${(1 - un) * 90}px)` }}>{campos.unidade}</div>
      </div>
    </AbsoluteFill>
  )
}
