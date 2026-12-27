import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Retrato que sai e deixa a palavra',
  descricao: 'Retrato em cartão na frente de uma palavra gigante. Na saída, o cartão deixa a tela e a palavra fica inteira e limpa.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    cargo: { tipo: 'texto', rotulo: 'Cargo', padrao: '' },
    palavra: { tipo: 'texto', rotulo: 'Palavra gigante', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra', padrao: 0.4 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 2.6 },
    tempoSaida: { tipo: 'numero', rotulo: 'Retrato sai', padrao: 3.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const LC = 640
const AC = 800

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.1, focoY: 0.4 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const nome = p(c.tempoNome ?? 0.4, 0.6)
  const pal = p(c.tempoPalavra ?? 2.6, 0.55)
  const sai = p(c.tempoSaida ?? 3.5, 0.85, Easing.inOut(Easing.cubic))
  const chega = p(-0.2, 1.1)
  const cam = interpolate(f, [0, quadros], [1.06, 1])
  const corpo = Math.min(560, 3420 / Math.max(3, String(c.palavra ?? '').length))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%' }
  const x = (1920 - LC) / 2
  const y = (1080 - AC) / 2
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,.55), rgba(0,0,0,.10))' }} />
      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: corpo, lineHeight: 1, color: destaque, whiteSpace: 'nowrap', textTransform: 'uppercase', opacity: pal, transform: `translateY(${(1 - pal) * 150}px)` }}>{c.palavra}</div>
        </AbsoluteFill>
        <div style={{ position: 'absolute', left: x, top: y, width: LC, height: AC, transform: `translateX(${sai * 1500}px) scale(${1.1 - chega * 0.1})`, boxShadow: '0 40px 90px rgba(0,0,0,.38)' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', left: -50, bottom: 54, opacity: nome, transform: `translateX(${(1 - nome) * -70}px)` }}>
            <div style={{ ...dado, background: texto, color: fundo, fontSize: 66, padding: '10px 28px', width: 'max-content', lineHeight: 1.1 }}>{c.nome}</div>
            {c.cargo ? <div style={{ ...dado, background: apoio, color: '#fff', fontSize: 42, padding: '8px 28px', width: 'max-content', lineHeight: 1.1 }}>{c.cargo}</div> : null}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
