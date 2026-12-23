import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Visões que cercam',
  descricao: 'Arte em tela cheia que perde a cor e escurece enquanto visões translúcidas flutuam até ela; a segunda visão se apaga e uma horda de lanças sobe do pé da tela. Para tormentos, pesadelos e presságios.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    imagem2: { tipo: 'imagem', rotulo: 'Primeira visão' },
    tempo2: { tipo: 'numero', rotulo: 'Primeira visão em (s)', padrao: 1.5 },
    imagem3: { tipo: 'imagem', rotulo: 'Segunda visão' },
    tempo3: { tipo: 'numero', rotulo: 'Segunda visão em (s)', padrao: 4 },
    tempoApaga: { tipo: 'numero', rotulo: 'Segunda visão se apaga em (s)', padrao: 5 },
    tempoHorda: { tipo: 'numero', rotulo: 'Horda sobe em (s)', padrao: 6 },
    escuro: { tipo: 'numero', rotulo: 'Quanto a arte escurece (0 a 1)', padrao: 0.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.9 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: 0.2 },
    zoomDe2: { tipo: 'numero', rotulo: 'Visão 1: zoom inicial', padrao: 1.2 },
    zoomAte2: { tipo: 'numero', rotulo: 'Visão 1: zoom final', padrao: 1.4 },
    focoX2: { tipo: 'numero', rotulo: 'Visão 1: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Visão 1: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Visão 1: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Visão 1: foco Y no fim', padrao: -1 },
    zoomDe3: { tipo: 'numero', rotulo: 'Visão 2: zoom inicial', padrao: 1.5 },
    zoomAte3: { tipo: 'numero', rotulo: 'Visão 2: zoom final', padrao: 1.7 },
    focoX3: { tipo: 'numero', rotulo: 'Visão 2: foco X', padrao: 0.5 },
    focoY3: { tipo: 'numero', rotulo: 'Visão 2: foco Y', padrao: 0.3 },
    focoXAte3: { tipo: 'numero', rotulo: 'Visão 2: foco X no fim', padrao: -1 },
    focoYAte3: { tipo: 'numero', rotulo: 'Visão 2: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const t2 = campos.tempo2 ?? 1.5, t3 = campos.tempo3 ?? 4, th = campos.tempoHorda ?? 6
  const sub = (n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + n]])) as CamposEnquadre
  const e1 = enquadre(campos, frame, quadros, { zoomAte: 1.15, focoY: 0.9 })
  const e2 = enquadre(sub('2'), frame, quadros, { zoomAte: 1.4, focoY: 0.4 }, Math.round(t2 * fps))
  const e3 = enquadre(sub('3'), frame, quadros, { zoomAte: 1.7, focoY: 0.3 }, Math.round(t3 * fps))
  const noite = P(0, 1.3)
  const esc = campos.escuro ?? 0.6
  const apaga = P(campos.tempoApaga ?? 5, 0.9)
  const visao = (src: string, e: { z: number; origem: string }, t: number, caixa: { left: number; top: number; width: number; height: number }, dx: number, filtro: string, op: number, dy: number) => {
    if (!src || T < t) return null
    const p = P(t, 0.8, Easing.out(Easing.cubic))
    const mascara = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 55%, transparent 100%)'
    return (
      <div style={{ position: 'absolute', ...caixa, opacity: p * op, transform: `translate(${(1 - p) * dx + Math.sin(T * 1.4 + t) * 16}px, ${dy + Math.cos(T * 1.1 + t) * 14}px)`, WebkitMaskImage: mascara, maskImage: mascara, overflow: 'hidden' }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem, filter: filtro }} />
      </div>
    )
  }
  return (
    <AbsoluteFill style={{ background: '#05060d', overflow: 'hidden' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e1.origem, transform: `scale(${e1.z})`, transformOrigin: e1.origem, filter: `grayscale(${noite * 0.85}) brightness(${1 - noite * esc})` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 45% 35%, transparent 25%, rgba(8,10,34,.85) 100%)', opacity: noite }} />
      {visao(campos.imagem2, e2, t2, { left: 20, top: 330, width: 800, height: 640 }, -500, 'brightness(1.7) saturate(.5) hue-rotate(10deg)', 0.9 - 0.35 * P(t3, 0.8), -40 * Math.max(0, T - t2) * 0.5)}
      {visao(campos.imagem3, e3, t3, { left: 1090, top: 60, width: 780, height: 780 }, 500, `grayscale(${apaga}) brightness(${1.05 - apaga * 0.72})`, 1 - apaga * 0.25, apaga * 90)}
      {/* neve da subida */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 70 }, (_, i) => {
          const v = 120 + rnd(i) * 260
          const y = (rnd(i + 200) * 1160 + T * v) % 1160 - 40
          const x = (((rnd(i + 400) * 2100 - T * v * 0.7) % 2100) + 2100) % 2100 - 90
          return <circle key={i} cx={x} cy={y} r={1.5 + rnd(i + 600) * 4} fill="#fff" opacity={noite * (0.25 + rnd(i + 800) * 0.5)} />
        })}
        {T >= th - 0.1 ? [0, 1].map((fila) => (
          <g key={fila}>
            {Array.from({ length: 20 }, (_, i) => {
              const n = i + fila * 40
              const p = P(th - 0.1 + rnd(n + 9) * 0.25, 0.5, Easing.out(Easing.back(1.3)))
              const x = i * 104 - 30 + fila * 48 + rnd(n) * 26
              const y = 1090 - fila * -40 - (170 + rnd(n + 50) * 70 - fila * 20) + (1 - p) * 420 + Math.sin(T * 8 + n) * 6
              return (
                <g key={i} transform={`translate(${x} ${y})`} fill={fila ? '#07070b' : '#15131c'}>
                  <path d="M 44 260 L 46 -150 L 36 -156 L 48 -214 L 62 -154 L 52 -150 L 54 260 Z" />
                  <path d="M -44 260 L -40 70 Q -30 46 -14 42 L -18 -2 L -30 -34 L -8 -18 L 0 -40 L 8 -18 L 30 -34 L 18 -2 L 14 42 Q 34 46 42 72 L 46 260 Z" />
                  <path d="M -11 10 L -3 14 M 11 10 L 3 14" stroke="#D62828" strokeWidth={4} strokeLinecap="round" />
                </g>
              )
            })}
          </g>
        )) : null}
      </svg>
    </AbsoluteFill>
  )
}
