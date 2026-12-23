import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { CameraDaCapa } from './tipos'

// Câmera virtual sobre a capa inteira (imagem única, nunca recortada): zoom e pan de ícone em ícone.
// Abertura (sem "de"): zoom de 1 até o zoom do conjunto enquanto o ícone vai ao centro.
// Transição (com "de"): a câmera já começa fechada no ícone anterior e só desliza até o novo, com zoom constante.
// Fica por cima do capítulo e some com uma fusão curta no fim, revelando a página por baixo.
export function CameraCapa({ camera, fps }: { camera: CameraDaCapa; fps: number }) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const total = Math.max(2, Math.round(camera.duracao * fps))
  const fusao = Math.min(Math.round(0.35 * fps), Math.floor(total / 2))
  if (frame >= total) return null
  const movimento = Math.max(1, total - fusao)
  const abertura = !camera.de
  // `chega`: segundos até o enquadramento final; dali até a fusão a câmera fica parada.
  const fim = camera.chega ? Math.max(1, Math.min(movimento, Math.round(camera.chega * fps))) : abertura ? movimento : Math.max(1, Math.round(movimento * 0.8))
  const t = Easing.inOut(Easing.cubic)(interpolate(frame, [0, fim], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const de = camera.de ?? { x: 0.5, y: 0.5, zoom: 1 }
  const x = de.x + (camera.para.x - de.x) * t
  const y = de.y + (camera.para.y - de.y) * t
  const z = abertura ? 1 + (camera.zoom - 1) * t : camera.zoom
  const opacidade = interpolate(frame, [total - fusao, total], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', opacity: opacidade, background: camera.fundo ?? '#ffffff' }}>
      <Img src={staticFile(camera.imagem)} style={{ position: 'absolute', left: 0, top: 0, width, height, transformOrigin: '0 0', transform: `translate(${width / 2 - x * width * z}px, ${height / 2 - y * height * z}px) scale(${z})` }} />
    </AbsoluteFill>
  )
}
