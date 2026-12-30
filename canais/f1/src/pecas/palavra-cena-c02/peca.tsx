import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Palavra que apaga a cena',
  descricao: 'Foto real com câmera lenta; na palavra certa a cena perde luz e cor e uma palavra gigante sobe por cima. No centro ela é veredito; embaixo, anúncio.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    palavra: { tipo: 'texto', rotulo: 'Palavra gigante', padrao: '' },
    lugar: { tipo: 'opcao', rotulo: 'Lugar da palavra', padrao: 'centro', opcoes: ['centro', 'embaixo'] },
    cinza: N('Quanto da cor sai', 1),
    tempoPalavra: N('Palavra entra', 2),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.2), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.5), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const t = c.tempoPalavra ?? 2
  const p = (de: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [de * fps, (de + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.2, focoY: 0.5 })
  const apaga = p(t - 0.7, 1, Easing.inOut(Easing.cubic))
  const k = p(t - 0.12, 0.45)
  const embaixo = c.lugar === 'embaixo'
  const corpo = Math.min(embaixo ? 380 : 620, 3200 / Math.max(3, String(c.palavra ?? '').length))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${apaga * (c.cinza ?? 1)}) brightness(${1 - apaga * (embaixo ? 0.3 : 0.55)})` }} />
      {embaixo ? <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 40%, rgba(10,11,13,.8))', opacity: apaga }} /> : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: embaixo ? 1010 - corpo * 1.3 : 540 - corpo * 0.68, textAlign: 'center', fontSize: corpo, lineHeight: 1.3, whiteSpace: 'nowrap', textTransform: 'uppercase', color: identidade.paleta.fundo, textShadow: '0 14px 60px rgba(0,0,0,.5)', opacity: k, transform: `translateY(${(1 - k) * 120}px) scale(${1 + interpolate(f, [t * fps, Math.max(t * fps + 1, quadros)], [0, 0.03], K)})` }}>{c.palavra}</div>
    </AbsoluteFill>
  )
}
