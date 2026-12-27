import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Cinza que ganha cor',
  descricao: 'A foto começa em cinza com uma palavra gigante por cima. A palavra sobe para fora e a cor volta, com a câmera já em movimento.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    palavra: { tipo: 'texto', rotulo: 'Palavra gigante', padrao: '' },
    tempoCor: { tipo: 'numero', rotulo: 'Cor volta', padrao: 1.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.4 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.4, focoY: 0.6 })
  const cor = interpolate(f, [(c.tempoCor ?? 1.2) * fps, ((c.tempoCor ?? 1.2) + 0.9) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
  const entra = interpolate(f, [0, 0.4 * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const corpo = Math.min(620, 3500 / Math.max(3, String(c.palavra ?? '').length))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${1 - cor}) brightness(${0.42 + cor * 0.6}) contrast(${1 + cor * 0.05})` }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: corpo, lineHeight: 1, color: identidade.paleta.fundo, textTransform: 'uppercase', whiteSpace: 'nowrap', opacity: entra, transform: `translateY(${(1 - entra) * 90 - cor * 1000}px)`, textShadow: '0 12px 60px rgba(0,0,0,.55)' }}>{c.palavra}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
