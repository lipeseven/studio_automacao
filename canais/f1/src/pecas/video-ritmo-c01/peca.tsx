import React from 'react'
import { AbsoluteFill, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Vídeo com velocidade',
  descricao: 'Vídeo real em tela cheia, sem texto, com velocidade ajustável: a câmera lenta faz um clipe curto cobrir a frase inteira.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    velocidade: { tipo: 'numero', rotulo: 'Velocidade', padrao: 1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

export function Peca({ campos: c, quadros, fps }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.5 })
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        <Video src={staticFile(c.video)} muted playbackRate={c.velocidade || 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
      </div>
    </AbsoluteFill>
  )
}
