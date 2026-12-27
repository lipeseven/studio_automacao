import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Pergunta e resposta seca',
  descricao: 'A foto perde o foco e uma pergunta se escreve por cima. A pessoa que responde empurra a cena para fora, com a resposta gigante passando por trás dela.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da pergunta' },
    pergunta: { tipo: 'texto', rotulo: 'Pergunta', padrao: '' },
    imagem2: { tipo: 'imagem', rotulo: 'Quem responde (16:9)' },
    recorte: { tipo: 'texto', rotulo: 'Contorno de quem responde', padrao: '' },
    resposta: { tipo: 'texto', rotulo: 'Resposta', padrao: '' },
    tempoPergunta: { tipo: 'numero', rotulo: 'Pergunta começa', padrao: 1.3 },
    tempoTroca: { tipo: 'numero', rotulo: 'Quem responde entra', padrao: 3.8 },
    tempoResposta: { tipo: 'numero', rotulo: 'Resposta entra', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.25 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.7 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Resposta: zoom no começo', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Resposta: zoom no fim', padrao: 1.08 },
    focoX2: { tipo: 'numero', rotulo: 'Resposta: foco X', padrao: 0.6 },
    focoY2: { tipo: 'numero', rotulo: 'Resposta: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Resposta: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Resposta: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const tt = c.tempoTroca ?? 3.8
  const a = enquadre(c, f, quadros, { zoomAte: 1.25, focoY: 0.7 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1.08, focoY: 0.4 }, tt * fps)
  const { fundo, texto } = identidade.paleta
  const tp = c.tempoPergunta ?? 1.3
  const desf = p(tp - 0.4, 0.8, Easing.inOut(Easing.cubic))
  const troca = p(tt, 0.7, Easing.out(Easing.cubic))
  const resp = p(c.tempoResposta ?? 5, 0.4)
  const palavras = String(c.pergunta ?? '').split(/\s+/).filter(Boolean)
  const passo = Math.min(0.32, Math.max(0.1, (tt - tp - 0.7) / Math.max(1, palavras.length)))
  const quem: React.CSSProperties = { position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem }
  const lente: React.CSSProperties = { transform: `scale(${b.z})`, transformOrigin: b.origem }
  const contorno = String(c.recorte ?? '').trim()
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateX(${-troca * 1920}px)` }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: `blur(${desf * 13}px) brightness(${1 - desf * 0.5})` }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 40px', width: 1500, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 190, lineHeight: 1.08, color: '#fff', textShadow: '0 8px 40px rgba(0,0,0,.55)' }}>
            {palavras.map((w, i) => { const k = p(tp + i * passo, 0.35); return <span key={i} style={{ opacity: k, transform: `translateY(${(1 - k) * 46}px)`, display: 'inline-block' }}>{w}</span> })}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - troca) * 1920}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={lente}><Img src={staticFile(c.imagem2)} style={{ ...quem, filter: `brightness(${1 - resp * 0.45})` }} /></AbsoluteFill>
        <div style={{ position: 'absolute', left: 50, top: 170, fontSize: 580, lineHeight: 1, color: fundo, whiteSpace: 'nowrap', opacity: resp, transform: `translateX(${(1 - resp) * 260}px)`, textShadow: '0 12px 50px rgba(0,0,0,.45)' }}>{c.resposta}</div>
        {contorno ? <AbsoluteFill style={lente}><Img src={staticFile(c.imagem2)} style={{ ...quem, clipPath: `polygon(${contorno})` }} /></AbsoluteFill> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
