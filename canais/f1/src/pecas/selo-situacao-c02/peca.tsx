import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Selo de situação que não sai do canto',
  descricao: 'Sobreposição sem fundo: um selo no alto diz o quanto a informação é certa e de onde ela vem, fica parado enquanto as cenas mudam por baixo e troca de estado na palavra certa.',
  motor: 'remotion',
  campos: {
    estadoDe: T('Situação no começo'), fonteDe: T('Fonte no começo'),
    estadoAte: T('Situação no fim'), fonteAte: T('Fonte no fim'),
    tempoEntra: N('Selo entra', 0), tempoFonte: N('Fonte entra', 0.5), tempoTroca: N('Selo troca', 5), tempoFonteAte: N('Segunda fonte entra', 6),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d = 0.55, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const troca = p(c.tempoTroca ?? 5, 0.5, Easing.inOut(Easing.cubic))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap', width: 'max-content' }
  const bloco = (estado: string, fonte: string, e: number, ft: number, cor: string, op: number, y: number) => (
    <div style={{ position: 'absolute', left: 70, top: 70, opacity: op, transform: `translateY(${y}px)` }}>
      <div style={{ ...dado, background: cor, color: '#fff', fontSize: 88, padding: '8px 32px', clipPath: `inset(0 ${(1 - e) * 100}% 0 0)` }}>{estado}</div>
      <div style={{ ...dado, background: fundo, color: texto, fontSize: 52, padding: '8px 32px', clipPath: `inset(0 ${(1 - ft) * 100}% 0 0)` }}>{fonte}</div>
    </div>
  )
  return (
    <AbsoluteFill>
      {troca < 1 ? bloco(c.estadoDe, c.fonteDe, p(c.tempoEntra ?? 0), p(c.tempoFonte ?? 0.5), destaque, 1 - troca, -troca * 50) : null}
      {troca > 0 ? bloco(c.estadoAte, c.fonteAte, 1, p(c.tempoFonteAte ?? 6), texto, troca, (1 - troca) * 50) : null}
    </AbsoluteFill>
  )
}
