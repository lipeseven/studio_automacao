import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string, padrao = '') => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Balanço de certeza (por cima das cenas)',
  descricao: 'Sobreposição sem fundo: três degraus de certeza no alto da tela; o da vez acende e a frase dele aparece embaixo, enquanto as imagens mudam por trás.',
  motor: 'remotion',
  campos: {
    grau1: T('Degrau 1', 'FATO'), grau2: T('Degrau 2', 'PROVÁVEL'), grau3: T('Degrau 3', 'APOSTA'),
    frase1: T('Frase do degrau 1'), frase2: T('Frase do degrau 2'), frase3: T('Frase do degrau 3'),
    tempoGrau1: N('Degrau 1 acende', 0.2), tempoGrau2: N('Degrau 2 acende', 5), tempoGrau3: N('Degrau 3 acende', 8),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
  const { fundo, destaque } = identidade.paleta
  const ts = [c.tempoGrau1 ?? 0.2, c.tempoGrau2 ?? 5, c.tempoGrau3 ?? 8]
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const chega = p(0, 0.6)
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,.72), rgba(10,11,13,0) 30%, rgba(10,11,13,0) 62%, rgba(10,11,13,.82))', opacity: chega }} />
      <div style={{ position: 'absolute', left: 80, right: 80, top: 70, display: 'flex', gap: 30, opacity: chega }}>
        {[0, 1, 2].map((i) => {
          const liga = p(ts[i] - 0.1, 0.5)
          const passou = i < 2 ? p(ts[i + 1] - 0.1, 0.5) : 0
          return (
            <div key={i} style={{ flex: 1 }}>
              <div style={{ height: 10, background: 'rgba(255,255,255,.32)' }}><div style={{ height: 10, width: `${liga * 100}%`, background: destaque }} /></div>
              <div style={{ ...dado, fontSize: 82, color: fundo, marginTop: 12, opacity: 0.45 + 0.55 * liga * (1 - passou * 0.7) }}>{c[`grau${i + 1}`]}</div>
            </div>
          )
        })}
      </div>
      {[0, 1, 2].map((i) => {
        const k = p(ts[i] + 0.35, 0.6)
        const sai = i < 2 ? p(ts[i + 1] - 0.3, 0.45) : 0
        const v = k * (1 - sai)
        return v > 0 ? <div key={i} style={{ ...dado, position: 'absolute', left: 80, bottom: 76, fontSize: 84, color: '#fff', textShadow: '0 4px 28px rgba(0,0,0,.6)', opacity: v, transform: `translateY(${(1 - k) * 40 - sai * 30}px)` }}>{c[`frase${i + 1}`]}</div> : null
      })}
    </AbsoluteFill>
  )
}
