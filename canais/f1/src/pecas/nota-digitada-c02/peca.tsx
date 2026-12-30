import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { Digitado } from '../../../../../motores/remotion/base/efeitos'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Nota que se escreve ao lado do retrato',
  descricao: 'Retrato em painel que perde a cor devagar e, na página ao lado, a notícia se escreve como nota oficial: data, frase e motivo. Para anúncio sério.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    data: T('Data'),
    texto: T('Notícia'),
    motivo: T('Motivo'),
    tempoData: N('Data entra', 1),
    tempoDigitacao: N('Notícia começa a se escrever', 2),
    tempoDigitacaoFim: N('Notícia termina', 4),
    tempoMotivo: N('Motivo entra', 5),
    zoomDe: N('Zoom no começo', 1.12), zoomAte: N('Zoom no fim', 1), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.3), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.3 })
  const { fundo, texto, apoio } = identidade.paleta
  const data = p(c.tempoData ?? 1, 0.7)
  const mot = p(c.tempoMotivo ?? 5, 0.7)
  const cinza = p(c.tempoDigitacao ?? 2, 2.4)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 100% at 20% 30%, rgba(255,255,255,.5), rgba(0,0,0,.08))' }} />
      <div style={{ position: 'absolute', left: 940, top: 0, width: 980, height: 1080, overflow: 'hidden', boxShadow: '-24px 0 80px rgba(0,0,0,.35)' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.12})` }} />
      </div>
      <div style={{ position: 'absolute', left: 100, top: 210, width: 780 }}>
        <div style={{ ...dado, fontSize: 64, color: apoio, opacity: data }}>{c.data}</div>
        <div style={{ height: 5, width: 760 * data, background: texto, margin: '22px 0 34px' }} />
        <div style={{ ...dado, fontSize: 122, lineHeight: 1.12, color: texto }}><Digitado texto={String(c.texto ?? '')} de={c.tempoDigitacao ?? 2} ate={c.tempoDigitacaoFim ?? 4} /></div>
        <div style={{ ...dado, fontSize: 64, color: apoio, marginTop: 36, opacity: mot, transform: `translateY(${(1 - mot) * 20}px)` }}>{c.motivo}</div>
      </div>
    </AbsoluteFill>
  )
}
