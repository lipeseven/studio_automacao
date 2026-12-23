import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Lanterna na neve',
  descricao: 'Tela escura com neve: uma lanterna procura, encontra o rosto e o gelo avança das bordas, esfriando a arte. Para resgates e achados no frio.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    alvoX: { tipo: 'numero', rotulo: 'Rosto: X na tela (0 a 1)', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Rosto: Y na tela (0 a 1)', padrao: 0.4 },
    tempoAcha: { tipo: 'numero', rotulo: 'Lanterna encontra em (s)', padrao: 2 },
    tempoGelo: { tipo: 'numero', rotulo: 'Gelo avança em (s)', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 4.3) * 43758.5453; return x - Math.floor(x) }

// Agulhas de gelo que nascem na borda e crescem para dentro, com dois galhos cada.
const AGULHAS = Array.from({ length: 64 }, (_, i) => {
  const lado = i % 4, u = rnd(i + 1)
  const [x, y, a] = lado === 0 ? [u * 1920, -10, 90] : lado === 1 ? [1930, u * 1080, 180] : lado === 2 ? [u * 1920, 1090, 270] : [-10, u * 1080, 0]
  return { x, y, a: a + (rnd(i + 90) - 0.5) * 56, c: 130 + rnd(i + 200) * 270, atraso: rnd(i + 300) * 0.35 }
})

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.4 })
  const ta = campos.tempoAcha ?? 2, tg = campos.tempoGelo ?? 3
  const acha = P(ta - 0.6, 0.7)
  const buscaX = 0.5 + 0.36 * Math.sin(T * 2.7 - 1.5), buscaY = 0.5 + 0.24 * Math.cos(T * 3.6)
  const x = (buscaX + ((campos.alvoX ?? 0.5) - buscaX) * acha) * 1920
  const y = (buscaY + ((campos.alvoY ?? 0.4) - buscaY) * acha) * 1080
  const raio = 190 + 90 * acha + 470 * P(ta + 0.15, 1.1) + Math.sin(T * 9) * 7
  const gelo = P(tg, 1.1, Easing.out(Easing.cubic))

  return (
    <AbsoluteFill style={{ background: '#05070f', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, filter: `saturate(${1 - gelo * 0.45})` }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#5f8fd0', mixBlendMode: 'color', opacity: gelo * 0.8 }} />
      <div style={{ position: 'absolute', left: x - 2400, top: y - 2400, width: 4800, height: 4800, background: `radial-gradient(circle, rgba(255,214,140,0.16) 0px, rgba(255,190,90,0.05) ${raio}px, rgba(5,7,18,${0.95 - gelo * 0.35}) ${raio + 230}px)` }} />
      <AbsoluteFill style={{ opacity: gelo, background: 'radial-gradient(ellipse 62% 62%, rgba(225,242,255,0) 62%, rgba(225,242,255,0.75) 118%)' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {AGULHAS.map((g, i) => {
          const q = P(tg + g.atraso, 0.55, Easing.out(Easing.cubic))
          if (q <= 0) return null
          const c = g.c * q
          return (
            <g key={i} transform={`translate(${g.x} ${g.y}) rotate(${g.a})`} stroke="#EAF6FF" strokeLinecap="round" fill="none" opacity={0.85}>
              <path d={`M 0 0 Q ${c * 0.5} ${(rnd(i) - 0.5) * 22} ${c} 0`} strokeWidth={6} />
              <path d={`M ${c * 0.35} 0 l ${c * 0.24} ${-c * 0.2} M ${c * 0.55} 0 l ${c * 0.22} ${c * 0.18}`} strokeWidth={4} />
            </g>
          )
        })}
        {Array.from({ length: 90 }, (_, i) => {
          const perto = rnd(i + 500)
          const fy = (rnd(i + 600) * 1140 + T * (90 + perto * 260)) % 1140 - 30
          const fx = rnd(i + 700) * 2000 - 40 + Math.sin(T * 1.3 + i) * 34
          return <circle key={i} cx={fx} cy={fy} r={2 + perto * 6} fill="#fff" opacity={0.35 + perto * 0.5} />
        })}
      </svg>
    </AbsoluteFill>
  )
}
