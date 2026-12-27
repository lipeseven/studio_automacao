import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Setas de pressão sobre o carro',
  descricao: 'Setas descem sobre o carro real e mostram a força que o prende ao chão. No momento da perda, as de fora viram contorno tracejado e recuam.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do carro' },
    rotulo: { tipo: 'texto', rotulo: 'Nome da força', padrao: '' },
    perda: { tipo: 'texto', rotulo: 'Texto da perda', padrao: '' },
    centro: { tipo: 'numero', rotulo: 'Centro do carro na tela', padrao: 0.505 },
    base: { tipo: 'numero', rotulo: 'Altura em que as setas param', padrao: 0.42 },
    abertura: { tipo: 'numero', rotulo: 'Distância entre as setas', padrao: 175 },
    tempoSetas: { tipo: 'numero', rotulo: 'Setas entram', padrao: 1.5 },
    tempoPerda: { tipo: 'numero', rotulo: 'Parte das setas some', padrao: 3.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.7 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.15 },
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
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.15, focoY: 0.6 })
  const { fundo, texto, destaque } = identidade.paleta
  const perda = p(c.tempoPerda ?? 3.6, 1.1, Easing.inOut(Easing.cubic))
  const rot = p((c.tempoSetas ?? 1.5) + 0.3, 0.5)
  const per = p((c.tempoPerda ?? 3.6) + 0.3, 0.5)
  const cx = (c.centro ?? 0.505) * 1920
  const base = (c.base ?? 0.42) * 1080
  const dist = c.abertura ?? 175
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  const seta = (i: number) => {
    const fora = Math.abs(i) === 3
    const e = p((c.tempoSetas ?? 1.5) + Math.abs(i) * 0.09, 0.6)
    const pulso = Math.sin(f / 11 + i) * 9 * (fora ? 1 - perda : 1)
    const alt = 260 - (fora ? perda * 110 : 0)
    const ponta = base + pulso - (fora ? perda * 90 : 0) - (1 - e) * 220
    const x = cx + i * dist * 0.62
    const topo = ponta - alt
    const d = `M ${x - 22} ${topo} H ${x + 22} V ${ponta - 62} H ${x + 54} L ${x} ${ponta} L ${x - 54} ${ponta - 62} H ${x - 22} Z`
    return (
      <g key={i} opacity={e}>
        <path d={d} fill={fundo} fillOpacity={fora ? 1 - perda : 1} />
        {fora ? <path d={d} fill="none" stroke={fundo} strokeWidth={5} strokeDasharray="14 10" opacity={perda} /> : null}
      </g>
    )
  }
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 8px 20px rgba(0,0,0,.6))' }}>{[-3, -2, -1, 1, 2, 3].map(seta)}</svg>
      <div style={{ ...dado, position: 'absolute', left: 90, bottom: 80, background: fundo, color: texto, fontSize: 72, padding: '12px 30px', clipPath: `inset(0 ${(1 - rot) * 100}% 0 0)` }}>{c.rotulo}</div>
      <div style={{ ...dado, position: 'absolute', right: 90, bottom: 80, background: destaque, color: '#fff', fontSize: 72, padding: '12px 30px', clipPath: `inset(0 0 0 ${(1 - per) * 100}%)` }}>{c.perda}</div>
    </AbsoluteFill>
  )
}
