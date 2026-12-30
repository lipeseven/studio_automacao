import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Sombra que divide o carro 3D',
  descricao: 'Carro 3D em estúdio claro; uma borda reta de sombra avança pela tela e o divide em antes e depois, ou o cobre inteiro.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    rotulo1: { tipo: 'texto', rotulo: 'Texto do lado claro', padrao: '' },
    rotulo2: { tipo: 'texto', rotulo: 'Texto do lado escuro', padrao: '' },
    corteAte: { tipo: 'numero', rotulo: 'Sombra para em (% da tela)', padrao: 50 },
    tempoRotulo1: { tipo: 'numero', rotulo: 'Texto claro entra', padrao: 0.4 },
    tempoCorte: { tipo: 'numero', rotulo: 'Sombra começa a andar', padrao: 1 },
    tempoCorteFim: { tipo: 'numero', rotulo: 'Sombra para', padrao: 1.9 },
    tempoRotulo2: { tipo: 'numero', rotulo: 'Texto escuro entra', padrao: 1.9 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 84 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 90 },
    elevacao: { tipo: 'numero', rotulo: 'Altura da câmera', padrao: 6 },
    aproximacaoDe: { tipo: 'numero', rotulo: 'Aproximação no começo', padrao: 1 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação no fim', padrao: 1.06 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const t0 = c.tempoCorte ?? 1
  const anda = p(t0, Math.max(0.2, (c.tempoCorteFim ?? 1.9) - t0), Easing.inOut(Easing.cubic))
  const alvo = ((c.corteAte ?? 50) / 100) * 1920
  const x = 1930 + (alvo - 10 - 1930) * anda
  const r1 = p(c.tempoRotulo1 ?? 0.4, 0.45)
  const r2 = p(c.tempoRotulo2 ?? 1.9, 0.45)
  const camera = entre(
    { azimute: c.azimuteDe ?? 84, elevacao: c.elevacao ?? 6, aproximacao: c.aproximacaoDe ?? 1, desvio: [0, 0.06] },
    { azimute: c.azimuteAte ?? 90, elevacao: c.elevacao ?? 6, aproximacao: c.aproximacaoAte ?? 1.06, desvio: [0, 0.06] },
    f / Math.max(1, quadros - 1),
  )
  const letra: React.CSSProperties = { position: 'absolute', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 92, lineHeight: 1.2, whiteSpace: 'nowrap' }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz="claro" />
      <div style={{ ...letra, left: 90, top: 90, color: texto, opacity: r1, transform: `translateY(${(1 - r1) * 30}px)` }}>{c.rotulo1}</div>
      <div style={{ position: 'absolute', left: x, top: 0, width: 1940, height: 1080, background: 'rgba(12,13,15,.8)' }} />
      <div style={{ position: 'absolute', left: x - 3, top: 0, width: 6, height: 1080, background: destaque, opacity: anda > 0 ? 1 : 0 }} />
      <div style={{ ...letra, left: Math.max(90, alvo + 70), top: (c.corteAte ?? 50) < 20 ? 850 : 90, color: '#F4F1EA', opacity: r2, transform: `translateY(${(1 - r2) * 30}px)` }}>{c.rotulo2}</div>
    </AbsoluteFill>
  )
}
