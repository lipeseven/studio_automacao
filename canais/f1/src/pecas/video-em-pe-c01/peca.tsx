import React from 'react'
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Vídeo em pé na frente da palavra',
  descricao: 'Página clara com um número ou palavra gigante e um vídeo vertical em painel na frente, cobrindo a ponta da letra.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo vertical' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    palavra: { tipo: 'texto', rotulo: 'Número ou palavra', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Linha de apoio', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado do vídeo', padrao: 'direita', opcoes: ['direita', 'esquerda'] },
    larguraDoPainel: { tipo: 'numero', rotulo: 'Largura do painel', padrao: 640 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 1 },
    tempoApoio: { tipo: 'numero', rotulo: 'Apoio entra', padrao: 1.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.12 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const esq = c.lado === 'esquerda'
  const L = c.larguraDoPainel ?? 640
  const painel = p(0, 0.9)
  const pal = p(c.tempoPalavra ?? 1, 0.6)
  const apo = p(c.tempoApoio ?? 1.6, 0.5)
  const deriva = interpolate(f, [0, quadros], [0, 1], K)
  const livre = 1920 - 130 - L
  const n = Math.max(2, String(c.palavra ?? '').length)
  const corpo = Math.min(720, (livre - 20) / (0.54 * n))
  const lado = esq ? 'right' : 'left'
  const sentido = esq ? 1 : -1
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 90% at ${esq ? 70 : 30}% 35%, rgba(255,255,255,.55), rgba(0,0,0,.09))` }} />
      <div style={{ position: 'absolute', [lado]: 90, top: 540 - corpo * 0.66, fontSize: corpo, lineHeight: 1.16, color: texto, whiteSpace: 'nowrap', opacity: pal, transform: `translateX(${sentido * ((1 - pal) * 160 + deriva * -26)}px)` }}>{c.palavra}</div>
      {c.apoio ? <div style={{ position: 'absolute', [lado]: 96, top: 540 + corpo * 0.5, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 72, lineHeight: 1.2, padding: '8px 28px', background: destaque, color: '#fff', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - apo) * 100}% 0 0)` }}>{c.apoio}</div> : null}
      <div style={{ position: 'absolute', [esq ? 'left' : 'right']: 70, top: 40, width: L, height: 1000, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,.42)', transform: `translateY(${(1 - painel) * 1120 - deriva * 10}px)` }}>
        <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
          <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
        </div>
      </div>
    </AbsoluteFill>
  )
}
