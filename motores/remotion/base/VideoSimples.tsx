import React from 'react'
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { PropsDaPeca } from './tipos'

// Peça base do sistema: vídeo do acervo em tela cheia, sem som, com zoom lento. Par da peça "imagem"; serve de troca simples de imagem para vídeo.
export function VideoSimples({ campos, quadros, fps }: PropsDaPeca<{ video: string; videoInicio?: number; zoomDe?: number; zoomAte?: number; focoX?: number; focoY?: number }>) {
  const frame = useCurrentFrame()
  const z = interpolate(frame, [0, quadros], [campos.zoomDe ?? 1, campos.zoomAte ?? 1.04], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: `${(campos.focoX ?? 0.5) * 100}% ${(campos.focoY ?? 0.5) * 100}%` }}>
        <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
      </div>
    </AbsoluteFill>
  )
}
