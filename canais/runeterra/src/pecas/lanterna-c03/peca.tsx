import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Lanterna que encontra',
  descricao: 'Arte em tela cheia no escuro, percorrida por uma luz de lanterna que sai de um ponto e acha outro; ali, símbolos antigos se desenham e brilham na pedra. Para lugares secretos e descobertas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.5), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    luzDeX: num('Lanterna começa em X (0 a 1)', 0.7), luzDeY: num('Lanterna começa em Y (0 a 1)', 0.3),
    luzAteX: num('Lanterna acha X (0 a 1)', 0.35), luzAteY: num('Lanterna acha Y (0 a 1)', 0.5),
    tempoAcha: num('A lanterna vai ao achado em (s)', 1.5),
    tempoSimbolos: num('Os símbolos acendem em (s)', 3),
  },
}

const SIMBOLOS = [
  { x: 0, y: -170, e: 1, d: 'M 28 -48 C -46 -40 -48 44 30 50 C -6 28 -8 -26 28 -48 Z' },
  { x: -10, y: 10, e: 1.1, d: 'M 0 -44 C 60 -42 58 46 0 44 C -58 44 -58 -44 2 -44 M -18 4 C -16 -22 20 -20 18 2 C 16 22 -16 20 -18 2' },
  { x: 70, y: 165, e: 0.9, d: 'M -50 34 L -14 -30 L 22 12 L 54 -42 M -14 -30 L 4 -66' },
  { x: -215, y: 40, e: 0.85, d: 'M 0 -70 L 3 66 M -34 -34 Q 0 0 36 -36 M -30 34 Q 2 8 34 32' },
  { x: -185, y: -150, e: 0.7, d: 'M -44 6 Q 0 -44 46 4 Q 0 44 -44 6 M -10 2 Q 2 -12 12 4 Q 0 16 -10 2' },
]

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.5, focoY: 0.5 })
  const vai = p(campos.tempoAcha ?? 1.5, 1.2, Easing.inOut(Easing.cubic))
  const ts = campos.tempoSimbolos ?? 3
  const acesos = p(ts, 1)
  const [x0, y0, x1, y1] = [campos.luzDeX ?? 0.7, campos.luzDeY ?? 0.3, campos.luzAteX ?? 0.35, campos.luzAteY ?? 0.5]
  // A mão que segura a luz nunca para; quando acha, sossega um pouco.
  const mao = 1 - 0.65 * vai
  const lx = (x0 + (x1 - x0) * vai) * 1920 + (Math.sin(T * 1.9) * 90 + Math.sin(T * 5.1) * 14) * mao
  const ly = (y0 + (y1 - y0) * vai) * 1080 + (Math.cos(T * 1.5) * 60 + Math.sin(T * 4.3) * 10) * mao
  const raio = 250 + 60 * vai + 260 * acesos + Math.sin(T * 13) * 5

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#05060f' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} />
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle ${raio * 1.7}px at ${lx}px ${ly}px, rgba(255,214,140,0.16) 0%, rgba(8,10,32,0.1) 45%, rgba(6,8,26,0.86) 100%)` }} />
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {SIMBOLOS.map((s, i) => {
            const d = p(ts + i * 0.17, 0.5, Easing.inOut(Easing.cubic))
            if (d <= 0) return null
            const pulsa = 0.75 + 0.25 * Math.sin(T * 5 + i * 1.7)
            return (
              <g key={i} transform={`translate(${x1 * 1920 + s.x} ${y1 * 1080 + s.y}) scale(${s.e}) rotate(${(i % 2 ? 1 : -1) * 5})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                {[{ w: 26, c: '#6FA8FF', o: 0.3 }, { w: 13, c: '#A9CCFF', o: 0.55 }, { w: 6, c: '#fff', o: 1 }].map((k) => <path key={k.w} d={s.d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - d} stroke={k.c} strokeWidth={k.w} opacity={k.o * pulsa} />)}
              </g>
            )
          })}
        </svg>
      </div>
      {Array.from({ length: 26 }, (_, i) => {
        const k = Math.sin(i * 91.7) * 0.5 + 0.5
        const y = (k * 1300 + T * (50 + k * 90)) % 1200 - 60
        return <div key={i} style={{ position: 'absolute', left: ((i * 173) % 1920) + Math.sin(T + i) * 40, top: y, width: 5 + k * 7, height: 5 + k * 7, borderRadius: '50%', background: '#fff', opacity: 0.25 + k * 0.3 }} />
      })}
    </AbsoluteFill>
  )
}
