import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Luz que troca de lado',
  descricao: 'Foto de dois carros lado a lado: a luz fica no carro do assunto com o ponto forte, depois passa para o rival com o ponto fraco. Setas dizem se ajuda ou atrapalha.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    ladoDoAssunto: { tipo: 'opcao', rotulo: 'Lado do carro do assunto', padrao: 'direita', opcoes: ['direita', 'esquerda'] },
    forte: { tipo: 'texto', rotulo: 'Ponto forte', padrao: '' },
    fraco: { tipo: 'texto', rotulo: 'Ponto fraco', padrao: '' },
    tempoForte: { tipo: 'numero', rotulo: 'Ponto forte entra', padrao: 0.5 },
    tempoFraco: { tipo: 'numero', rotulo: 'Luz troca de lado', padrao: 1.7 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.25 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.25 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 1 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.7 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: 0 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.25, focoY: 0.7 })
  const { fundo, texto, destaque } = identidade.paleta
  const direita = c.ladoDoAssunto !== 'esquerda'
  const troca = p(c.tempoFraco ?? 1.7, 0.9, Easing.inOut(Easing.cubic))
  const centro = direita ? 72 - troca * 44 : 28 + troca * 44
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1 }
  const bloco = (t: string, sobe: boolean, entra: number) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 30, background: sobe ? fundo : destaque, color: sobe ? texto : '#fff', padding: '22px 38px', clipPath: `inset(0 ${(1 - entra) * 100}% 0 0)` }}>
      <svg width={64} height={76} viewBox="0 0 64 76" style={{ transform: `translateY(${(1 - entra) * (sobe ? 60 : -60)}px)` }}><path d={sobe ? 'M32 74 V8 M6 34 L32 6 L58 34' : 'M32 2 V68 M6 42 L32 70 L58 42'} fill="none" stroke="currentColor" strokeWidth={11} /></svg>
      <span style={{ ...dado, fontSize: 92 }}>{t}</span>
    </div>
  )
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 80% at ${centro}% 62%, rgba(10,11,13,0) 45%, rgba(10,11,13,.72))` }} />
      <div style={{ position: 'absolute', left: 90, top: 80 }}>{bloco(c.forte, true, p(c.tempoForte ?? 0.5, 0.5))}</div>
      <div style={{ position: 'absolute', left: 90, top: 240 }}>{bloco(c.fraco, false, p(c.tempoFraco ?? 1.7, 0.6))}</div>
    </AbsoluteFill>
  )
}
