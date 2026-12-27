import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Detalhe enorme que pousa ao lado',
  descricao: 'Foto em tela cheia; um detalhe (foto, ou logo em PNG com fundo vazado, que entra solto, sem moldura) invade a cena grande demais, diminui e pousa no espaço livre, com uma anotação à mão. Para ligar duas coisas de mesmo nome.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto de fundo' },
    detalhe: { tipo: 'imagem', rotulo: 'Foto do detalhe' },
    nota: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    larguraDetalhe: { tipo: 'numero', rotulo: 'Largura do detalhe', padrao: 520 },
    alturaDetalhe: { tipo: 'numero', rotulo: 'Altura do detalhe', padrao: 700 },
    tempoDetalhe: { tipo: 'numero', rotulo: 'Detalhe entra', padrao: 1.3 },
    tempoNota: { tipo: 'numero', rotulo: 'Anotação entra', padrao: 2.9 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.5 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.35 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.1 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: 0.4 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Detalhe: zoom no começo', padrao: 3.4 },
    zoomAte2: { tipo: 'numero', rotulo: 'Detalhe: zoom no fim', padrao: 3.8 },
    focoX2: { tipo: 'numero', rotulo: 'Detalhe: foco X', padrao: 0.7 },
    focoY2: { tipo: 'numero', rotulo: 'Detalhe: foco Y', padrao: 0.5 },
    focoXAte2: { tipo: 'numero', rotulo: 'Detalhe: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Detalhe: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const a = enquadre(c, f, quadros, { zoomAte: 1.05, focoY: 0.1 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 3.8, focoY: 0.5 })
  const ent = p(c.tempoDetalhe ?? 1.3, 1)
  const nota = p(c.tempoNota ?? 2.9, 0.6)
  const l = c.larguraDetalhe ?? 520
  const h = c.alturaDetalhe ?? 700
  const { texto, fundo } = identidade.paleta
  const solto = /\.png$/i.test(String(c.detalhe)) // logo recortado: sem cartão nem corte
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: `brightness(${1 - ent * 0.15})` }} />
      <div style={{ position: 'absolute', left: 1500 - l / 2, top: 80, width: l, height: h, transform: `translateX(${(1 - ent) * 2100}px) scale(${2.7 - ent * 1.7})`, ...(solto ? { filter: 'drop-shadow(0 34px 50px rgba(0,0,0,.55))' } : { boxShadow: '0 50px 110px rgba(0,0,0,.55)', overflow: 'hidden' }) }}>
        <Img src={staticFile(c.detalhe)} style={solto ? { width: '100%', height: '100%', objectFit: 'contain' } : { width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
      </div>
      {c.nota ? (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
            <path d="M 1080 850 C 960 840, 860 720, 850 560 M 812 612 L 849 548 L 896 604" fill="none" stroke={fundo} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - nota} opacity={nota > 0 ? 1 : 0} />
          </svg>
          <div style={{ position: 'absolute', left: 1100, top: 822, background: fundo, color: texto, padding: '6px 34px 12px', fontFamily: identidade.fontes?.anotacao?.familia ?? "'Segoe Print', cursive", fontSize: 74, lineHeight: 1.35, whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)` }}>{c.nota}</div>
        </>
      ) : null}
    </AbsoluteFill>
  )
}
