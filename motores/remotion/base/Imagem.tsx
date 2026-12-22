import React from 'react'
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion'
import type { PropsDaPeca } from './tipos'
import { enquadre } from './enquadre'

// Peça base do sistema: imagem em tela cheia com zoom lento. É só o ponto de partida: o Diretor cria as peças do vídeo.
export function Imagem({ campos, quadros }: PropsDaPeca<{ imagem: string; zoomDe?: number; zoomAte?: number; focoX?: number; focoY?: number; focoXAte?: number; focoYAte?: number }>) {
  const frame = useCurrentFrame()
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
    </AbsoluteFill>
  )
}
