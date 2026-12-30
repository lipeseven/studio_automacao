import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Agenda no rodapé (por cima das cenas)',
  descricao: 'Sobreposição sem fundo: um trilho de datas no rodapé avança de parada em parada, na palavra certa, enquanto as imagens de cada data mudam por trás.',
  motor: 'remotion',
  campos: {
    data1: T('Data 1'), nome1: T('Compromisso 1'), data2: T('Data 2'), nome2: T('Compromisso 2'),
    data3: T('Data 3'), nome3: T('Compromisso 3'), data4: T('Data 4'), nome4: T('Compromisso 4'),
    tempoParada1: N('Parada 1', 1), tempoParada2: N('Parada 2', 3), tempoParada3: N('Parada 3', 5), tempoParada4: N('Parada 4', 7),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.inOut(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const paradas = [1, 2, 3, 4].filter((n) => c[`data${n}`])
  const vao = (1920 - 180) / Math.max(1, paradas.length)
  const x = (i: number) => 90 + i * vao
  const chega = p(0.2, 0.8, Easing.out(Easing.cubic))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  // O fio vermelho anda até a parada da vez e espera nela.
  const fio = paradas.reduce((s, n, i) => s + (i ? vao : 0) * p((c[`tempoParada${n}`] ?? n) - 0.55, 0.75), 0) + 14
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 290, background: fundo, boxShadow: '0 -24px 70px rgba(0,0,0,.35)', transform: `translateY(${(1 - chega) * 330}px)` }}>
        <div style={{ position: 'absolute', left: 90, right: 90, top: 48, height: 6, background: apoio, opacity: 0.35 }} />
        <div style={{ position: 'absolute', left: 90, width: fio, top: 45, height: 12, background: destaque }} />
        {paradas.map((n, i) => {
          const k = p((c[`tempoParada${n}`] ?? n) - 0.1, 0.5, Easing.out(Easing.cubic))
          return (
            <div key={n}>
              <div style={{ position: 'absolute', left: x(i), top: 37, width: 28, height: 28, borderRadius: 14, background: k > 0 ? destaque : apoio, transform: `scale(${0.7 + k * 0.5})` }} />
              <div style={{ position: 'absolute', left: x(i), top: 82, opacity: k, transform: `translateY(${(1 - k) * 26}px)` }}>
                <div style={{ ...dado, fontSize: 80, color: texto }}>{c[`data${n}`]}</div>
                <div style={{ ...dado, fontSize: 48, color: apoio }}>{c[`nome${n}`]}</div>
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
