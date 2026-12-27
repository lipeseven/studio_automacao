import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { embaralhado } from '../../../../../motores/remotion/base/efeitos'

export const meta: MetaDaPeca = {
  nome: 'Palavra que vira outra no horizonte',
  descricao: 'Foto de céu claro cujo topo se funde à página. Uma palavra gigante ocupa o céu e as letras se embaralham até formar a segunda palavra; a câmera arranca e depois perde força.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    palavra1: { tipo: 'texto', rotulo: 'Primeira palavra', padrao: '' },
    palavra2: { tipo: 'texto', rotulo: 'Segunda palavra', padrao: '' },
    tempoPalavra1: { tipo: 'numero', rotulo: 'Primeira palavra entra', padrao: 1 },
    tempoPalavra2: { tipo: 'numero', rotulo: 'Segunda palavra se forma', padrao: 2.5 },
    tempoPalavra2Fim: { tipo: 'numero', rotulo: 'Segunda palavra termina de se formar', padrao: 3.1 },
    larguraDaFoto: { tipo: 'numero', rotulo: 'Largura da foto', padrao: 1920 },
    alturaDaFoto: { tipo: 'numero', rotulo: 'Altura da foto', padrao: 860 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.7 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  // A câmera anda muito no começo e quase para no fim: o quadro é que é curvado, não os campos.
  const g = (quadros - 1) * Easing.out(Easing.poly(4))(Math.min(1, f / Math.max(1, quadros - 1)))
  const { z, origem } = enquadre(c, c.temposEnquadre ? f : g, quadros, { zoomAte: 1.05, focoY: 0.7 })
  const { fundo, texto, destaque } = identidade.paleta
  const t1 = c.tempoPalavra1 ?? 1
  const t2 = c.tempoPalavra2 ?? 2.5
  const entra = interpolate(f, [t1 * fps, (t1 + 0.45) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const k = interpolate(f, [t2 * fps, Math.max(t2 + 0.1, c.tempoPalavra2Fim ?? t2 + 0.6) * fps], [0, 1], K)
  const a = String(c.palavra1 ?? '').toUpperCase()
  const b = String(c.palavra2 ?? '').toUpperCase()
  const n = Math.max(a.length, b.length)
  const letras = embaralhado(a, b, k * 0.95, f)
  const h = c.alturaDaFoto ?? 860
  const cor = k > 0.5 ? destaque : texto
  const mascara = 'linear-gradient(transparent 0%, rgba(0,0,0,.25) 12%, #000 34%)'
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 36, textAlign: 'center', fontSize: Math.min(420, 3000 / Math.max(4, n)), lineHeight: 1, color: cor, whiteSpace: 'nowrap', opacity: entra, transform: `translateY(${(1 - entra) * 200}px)` }}>{letras}</div>
      <div style={{ position: 'absolute', left: (1920 - (c.larguraDaFoto ?? 1920)) / 2, top: 1080 - h, width: c.larguraDaFoto ?? 1920, height: h, overflow: 'hidden', mixBlendMode: 'multiply', maskImage: mascara, WebkitMaskImage: mascara }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
    </AbsoluteFill>
  )
}
