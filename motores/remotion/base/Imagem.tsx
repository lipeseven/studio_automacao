import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { PropsDaPeca } from './tipos'

// Peça base do sistema: imagem em tela cheia com zoom lento. É só o ponto de partida: o Diretor cria as peças do vídeo.
export function Imagem({ campos, quadros }: PropsDaPeca<{ imagem: string; zoomDe?: number; zoomAte?: number; focoX?: number; focoY?: number }>) {
  const frame = useCurrentFrame()
  const z = interpolate(frame, [0, quadros], [campos.zoomDe ?? 1, campos.zoomAte ?? 1.08], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`, transformOrigin: `${(campos.focoX ?? 0.5) * 100}% ${(campos.focoY ?? 0.5) * 100}%` }} />
    </AbsoluteFill>
  )
}
