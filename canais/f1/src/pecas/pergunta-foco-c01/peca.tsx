import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Pergunta sobre a cena sem foco',
  descricao: 'A foto ou o vídeo perde o foco e a pergunta se escreve por cima, palavra por palavra. Se houver volta, a pergunta sobe e a cena fica nítida de novo.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)', padrao: '' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    pergunta: { tipo: 'texto', rotulo: 'Pergunta', padrao: '' },
    tempoPergunta: { tipo: 'numero', rotulo: 'Pergunta começa', padrao: 0.6 },
    tempoPerguntaFim: { tipo: 'numero', rotulo: 'Pergunta completa', padrao: 2.4 },
    tempoVolta: { tipo: 'numero', rotulo: 'Foco volta (0 = não volta)', padrao: 0 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.2, focoY: 0.4 })
  const t0 = c.tempoPergunta ?? 0.6
  const t1 = Math.max(t0 + 0.3, c.tempoPerguntaFim ?? 2.4)
  const volta = c.tempoVolta > 0 ? p(c.tempoVolta, 0.8, Easing.inOut(Easing.cubic)) : 0
  const desf = p(t0 - 0.3, 0.7, Easing.inOut(Easing.cubic)) * (1 - volta)
  const palavras = String(c.pergunta ?? '').split(/\s+/).filter(Boolean)
  const passo = (t1 - t0) / Math.max(1, palavras.length - 1)
  const arte: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z * (1 + desf * 0.03)})`, transformOrigin: origem, filter: `blur(${desf * 14}px) brightness(${1 - desf * 0.52})` }}>
        {c.video ? <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={arte} /> : <Img src={staticFile(c.imagem)} style={{ ...arte, objectFit: 'cover' }} />}
      </div>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - volta, transform: `translateY(${-volta * 160}px)` }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 40px', width: 1560, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 176, lineHeight: 1.2, color: '#F4F1EA', textShadow: '0 8px 40px rgba(0,0,0,.55)' }}>
          {palavras.map((w, i) => { const k = p(t0 + i * passo, 0.35); return <span key={i} style={{ opacity: k, transform: `translateY(${(1 - k) * 40}px)`, display: 'inline-block' }}>{w}</span> })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
