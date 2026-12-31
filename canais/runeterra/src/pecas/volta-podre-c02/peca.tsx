import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Morre e volta podre',
  descricao: 'Arte em tela cheia que tomba e perde a cor na morte, volta com um tranco na direção da câmera e, por fim, é tomada por uma podridão que escorre das bordas. Para quem morre e retorna como algo pior.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1.05), zoomAte: num('Zoom final', 1.25), focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' }, tempoNome: num('Nome entra em (s)', 0.4),
    tempoMorre: num('Tomba e perde a cor em (s)', 1.2), tempoVolta: num('Volta em (s)', 2.9), tempoPodre: num('A podridão escorre em (s)', 5.4),
    palavra: { tipo: 'texto', rotulo: 'Palavra final', padrao: '' }, tempoPalavra: num('Palavra final em (s)', 5.7),
    corPodre: { tipo: 'cor', rotulo: 'Cor da podridão', padrao: '#6FA32B' },
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const rnd = (i: number) => { const x = Math.sin(i * 73.9 + 12.3) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.25, focoY: 0.4 })
  const tv = campos.tempoVolta ?? 2.9, tp = campos.tempoPodre ?? 5.4
  const cor = campos.corPodre ?? '#6FA32B'
  const volta = P(tv, 0.35, Easing.out(Easing.back(2)))
  const morto = P(campos.tempoMorre ?? 1.2, 0.8, Easing.in(Easing.quad)) * (1 - Math.min(1, P(tv, 0.35)))
  const k = Math.max(0, T - tv)
  const tranco = k > 0 ? Math.exp(-k * 5) : 0
  const clarao = k > 0 ? Math.exp(-k * 4) * Math.min(1, k * 20) : 0
  const nome = P(campos.tempoNome ?? 0.4, 0.4), saiNome = P(tp - 0.7, 0.8, suave)
  const pal = P(campos.tempoPalavra ?? 5.7, 0.5)
  const podre = P(tp, 1.7)

  // Borda de cima que escorre em gotas de comprimentos diferentes.
  const N = 20, passo = 1920 / N
  const escorre = (esc: number, extra: number) => {
    let d = `M -20 -20 L -20 ${40 * podre}`
    for (let i = 0; i < N; i++) {
      const q = P(tp + rnd(i) * 0.5, 1.5) * esc
      const borda = Math.abs(i / (N - 1) - 0.5) * 2
      const c = (90 + rnd(i + 30) * 200 + borda * borda * 330) * q + extra * podre
      const x = i * passo, m = 34 * q + extra * podre * 0.4
      d += ` L ${x} ${m} C ${x + passo * 0.2} ${m} ${x + passo * 0.16} ${c * 0.7} ${x + passo * 0.2} ${c} C ${x + passo * 0.24} ${c + 42 * q} ${x + passo * 0.76} ${c + 42 * q} ${x + passo * 0.8} ${c} C ${x + passo * 0.84} ${c * 0.7} ${x + passo * 0.8} ${m} ${x + passo} ${m}`
    }
    return `${d} L 1940 ${40 * podre} L 1940 -20 Z`
  }

  return (
    <AbsoluteFill style={{ background: '#050805', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -70, transform: `translate(${Math.sin(T * 70) * 16 * tranco}px, ${morto * 26 + Math.cos(T * 61) * 12 * tranco}px) rotate(${morto * -2.4}deg) scale(${1 + volta * 0.09})`, filter: `grayscale(${morto}) brightness(${1 - morto * 0.62 + volta * 0.18})` }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: clarao * 0.75, background: `radial-gradient(circle at 42% 45%, #eaffb8 0%, ${cor} 35%, transparent 80%)` }} />
      {podre > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <path d={escorre(1, 12)} fill={cor} />
          <path d={escorre(0.94, 0)} fill="#10180a" />
          {Array.from({ length: 34 }, (_, i) => {
            const e = P(tp + rnd(i + 5) * 0.8, 0.9, Easing.out(Easing.back(1.5)))
            const lado = i % 2 ? 1 : 0
            const x = lado * 1920 + (lado ? -1 : 1) * rnd(i + 11) * 190
            const y = 300 + rnd(i + 21) * 800
            const r = (22 + rnd(i + 41) * 62) * e * (1 + Math.sin(T * 3 + i) * 0.04)
            return <g key={i}><circle cx={x} cy={y} r={r + 7 * e} fill={cor} /><circle cx={x} cy={y} r={r} fill="#10180a" /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.16} fill={cor} opacity={0.8} /></g>
          })}
        </svg>
      ) : null}
      {campos.nome ? <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', opacity: nome * (1 - saiNome), transform: `translateY(${(1 - nome) * 80}px)`, fontSize: 140, lineHeight: 1.25, fontWeight: 700, color: '#fff', textShadow: contorno(8) }}>{campos.nome}</div> : null}
      {campos.palavra ? <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', opacity: pal, transform: `translateY(${(1 - pal) * -90}px)`, fontSize: 124, lineHeight: 1.25, fontWeight: 700, color: '#fff', textShadow: contorno(8) }}>{campos.palavra}</div> : null}
    </AbsoluteFill>
  )
}
