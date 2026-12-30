import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { Digitado } from '../../../../../motores/remotion/base/efeitos'

export const meta: MetaDaPeca = {
  nome: 'Notícia com fonte à vista',
  descricao: 'A foto recua até virar um cartão, a fonte é nomeada e os pontos da notícia se escrevem ao lado. Para o que foi publicado por alguém e não é fato confirmado.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    fonte: { tipo: 'texto', rotulo: 'Quem publicou', padrao: '' },
    aviso: { tipo: 'texto', rotulo: 'Aviso', padrao: '' },
    item1: { tipo: 'texto', rotulo: 'Ponto 1', padrao: '' },
    item2: { tipo: 'texto', rotulo: 'Ponto 2', padrao: '' },
    tempoFonte: { tipo: 'numero', rotulo: 'Fonte entra', padrao: 1 },
    tempoItem1: { tipo: 'numero', rotulo: 'Ponto 1 começa', padrao: 3 },
    tempoItem1Fim: { tipo: 'numero', rotulo: 'Ponto 1 termina', padrao: 4.5 },
    tempoItem2: { tipo: 'numero', rotulo: 'Ponto 2 começa', padrao: 6 },
    tempoItem2Fim: { tipo: 'numero', rotulo: 'Ponto 2 termina', padrao: 7.5 },
    larguraDaFoto: { tipo: 'numero', rotulo: 'Largura do cartão', padrao: 900 },
    alturaDaFoto: { tipo: 'numero', rotulo: 'Altura do cartão', padrao: 700 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.2 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.02 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.4 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.02, focoY: 0.6 })
  const { fundo, texto, destaque } = identidade.paleta
  const r = p(0.15, 1, Easing.inOut(Easing.cubic))
  const L = 1920 + ((c.larguraDaFoto ?? 900) - 1920) * r
  const A = 1080 + ((c.alturaDaFoto ?? 700) - 1080) * r
  const fonte = p(c.tempoFonte ?? 1, 0.5)
  const deriva = interpolate(f, [0, quadros], [0, -14], K)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  const x = 90 + (c.larguraDaFoto ?? 900) + 80
  const item = (n: 1 | 2, topo: number) => {
    const t0 = c[`tempoItem${n}`] ?? 3
    const k = p(t0 - 0.2, 0.4)
    return c[`item${n}`] ? (
      <div style={{ ...dado, position: 'absolute', left: x, top: topo, width: 1920 - x - 80, fontSize: 92, color: texto, display: 'flex', gap: 28 }}>
        <div style={{ flex: '0 0 10px', background: destaque, transform: `scaleY(${k})`, transformOrigin: '50% 0' }} />
        <div><Digitado texto={c[`item${n}`]} de={t0} ate={Math.max(t0 + 0.2, c[`tempoItem${n}Fim`] ?? t0 + 1.5)} /></div>
      </div>
    ) : null
  }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 90 * r, top: ((1080 - (c.alturaDaFoto ?? 700)) / 2 + 40) * r + deriva * r, width: L, height: A, overflow: 'hidden', boxShadow: `0 40px 90px rgba(0,0,0,${0.35 * r})` }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      <div style={{ position: 'absolute', left: 90, top: 80, display: 'flex', clipPath: `inset(0 ${(1 - fonte) * 100}% 0 0)` }}>
        <div style={{ ...dado, fontSize: 62, padding: '8px 28px', background: texto, color: '#F4F1EA', whiteSpace: 'nowrap' }}>{c.fonte}</div>
        {c.aviso ? <div style={{ ...dado, fontSize: 62, padding: '8px 28px', background: destaque, color: '#fff', whiteSpace: 'nowrap' }}>{c.aviso}</div> : null}
      </div>
      {item(1, 270)}
      {item(2, 620)}
    </AbsoluteFill>
  )
}
