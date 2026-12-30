import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Lista de vistoria ao lado do carro 3D',
  descricao: 'O carro em estúdio, com a câmera percorrendo a carroceria, e uma lista de conferência que ganha um visto por item no ritmo da fala.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    item1: { tipo: 'texto', rotulo: 'Item 1', padrao: '' },
    item2: { tipo: 'texto', rotulo: 'Item 2', padrao: '' },
    item3: { tipo: 'texto', rotulo: 'Item 3', padrao: '' },
    item4: { tipo: 'texto', rotulo: 'Item 4', padrao: '' },
    tempoItem1: { tipo: 'numero', rotulo: 'Item 1 entra', padrao: 0.5 },
    tempoItem2: { tipo: 'numero', rotulo: 'Item 2 entra', padrao: 1.5 },
    tempoItem3: { tipo: 'numero', rotulo: 'Item 3 entra', padrao: 2.5 },
    tempoItem4: { tipo: 'numero', rotulo: 'Item 4 entra', padrao: 3.5 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 20 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 62 },
    elevacaoDe: { tipo: 'numero', rotulo: 'Altura da câmera no começo', padrao: 16 },
    elevacaoAte: { tipo: 'numero', rotulo: 'Altura da câmera no fim', padrao: 7 },
    aproximacaoDe: { tipo: 'numero', rotulo: 'Aproximação no começo', padrao: 1.25 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação no fim', padrao: 1.02 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const letra = escuro ? '#F4F1EA' : texto
  const camera = entre(
    { azimute: c.azimuteDe ?? 20, elevacao: c.elevacaoDe ?? 16, aproximacao: c.aproximacaoDe ?? 1.25, alvo: [0, 0.4, 0.05], desvio: [0.17, 0.05] },
    { azimute: c.azimuteAte ?? 62, elevacao: c.elevacaoAte ?? 7, aproximacao: c.aproximacaoAte ?? 1.02, alvo: [0, 0.4, 0], desvio: [0.17, 0.1] },
    f / Math.max(1, quadros - 1),
  )
  const itens = [1, 2, 3, 4].map((n) => ({ t: c[`item${n}`], em: c[`tempoItem${n}`] ?? n })).filter((i) => i.t)
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 60% 42%, rgba(255,255,255,.16), rgba(0,0,0,.45))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      {itens.map((it, i) => {
        const k = p(it.em, 0.45)
        const visto = p(it.em + 0.3, 0.35)
        return (
          <div key={i} style={{ position: 'absolute', left: 90, top: 150 + i * 122, display: 'flex', alignItems: 'center', gap: 26, opacity: k, transform: `translateX(${(1 - k) * -60}px)`, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 74, lineHeight: 1.2, color: letra, whiteSpace: 'nowrap' }}>
            <svg width={70} height={70} viewBox="0 0 70 70">
              <rect x={4} y={4} width={62} height={62} fill="none" stroke={letra} strokeWidth={5} />
              <path d="M 16 36 L 30 51 L 56 18" fill="none" stroke={destaque} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - visto} opacity={visto > 0 ? 1 : 0} />
            </svg>
            <span>{it.t}</span>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
