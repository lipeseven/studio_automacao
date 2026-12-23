import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Corte de lâmina',
  descricao: 'Carta ou arte alta desaba no centro da tela preta, um golpe de luz a atravessa na palavra e a parte de cima escorrega pelo corte. Para sentença, execução e ruptura.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Carta ou arte alta (fundo preto)' },
    tempoCorte: { tipo: 'numero', rotulo: 'Golpe em (s)', padrao: 1 },
    corteEsquerda: { tipo: 'numero', rotulo: 'Altura do corte à esquerda (0 a 1)', padrao: 0.3 },
    corteDireita: { tipo: 'numero', rotulo: 'Altura do corte à direita (0 a 1)', padrao: 0.16 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 717, H = 1080, L = (1920 - W) / 2

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const tc = campos.tempoCorte ?? 1
  const ye = campos.corteEsquerda ?? 0.3, yd = campos.corteDireita ?? 0.16
  const cai = interpolate(T, [0, 0.42], [0, 1], { ...lim, easing: Easing.out(Easing.back(1.1)) })
  const g = interpolate(T, [tc, tc + 0.12], [0, 1], lim)
  const some = interpolate(T, [tc + 0.12, tc + 0.5], [1, 0], lim)
  const k = Math.max(0, T - tc - 0.12)
  const desliza = 620 * k * k + 40 * Math.min(1, k * 8)
  const inclina = (ye - yd) * H / W
  // a linha do golpe continua o corte de borda a borda da tela
  const linha = (x: number) => ye * H - (x - L) * inclina
  const xg = -60 + g * 2040
  const metade = (clip: string, mov: string) => (
    <div style={{ position: 'absolute', left: L, top: 0, width: W, height: H, clipPath: clip, transform: mov }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
    </div>
  )
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - cai) * -1120}px)` }}>
        {metade(`polygon(0 ${ye * 100}%, 100% ${yd * 100}%, 100% 100%, 0 100%)`, 'none')}
        {metade(`polygon(0 0, 100% 0, 100% ${yd * 100}%, 0 ${ye * 100}%)`, `translate(${-desliza}px, ${desliza * inclina}px) rotate(${-k * k * 16}deg)`)}
      </div>
      {g > 0 && some > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: some }}>
          <polygon points={`-60,${linha(-60)} ${xg},${linha(xg) - 9} ${xg + 50},${linha(xg + 50)} ${xg},${linha(xg) + 9}`} fill="#fff" />
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
