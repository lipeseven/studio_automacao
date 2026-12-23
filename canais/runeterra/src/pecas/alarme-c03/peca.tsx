import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Festa que vira alarme',
  descricao: 'Arte em tela cheia com bandeirinhas de festa penduradas; na negação a corda arrebenta e tudo cai, e um ponto da arte passa a emitir ondas de alarme. Para boas notícias que são mau sinal.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoCai: num('As bandeirinhas caem em (s)', 1.5),
    tempoAlarme: num('O alarme dispara em (s)', 3),
    luzX: num('Origem das ondas, X na arte (0 a 1)', 0.5),
    luzY: num('Origem das ondas, Y na arte (0 a 1)', 0.5),
    palavra: txt('Palavra'),
    tempoPalavra: num('Palavra entra em (s)', 3),
    palavraX: num('Palavra: X (0 a 1)', 0.3),
    palavraY: num('Palavra: Y (0 a 1)', 0.8),
  },
}

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 4.3) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const CORES = ['#F2A516', '#3F8FD2', '#6DB65B', '#F6E04B', '#E77FB3']

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.4 })
  const tc = campos.tempoCai ?? 1.5, ta = campos.tempoAlarme ?? 3
  const entra = p(0, 0.6, Easing.out(Easing.back(1.3)))
  const al = p(ta, 0.3)
  const pulso = al * (0.5 + 0.5 * Math.cos((T - ta) * 8))
  const treme = T > ta ? Math.sin((T - ta) * 60) * 14 * Math.exp(-(T - ta) * 4) : 0
  const w = p(campos.tempoPalavra ?? 3, 0.4, Easing.out(Easing.back(1.8)))
  const corda = (x: number, base: number) => base + 150 * (1 - Math.pow((x - 960) / 1000, 2)) + Math.sin(T * 2.2 + x / 260) * 9

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ position: 'absolute', inset: -20, transform: `translateX(${treme}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} />
          {al > 0 ? [0, 1, 2, 3].map((k) => {
            const t = (T - ta - k * 0.32) / 1.28
            if (t <= 0) return null
            const q = t % 1
            return <div key={k} style={{ position: 'absolute', left: `${(campos.luzX ?? 0.5) * 100}%`, top: `${(campos.luzY ?? 0.5) * 100}%`, width: 2600, height: 2600, marginLeft: -1300, marginTop: -1300, borderRadius: '50%', border: '46px solid #FFD35A', boxSizing: 'border-box', transform: `scale(${0.03 + q * 0.97})`, opacity: (1 - q) * 0.75 }} />
          }) : null}
        </div>
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 75% 35%, rgba(255,120,20,0) 20%, rgba(170,20,10,0.75) 100%)', opacity: al * 0.45 + pulso * 0.5 }} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {[-40, 90].map((base, f) => {
          const q = Math.max(0, T - tc - f * 0.1)
          const y0 = -(1 - entra) * 420
          return (
            <g key={f}>
              {[-1, 1].map((lado) => (
                <path key={lado} d={Array.from({ length: 21 }, (_, i) => { const x = lado < 0 ? i * 48 : 1920 - i * 48; const solto = (i / 20) * q * q * 1500; return `${i ? 'L' : 'M'} ${x + lado * solto * 0.35} ${corda(x, base) + y0 + solto - q * q * 700}` }).join(' ')} fill="none" stroke="#fff" strokeWidth={6} opacity={Math.max(0, 1 - q * 1.2)} />
              ))}
              {Array.from({ length: 13 }, (_, i) => {
                const x = 60 + i * 150, t = Math.max(0, q - rnd(i + f * 20) * 0.22)
                return <path key={i} d="M -46 0 L 46 0 L 0 96 Z" fill={CORES[(i + f * 2) % 5]} stroke="#111" strokeWidth={5} transform={`translate(${x + (rnd(i + 9) - 0.5) * 340 * t} ${corda(x, base) + y0 + 1500 * t * t}) rotate(${Math.sin(T * 3 + i) * 7 + (rnd(i + 3) - 0.5) * 520 * t})`} />
              })}
            </g>
          )
        })}
      </svg>
      {campos.palavra ? <div style={{ position: 'absolute', left: `${(campos.palavraX ?? 0.3) * 100}%`, top: `${(campos.palavraY ?? 0.8) * 100}%`, transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * w})`, opacity: Math.min(1, w), fontSize: 160, fontWeight: 700, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(9) }}>{campos.palavra}</div> : null}
    </AbsoluteFill>
  )
}
