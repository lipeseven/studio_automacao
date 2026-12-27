import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Dupla na classificação',
  descricao: 'Primeira pessoa com a posição gigante passando por trás dela e a distância para o próximo; a câmera desliza para a segunda pessoa e a posição dela.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Primeira pessoa' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da primeira foto', padrao: 1.5 },
    recorte: { tipo: 'texto', rotulo: 'Contorno da primeira pessoa', padrao: '' },
    posicao1: { tipo: 'texto', rotulo: 'Posição da primeira', padrao: '' },
    nome1: { tipo: 'texto', rotulo: 'Nome da primeira', padrao: '' },
    distancia: { tipo: 'texto', rotulo: 'Distância', padrao: '' },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda pessoa' },
    posicao2: { tipo: 'texto', rotulo: 'Posição da segunda', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Nome da segunda', padrao: '' },
    tempoNome1: { tipo: 'numero', rotulo: 'Nome 1 entra', padrao: 1 },
    tempoPosicao1: { tipo: 'numero', rotulo: 'Posição 1 entra', padrao: 1.6 },
    tempoDistancia: { tipo: 'numero', rotulo: 'Distância entra', padrao: 2.6 },
    tempoTroca: { tipo: 'numero', rotulo: 'Câmera desliza', padrao: 4.5 },
    tempoPosicao2: { tipo: 'numero', rotulo: 'Posição 2 entra', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.1 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Segunda: zoom no começo', padrao: 1.1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Segunda: zoom no fim', padrao: 1 },
    focoX2: { tipo: 'numero', rotulo: 'Segunda: foco X', padrao: 0.6 },
    focoY2: { tipo: 'numero', rotulo: 'Segunda: foco Y', padrao: 0.2 },
    focoXAte2: { tipo: 'numero', rotulo: 'Segunda: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Segunda: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const tt = c.tempoTroca ?? 4.5
  const a = enquadre(c, f, quadros, { zoomAte: 1.12, focoY: 0.1 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1, focoY: 0.2 }, tt * fps)
  const [fx, fy] = a.origem.split(' ').map((x) => parseFloat(x) / 100)
  const prop = c.proporcao ?? 1.5
  const L = Math.max(1920, 1080 * prop)
  const A = L / prop
  const caixa: React.CSSProperties = { position: 'absolute', width: L, height: A, left: (1920 - L) * fx, top: (1080 - A) * fy }
  const lente: React.CSSProperties = { transform: `scale(${a.z})`, transformOrigin: a.origem }
  const { fundo, texto, destaque } = identidade.paleta
  const troca = p(tt, 0.65)
  const [n1, p1, d1, p2] = [p(c.tempoNome1 ?? 1, 0.5), p(c.tempoPosicao1 ?? 1.6, 0.55), p(c.tempoDistancia ?? 2.6, 0.5), p(c.tempoPosicao2 ?? 5, 0.45)]
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  const contorno = String(c.recorte ?? '').trim()
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateX(${-troca * 1920}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={lente}><Img src={staticFile(c.imagem)} style={{ ...caixa, filter: `brightness(${1 - p1 * 0.55}) saturate(${1 - p1 * 0.5})` }} /></AbsoluteFill>
        <div style={{ position: 'absolute', left: 1010, top: 130, fontSize: 760, lineHeight: 1, color: fundo, whiteSpace: 'nowrap', opacity: p1, transform: `translateX(${(1 - p1) * -260}px)` }}>{c.posicao1}</div>
        {contorno ? <AbsoluteFill style={lente}><Img src={staticFile(c.imagem)} style={{ ...caixa, clipPath: `polygon(${contorno})` }} /></AbsoluteFill> : null}
        <div style={{ ...dado, position: 'absolute', left: 90, bottom: 90, background: texto, color: fundo, fontSize: 88, padding: '12px 32px', clipPath: `inset(0 ${(1 - n1) * 100}% 0 0)` }}>{c.nome1}</div>
        <div style={{ ...dado, position: 'absolute', right: 90, bottom: 90, background: destaque, color: '#fff', fontSize: 88, padding: '12px 32px', clipPath: `inset(0 ${(1 - d1) * 100}% 0 0)` }}>{c.distancia}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - troca) * 1920}px)`, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
        <div style={{ position: 'absolute', left: 90, top: 100, fontSize: 640, lineHeight: 1, color: texto, whiteSpace: 'nowrap', opacity: p2, transform: `translateY(${(1 - p2) * 120}px)` }}>{c.posicao2}</div>
        <div style={{ ...dado, position: 'absolute', left: 90, bottom: 90, background: texto, color: fundo, fontSize: 88, padding: '12px 32px' }}>{c.nome2}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
