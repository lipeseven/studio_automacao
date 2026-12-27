import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Mergulho no ponto de fuga',
  descricao: 'A câmera acelera para o fundo da pista, as bordas borram como velocidade e uma palavra cresce a partir do horizonte. Para fechar o vídeo.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    palavra: { tipo: 'texto', rotulo: 'Palavra final', padrao: '' },
    fugaX: { tipo: 'numero', rotulo: 'Ponto de fuga X', padrao: 0.5 },
    fugaY: { tipo: 'numero', rotulo: 'Ponto de fuga Y', padrao: 0.2 },
    tempoAcelera: { tipo: 'numero', rotulo: 'Velocidade cresce', padrao: 1.2 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra cresce', padrao: 3.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.5 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  // Avanço que ganha velocidade: o quadro é curvado, os campos de zoom continuam valendo.
  const g = (quadros - 1) * Easing.in(Easing.quad)(Math.min(1, f / Math.max(1, quadros - 1)))
  const { z, origem } = enquadre(c, c.temposEnquadre ? f : g, quadros, { zoomAte: 1.5, focoY: 0.2 })
  const { fundo } = identidade.paleta
  const vel = interpolate(f, [(c.tempoAcelera ?? 1.2) * fps, quadros], [0, 1], { ...K, easing: Easing.inOut(Easing.quad) })
  const pal = interpolate(f, [(c.tempoPalavra ?? 3.2) * fps, ((c.tempoPalavra ?? 3.2) + 0.6) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const px = (c.fugaX ?? 0.5) * 100
  const py = (c.fugaY ?? 0.2) * 100
  const foto = (extra: number, estilo: React.CSSProperties = {}) => <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z * extra})`, transformOrigin: origem, ...estilo }} />
  // Borrão radial: cópias um pouco maiores, só nas bordas, longe do ponto de fuga.
  const borda = `radial-gradient(ellipse 55% 70% at ${px}% ${py}%, transparent 30%, #000 100%)`
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      {c.video ? <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }} /> : foto(1)}
      {c.video ? null : <AbsoluteFill style={{ maskImage: borda, WebkitMaskImage: borda }}>
        {[1, 2, 3, 4, 5].map((i) => <React.Fragment key={i}>{foto(1 + i * 0.022 * vel, { opacity: vel * (0.55 - i * 0.07) })}</React.Fragment>)}
      </AbsoluteFill>}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 85% at ${px}% ${py}%, rgba(0,0,0,0) 25%, rgba(0,0,0,.8))`, opacity: c.video ? 0.12 + vel * 0.3 : 0.25 + vel * 0.55 }} />
      <AbsoluteFill style={{ background: '#000', opacity: pal * 0.42 }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: 660, lineHeight: 1, color: fundo, whiteSpace: 'nowrap', opacity: interpolate(pal, [0, 0.5], [0, 1], K), transform: `translate(${(1 - pal) * ((px / 100) * 1920 - 960)}px, ${(1 - pal) * ((py / 100) * 1080 - 540)}px) scale(${0.08 + pal * 0.92})`, textShadow: '0 16px 80px rgba(0,0,0,.6)' }}>{c.palavra}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
