import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Carro na frente, motor sem foco',
  descricao: 'Foto real ao fundo, nítida no começo. O carro 3D entra e toma a frente, e o fundo perde o foco e a luz: a prioridade vira profundidade.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do fundo' },
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    rotuloFrente: { tipo: 'texto', rotulo: 'Rótulo do carro', padrao: '' },
    rotuloFundo: { tipo: 'texto', rotulo: 'Rótulo do fundo', padrao: '' },
    tempoCarro: { tipo: 'numero', rotulo: 'Carro entra', padrao: 2.4 },
    tempoFrente: { tipo: 'numero', rotulo: 'Rótulo do carro entra', padrao: 3.6 },
    tempoDesfoca: { tipo: 'numero', rotulo: 'Fundo perde o foco', padrao: 4.6 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.25 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.02 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.inOut(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.02, focoY: 0.2 })
  const { fundo, texto, destaque } = identidade.paleta
  const tc = c.tempoCarro ?? 2.4
  const entra = p(tc, 1.2, Easing.out(Easing.cubic))
  const des = p(c.tempoDesfoca ?? 4.6, 1)
  const frente = p(c.tempoFrente ?? 3.6, 0.45)
  const rot = p(0.7, 0.5)
  const camera = entre(
    { azimute: 58, elevacao: 7, aproximacao: 1.05, lente: 45, alvo: [0, 0.4, 0], desvio: [0, 0.22] },
    { azimute: 34, elevacao: 5, aproximacao: 1.3, lente: 45, alvo: [0, 0.4, 0.05], desvio: [0, 0.2] },
    (f - tc * fps) / Math.max(1, quadros - 1 - tc * fps),
  )
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z * (1 + des * 0.03)})`, transformOrigin: origem, filter: `blur(${entra * 2 + des * 14}px) brightness(${1 - entra * 0.12 - des * 0.4}) saturate(${1 - des * 0.6})` }} />
      <div style={{ ...dado, position: 'absolute', left: 110, top: 110, background: fundo, color: texto, fontSize: 92 - des * 34, padding: '12px 32px', opacity: rot * (1 - des * 0.35), clipPath: `inset(0 ${(1 - rot) * 100}% 0 0)`, filter: `blur(${des * 2}px)` }}>{c.rotuloFundo}</div>
      <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 2000}px)` }}>
        <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz="escuro" sombra={0.8} exposicao={1.15} />
      </AbsoluteFill>
      <div style={{ ...dado, position: 'absolute', right: 110, bottom: 80, background: destaque, color: '#fff', fontSize: 110, padding: '14px 40px', clipPath: `inset(0 0 0 ${(1 - frente) * 100}%)` }}>{c.rotuloFrente}</div>
    </AbsoluteFill>
  )
}
