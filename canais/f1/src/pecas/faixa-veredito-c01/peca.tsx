import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Cena que para com veredito',
  descricao: 'A câmera avança sobre a ação e um círculo à mão marca o assunto. De repente a cena para, perde a cor, e uma faixa diagonal traz o veredito.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    veredito: { tipo: 'texto', rotulo: 'Veredito', padrao: '' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da foto', padrao: 1.778 },
    alvoX: { tipo: 'numero', rotulo: 'Círculo: centro X', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Círculo: centro Y', padrao: 0.5 },
    alvoL: { tipo: 'numero', rotulo: 'Círculo: largura', padrao: 0.2 },
    alvoA: { tipo: 'numero', rotulo: 'Círculo: altura', padrao: 0.25 },
    tempoCirculo: { tipo: 'numero', rotulo: 'Círculo se desenha', padrao: 1.6 },
    tempoPara: { tipo: 'numero', rotulo: 'Cena para', padrao: 3.3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.8 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const para = (c.tempoPara ?? 3.3) * fps
  const { z, origem } = enquadre(c, Math.min(f, para), Math.round(para), { zoomAte: 1.8, focoY: 0.6 }) // a câmera congela junto com a cena
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const prop = c.proporcao ?? 1.778
  const L = Math.max(1920, 1080 * prop)
  const A = L / prop
  const cx = ((1920 - L) * fx + (c.alvoX ?? 0.5) * L - 1920 * fx) * z + 1920 * fx
  const cy = ((1080 - A) * fy + (c.alvoY ?? 0.5) * A - 1080 * fy) * z + 1080 * fy
  const rx = ((c.alvoL ?? 0.2) * L * z) / 2
  const ry = ((c.alvoA ?? 0.25) * A * z) / 2
  const circ = p(c.tempoCirculo ?? 1.6, 0.6, Easing.inOut(Easing.cubic))
  const stop = p(c.tempoPara ?? 3.3, 0.45)
  const faixa = p((c.tempoPara ?? 3.3) + 0.05, 0.4)
  const { fundo, texto, destaque } = identidade.paleta
  const corpo = Math.min(340, 3500 / Math.max(5, String(c.veredito ?? '').length))
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${stop}) brightness(${1 - stop * 0.4})` }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M ${cx + rx * 0.7} ${cy - ry * 0.82} C ${cx - rx * 0.5} ${cy - ry * 1.4}, ${cx - rx * 1.35} ${cy - ry * 0.4}, ${cx - rx} ${cy + ry * 0.35} C ${cx - rx * 0.6} ${cy + ry * 1.35}, ${cx + rx * 0.9} ${cy + ry * 1.2}, ${cx + rx * 1.05} ${cy + ry * 0.1} C ${cx + rx * 1.1} ${cy - ry * 0.6}, ${cx + rx * 0.5} ${cy - ry * 1.15}, ${cx - rx * 0.1} ${cy - ry * 1.12}`} fill="none" stroke={fundo} strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - circ} opacity={circ > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: -160, top: 540 - 200, width: 2240, height: 400, background: destaque, transform: `rotate(-6deg) translateX(${interpolate(f, [para, quadros], [0, -30], K)}px)`, clipPath: `inset(0 ${(1 - faixa) * 100}% 0 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <div style={{ fontSize: corpo, lineHeight: 1, color: '#fff', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{c.veredito}</div>
      </div>
    </AbsoluteFill>
  )
}
