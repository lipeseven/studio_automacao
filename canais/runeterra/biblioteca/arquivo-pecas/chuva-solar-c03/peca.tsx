import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Chuva de fogo solar',
  descricao: 'Arte em tela cheia: fugitivos em silhueta correm pelo pé da tela e se juntam, um brilho acende no olhar da personagem, o céu escurece e bolas de fogo chovem sobre eles. Para castigos vindos do céu.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoDecide: num('O brilho no olhar acende em (s)', 0.6),
    olharX: num('Olhar na arte, X (0 a 1)', 0.5), olharY: num('Olhar na arte, Y (0 a 1)', 0.2),
    tempoJunta: num('Os fugitivos se juntam em (s)', 2.5),
    tempoChuva: num('O fogo começa a chover em (s)', 4),
  },
}

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 8.9) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const td = campos.tempoDecide ?? 0.6, tj = campos.tempoJunta ?? 2.5, tc = campos.tempoChuva ?? 4
  const olhar = p(td, 0.3) * (1 - 0.6 * p(td + 0.5, 1.2))
  const escurece = p(td + 0.3, tc - td, Easing.inOut(Easing.cubic))
  const fogo = p(tc, 0.7)
  const junta = p(tj, 0.7, Easing.inOut(Easing.cubic))
  // Cada bola cai na diagonal e estoura no chão; o tranco da tela vem dos estouros.
  const bolas = Array.from({ length: 30 }, (_, i) => ({ ini: tc + i * 0.085 + rnd(i) * 0.1, x: i < 3 ? 420 + i * 260 : 40 + rnd(i + 50) * 1500, y: 960 + rnd(i + 90) * 90, r: 26 + rnd(i + 20) * 26 }))
  const QUEDA = 0.42
  const treme = bolas.reduce((s, b) => { const q = T - b.ini - QUEDA; return q > 0 && q < 0.6 ? s + Math.sin(q * 55) * Math.exp(-q * 9) : s }, 0) * 5

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${treme}px, ${treme * 0.8}px) scale(1.03)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, filter: `brightness(${1 - escurece * 0.42 + fogo * 0.22}) saturate(${1 + fogo * 0.35})` }} />
          <div style={{ position: 'absolute', left: `${(campos.olharX ?? 0.5) * 100}%`, top: `${(campos.olharY ?? 0.2) * 100}%`, width: 420, height: 420, marginLeft: -210, marginTop: -210, opacity: olhar, transform: `scale(${0.4 + 0.6 * olhar})`, mixBlendMode: 'screen', background: 'radial-gradient(circle, rgba(255,250,215,1) 0%, rgba(255,190,60,0.6) 14%, rgba(255,140,30,0) 60%)' }} />
        </div>
        <AbsoluteFill style={{ opacity: fogo * (0.75 + 0.12 * Math.sin(T * 13)), mixBlendMode: 'screen', background: 'linear-gradient(0deg, rgba(255,110,10,0.75) 0%, rgba(255,120,20,0.15) 45%, rgba(255,190,80,0.4) 100%)' }} />
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M -40 1010 Q 500 965 1000 1008 Q 1500 975 1960 1015 L 1960 1200 L -40 1200 Z" fill="#0B0709" />
          {Array.from({ length: 8 }, (_, i) => {
            const solto = 1500 - i * 60 - T * (150 + rnd(i) * 70) - rnd(i + 5) * 260
            const grupo = 480 + i * 74
            const x = solto + (grupo - solto) * junta
            const cai = p(tc + QUEDA + 0.1 + rnd(i + 30) * 0.8, 0.35, Easing.in(Easing.quad))
            const corre = (1 - junta * 0.75) * (1 - cai)
            const perna = Math.sin(T * 15 + i * 1.9) * 30 * corre
            return (
              <g key={i} transform={`translate(${x} ${1012 - Math.abs(Math.sin(T * 15 + i)) * 12 * corre}) rotate(${-11 * corre - cai * 84}) scale(1.05)`} stroke="#0B0709" fill="#0B0709" strokeLinecap="round">
                <path d={`M 0 -62 L ${perna} 0 M 0 -62 L ${-perna} 0`} strokeWidth={17} />
                <path d={`M 0 -120 L ${-34 - perna * 0.4} -92 M 0 -120 L ${30 + perna * 0.4} -88`} strokeWidth={12} />
                <path d="M -20 -58 L -16 -132 L 18 -132 L 20 -58 Z" strokeWidth={7} strokeLinejoin="round" /><circle cy={-158} r={20} />
              </g>
            )
          })}
          {bolas.map((b, i) => {
            const t = (T - b.ini) / QUEDA
            if (t <= 0) return null
            if (t < 1) {
              const x = b.x + (1 - t) * 620, y = b.y - (1 - t) * 1200
              return <g key={i}><path d={`M ${x - b.r} ${y - b.r * 0.4} L ${x + 185} ${y - 360} L ${x + b.r} ${y + b.r * 0.4} Z`} fill="#FF7A14" opacity={0.75} /><circle cx={x} cy={y} r={b.r} fill="#FFB52E" /><circle cx={x} cy={y} r={b.r * 0.6} fill="#FFF6D0" /></g>
            }
            const q = (t - 1) * QUEDA, e = 1 - Math.exp(-q * 9), some = Math.max(0, 1 - q * 1.5)
            const h = 150 * Math.min(1, q * 4) * (0.8 + 0.2 * Math.sin(T * 14 + i))
            return (
              <g key={i} transform={`translate(${b.x} ${b.y})`}>
                <circle r={40 + e * 150} fill="#FFD66B" opacity={some * 0.8} />
                <path d={`M -46 20 Q -42 ${-h * 0.5} ${Math.sin(T * 9 + i) * 18} ${-h} Q 44 ${-h * 0.5} 46 20 Z`} fill="#F07A14" /><path d={`M -24 20 Q -20 ${-h * 0.3} ${Math.sin(T * 11 + i) * 10} ${-h * 0.6} Q 22 ${-h * 0.3} 24 20 Z`} fill="#FFD04A" />
              </g>
            )
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
