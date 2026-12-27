import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Retrato sóbrio',
  descricao: 'Retrato em tela cheia com luz que se recolhe devagar e uma informação curta ao lado. Para assunto delicado: sem palavra gigante e sem suspense.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    rotulo: { tipo: 'texto', rotulo: 'Rótulo pequeno', padrao: '' },
    texto: { tipo: 'texto', rotulo: 'Informação', padrao: '' },
    tempoRotulo: { tipo: 'numero', rotulo: 'Rótulo entra', padrao: 0.5 },
    tempoTexto: { tipo: 'numero', rotulo: 'Informação entra', padrao: 1.4 },
    tempoLuz: { tipo: 'numero', rotulo: 'Luz se recolhe', padrao: 2.1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.2, focoY: 0.3 })
  const luz = p(c.tempoLuz ?? 2.1, 1.5)
  const r = p(c.tempoRotulo ?? 0.5, 0.7)
  const t = p(c.tempoTexto ?? 1.4, 0.8)
  const fonte: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', color: identidade.paleta.fundo }
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${95 - luz * 38}% ${120 - luz * 40}% at 62% 36%, rgba(12,8,9,0) 35%, rgba(12,8,9,${0.6 + luz * 0.3}))` }} />
      <div style={{ position: 'absolute', left: 120, top: 640 }}>
        <div style={{ ...fonte, fontSize: 48, letterSpacing: 2, opacity: r * 0.85 }}>{c.rotulo}</div>
        <div style={{ height: 4, width: 330 * r, background: identidade.paleta.fundo, opacity: 0.6, margin: '16px 0 14px' }} />
        <div style={{ ...fonte, fontSize: 116, lineHeight: 1.05, opacity: t, transform: `translateY(${(1 - t) * 18}px)` }}>{c.texto}</div>
      </div>
    </AbsoluteFill>
  )
}
