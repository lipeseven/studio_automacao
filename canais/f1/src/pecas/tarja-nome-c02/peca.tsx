import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Tarja de nome (por cima da cena)',
  descricao: 'Sobreposição sem fundo: nome e cargo numa tarja no canto de baixo. Use em camada 1, por cima de uma foto ou de um vídeo.',
  motor: 'remotion',
  campos: {
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    cargo: { tipo: 'texto', rotulo: 'Cargo ou contexto', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Canto', padrao: 'esquerda', opcoes: ['esquerda', 'direita'] },
    tempoNome: N('Nome entra', 0.3),
    tempoCargo: N('Cargo entra', 0.6),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number) => interpolate(f, [t * fps, (t + 0.55) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { fundo, texto, destaque } = identidade.paleta
  const direita = c.lado === 'direita'
  const mascara = (k: number) => (direita ? `inset(0 0 0 ${(1 - k) * 100}%)` : `inset(0 ${(1 - k) * 100}% 0 0)`)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.22, whiteSpace: 'nowrap', width: 'max-content' }
  const borda: React.CSSProperties = direita ? { borderRight: `12px solid ${destaque}` } : { borderLeft: `12px solid ${destaque}` }
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', [direita ? 'right' : 'left']: 80, bottom: 80, display: 'flex', flexDirection: 'column', alignItems: direita ? 'flex-end' : 'flex-start' }}>
        <div style={{ ...dado, ...borda, background: fundo, color: texto, fontSize: 80, padding: '10px 32px', clipPath: mascara(p(c.tempoNome ?? 0.3)) }}>{c.nome}</div>
        {c.cargo ? <div style={{ ...dado, ...borda, background: texto, color: fundo, fontSize: 54, padding: '8px 32px', clipPath: mascara(p(c.tempoCargo ?? 0.6)) }}>{c.cargo}</div> : null}
      </div>
    </AbsoluteFill>
  )
}
