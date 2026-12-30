import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Pergunta e veredito atrás do modelo',
  descricao: 'O modelo 3D fica firme no centro; atrás dele a pergunta gigante sobe para fora e a resposta sobe no lugar dela, na cor de destaque.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    pergunta: T('Pergunta'),
    resposta: T('Resposta'),
    tempoPergunta: N('Pergunta entra', 0),
    tempoResposta: N('Resposta entra', 1.3),
    azimuteDe: N('Ângulo no começo', 8), azimuteAte: N('Ângulo no fim', 0),
    elevacaoDe: N('Altura da câmera no começo', 6), elevacaoAte: N('Altura da câmera no fim', 5),
    aproximacaoDe: N('Aproximação no começo', 1.1), aproximacaoAte: N('Aproximação no fim', 1.2),
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const tr = c.tempoResposta ?? 1.3
  const per = p((c.tempoPergunta ?? 0) - 0.1, 0.4)
  const sai = p(tr - 0.25, 0.4, Easing.inOut(Easing.cubic))
  const res = p(tr - 0.1, 0.4)
  const camera = entre(
    { azimute: c.azimuteDe ?? 8, elevacao: c.elevacaoDe ?? 6, aproximacao: c.aproximacaoDe ?? 1.1, desvio: [0, 0.22] },
    { azimute: c.azimuteAte ?? 0, elevacao: c.elevacaoAte ?? 5, aproximacao: c.aproximacaoAte ?? 1.2, desvio: [0, 0.22] },
    f / Math.max(1, quadros - 1),
  )
  const palavra = (t: string, cor: string, k: number, y: number) => (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 10, textAlign: 'center', fontSize: Math.min(640, 3000 / Math.max(3, String(t ?? '').length)), lineHeight: 1.25, whiteSpace: 'nowrap', textTransform: 'uppercase', color: cor, opacity: k, transform: `translateY(${y}px)` }}>{t}</div>
  )
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.14), rgba(0,0,0,.45))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      {sai < 1 ? palavra(c.pergunta, escuro ? fundo : texto, per * (1 - sai), (1 - per) * 120 - sai * 420) : null}
      {res > 0 ? palavra(c.resposta, destaque, res, (1 - res) * 260) : null}
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
    </AbsoluteFill>
  )
}
