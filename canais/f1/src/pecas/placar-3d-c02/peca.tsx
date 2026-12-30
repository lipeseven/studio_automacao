import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Placar atrás do modelo',
  descricao: 'Número gigante e sólido conta até o valor atrás do modelo 3D, que cobre a base dos algarismos; ao lado, a unidade e, se houver, a diferença em destaque.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    numero: N('Número', 0),
    unidade: T('Unidade'),
    diferenca: T('Diferença em destaque'),
    tempoNumero: N('Número entra', 0.5),
    tempoDiferenca: N('Diferença entra', 3),
    azimuteDe: N('Ângulo no começo', 80), azimuteAte: N('Ângulo no fim', 55),
    elevacaoDe: N('Altura da câmera no começo', 6), elevacaoAte: N('Altura da câmera no fim', 8),
    aproximacaoDe: N('Aproximação no começo', 1), aproximacaoAte: N('Aproximação no fim', 1.1),
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const letra = escuro ? fundo : texto
  const t = c.tempoNumero ?? 0.5
  const sobe = p(t - 0.15, 0.6)
  const conta = p(t - 0.1, 1, Easing.out(Easing.cubic))
  const dif = p(c.tempoDiferenca ?? 3, 0.6)
  const camera = entre(
    { azimute: c.azimuteDe ?? 80, elevacao: c.elevacaoDe ?? 6, aproximacao: c.aproximacaoDe ?? 1, desvio: [0.02, 0.2] },
    { azimute: c.azimuteAte ?? 55, elevacao: c.elevacaoAte ?? 8, aproximacao: c.aproximacaoAte ?? 1.1, desvio: [0, 0.2] },
    f / Math.max(1, quadros - 1),
  )
  const casas = String(Math.round(c.numero ?? 0)).length
  const corpo = Math.min(660, 1980 / Math.max(1, casas))
  const x2 = 90 + casas * corpo * 0.56 + 50
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.16), rgba(0,0,0,.4))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <div style={{ position: 'absolute', left: 90, top: 20, fontSize: corpo, lineHeight: 1.1, color: letra, whiteSpace: 'nowrap', opacity: sobe, transform: `translateY(${(1 - sobe) * 170}px)` }}>{Math.round((c.numero ?? 0) * conta)}</div>
      <div style={{ position: 'absolute', left: x2, top: 130, width: 1840 - x2 }}>
        <div style={{ ...dado, fontSize: 88, color: letra, opacity: sobe }}>{c.unidade}</div>
        {c.diferenca ? <div style={{ ...dado, display: 'inline-block', marginTop: 24, background: destaque, color: '#fff', fontSize: 78, padding: '10px 28px', clipPath: `inset(0 ${(1 - dif) * 100}% 0 0)` }}>{c.diferenca}</div> : null}
      </div>
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
    </AbsoluteFill>
  )
}
