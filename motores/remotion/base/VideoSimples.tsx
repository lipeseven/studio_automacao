import React from 'react'
import { AbsoluteFill, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { PropsDaPeca } from './tipos'
import { enquadre } from './enquadre'

// Peça base do sistema: vídeo do acervo em tela cheia, sem som, com zoom lento. Par da peça "imagem"; serve de troca simples de imagem para vídeo.
export function VideoSimples({ campos, quadros, fps }: PropsDaPeca<{ video: string; videoInicio?: number; zoomDe?: number; zoomAte?: number; focoX?: number; focoY?: number; focoXAte?: number; focoYAte?: number }>) {
  const frame = useCurrentFrame()
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.5 })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
      </div>
    </AbsoluteFill>
  )
}
