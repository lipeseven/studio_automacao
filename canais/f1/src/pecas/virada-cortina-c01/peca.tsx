import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Cortina da virada',
  descricao: 'A foto perde a cor aos poucos e uma cortina escura sobe por cima com um número gigante e uma linha de apoio. Para negar o que veio antes.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    numero: { tipo: 'texto', rotulo: 'Número ou palavra', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Linha de apoio', padrao: '' },
    tempoCinza: { tipo: 'numero', rotulo: 'Cor começa a sair', padrao: 0.3 },
    tempoCortina: { tipo: 'numero', rotulo: 'Cortina sobe', padrao: 2.1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.4 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.inOut(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.5 })
  const { fundo, texto } = identidade.paleta
  const cinza = p(c.tempoCinza ?? 0.3, 1.8)
  const t = c.tempoCortina ?? 2.1
  const sobe = p(t, 0.8)
  const num = p(t + 0.2, 0.8, Easing.out(Easing.cubic))
  const apoio = p(t + 0.65, 0.5, Easing.out(Easing.cubic))
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `translateY(${-sobe * 180}px) scale(${z})`, transformOrigin: origem, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.4})` }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, background: texto, transform: `translateY(${(1 - sobe) * 1080}px)`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 760, lineHeight: 1, color: fundo, transform: `translateY(${(1 - num) * 320}px) scale(${1 + interpolate(f, [t * fps, quadros], [0, 0.05], K)})` }}>{c.numero}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 84, lineHeight: 1.1, color: fundo, opacity: apoio, transform: `translateY(${(1 - apoio) * 40}px)` }}>{c.apoio}</div>
      </div>
    </AbsoluteFill>
  )
}
