import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Marca do rival cortada ao meio',
  descricao: 'Foto real com câmera que recua; a marca do rival entra em letra gigante e é cortada por uma linha fina; as duas partes escorregam uma contra a outra e saem.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    local: { tipo: 'texto', rotulo: 'Lugar e data', padrao: '' },
    feito: { tipo: 'texto', rotulo: 'O feito', padrao: '' },
    dono: { tipo: 'texto', rotulo: 'De quem é a marca', padrao: '' },
    faixa: { tipo: 'texto', rotulo: 'Marca em letra gigante', padrao: '' },
    tempoLocal: { tipo: 'numero', rotulo: 'Lugar entra', padrao: 1.5 },
    tempoFeito: { tipo: 'numero', rotulo: 'Feito entra', padrao: 4 },
    tempoFaixa: { tipo: 'numero', rotulo: 'Marca entra', padrao: 5.6 },
    tempoParte: { tipo: 'numero', rotulo: 'Marca é cortada', padrao: 6.4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.6 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.25 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
// Linha do corte, em px da tela: da borda esquerda à direita.
const CORTE_E = 905
const CORTE_D = 795
const INCLINA = (CORTE_D - CORTE_E) / 1920

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.6 })
  const { fundo, texto, destaque } = identidade.paleta
  const local = p(c.tempoLocal ?? 1.5, 0.5)
  const feito = p(c.tempoFeito ?? 4, 0.5)
  const faixa = p(c.tempoFaixa ?? 5.6, 0.6, Easing.out(Easing.exp))
  const tp = c.tempoParte ?? 6.4
  const fio = p(tp - 0.16, 0.28, Easing.inOut(Easing.cubic)) // a linha passa primeiro, o corte vem com ela
  const parte = p(tp, 0.8, Easing.out(Easing.exp))
  const deriva = interpolate(f, [tp * fps, quadros], [0, 1], K)
  const sai = p(tp + 1.75, 0.55, Easing.inOut(Easing.cubic)) // cada parte se recolhe por máscara, sem ficar translúcida
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  const corpo = Math.min(400, 3300 / Math.max(4, String(c.faixa ?? '').length))
  const palavra = (de = 0, ate = 0) => (
    <div style={{ position: 'absolute', left: 90, top: 660, height: 380, lineHeight: '380px', fontSize: corpo, color: fundo, textTransform: 'uppercase', whiteSpace: 'nowrap', clipPath: `inset(0 ${Math.max(1 - faixa, ate) * 100}% 0 ${de * 100}%)`, transform: `translateX(${(1 - faixa) * -60}px)` }}>{c.faixa}</div>
  )
  // As duas partes são a mesma palavra, recortada pela linha inclinada: escorregam ao longo dela, em sentidos opostos.
  const metade = (cima: boolean) => {
    const s = (cima ? -1 : 1) * (parte * 46 + deriva * 14 + sai * 90)
    return (
      <AbsoluteFill style={{ clipPath: cima ? `polygon(0 0, 100% 0, 100% ${CORTE_D}px, 0 ${CORTE_E}px)` : `polygon(0 ${CORTE_E}px, 100% ${CORTE_D}px, 100% 100%, 0 100%)`, transform: `translate(${s}px, ${s * INCLINA + (cima ? -5 : 5) * parte}px)` }}>{cima ? palavra(0, sai) : palavra(sai, 0)}</AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <AbsoluteFill style={{ background: `linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,0) 35%, rgba(0,0,0,${0.15 + faixa * 0.25}))` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 38%, rgba(10,11,13,.93) 82%)', opacity: faixa * (1 - sai * 0.75) }} />
      <div style={{ position: 'absolute', left: 90, top: 80 }}>
        <div style={{ ...dado, width: 'max-content', background: fundo, color: texto, fontSize: 62, padding: '10px 28px', clipPath: `inset(0 ${(1 - local) * 100}% 0 0)` }}>{c.local}</div>
        <div style={{ ...dado, width: 'max-content', background: destaque, color: '#fff', fontSize: 88, padding: '12px 28px', clipPath: `inset(0 ${(1 - feito) * 100}% 0 0)` }}>{c.feito}</div>
      </div>
      <div style={{ ...dado, position: 'absolute', left: 96, top: 604, color: '#fff', fontSize: 72, clipPath: `inset(0 ${(1 - faixa) * 100}% 0 0)`, opacity: 1 - sai }}>{c.dono}</div>
      {parte > 0 ? <>{metade(true)}{metade(false)}</> : palavra()}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs><linearGradient id="fio-ip" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={1920} y2={0}><stop offset="0" stopColor={destaque} stopOpacity={0} /><stop offset="0.12" stopColor={destaque} /><stop offset="0.88" stopColor={destaque} /><stop offset="1" stopColor={destaque} stopOpacity={0} /></linearGradient></defs>
        <path d={`M 0 ${CORTE_E} L 1920 ${CORTE_D}`} fill="none" stroke="url(#fio-ip)" strokeWidth={9 - parte * 4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - fio} opacity={(fio > 0 ? 1 : 0) * (1 - sai)} />
      </svg>
    </AbsoluteFill>
  )
}
