import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Passagem de pista',
  descricao: 'Sobreposição curta (camada 1) que cobre a tela inteira no instante da troca de cena e sai revelando a cena nova: faixas de zebra, pneu rolando, folha rasgada, cortina, blocos ou fumaça.',
  motor: 'remotion',
  campos: {
    tipo: { tipo: 'opcao', rotulo: 'Tipo de passagem', opcoes: ['faixas', 'pneu', 'papel', 'cortina', 'blocos', 'fumaca'], padrao: 'faixas' },
    tempoTroca: { tipo: 'numero', rotulo: 'Tela toda coberta em (s)', padrao: 0.24 },
    inverter: { tipo: 'booleano', rotulo: 'Inverter o sentido', padrao: false },
    cor: { tipo: 'cor', rotulo: 'Cor principal', padrao: '#FF3B30' },
  },
}

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const t = useCurrentFrame() / fps
  const fim = quadros / fps
  const T = Math.min(Math.max(0.08, campos.tempoTroca ?? 0.24), fim - 0.1)
  const cor = campos.cor ?? identidade.paleta.destaque
  const fundo = identidade.paleta.fundo
  const s = campos.inverter ? -1 : 1
  // de -1 (fora) a 0 (cobrindo) e a 1 (fora do outro lado)
  const passo = (atraso = 0) => (t < T ? -Math.pow(1 - r(t, atraso, T - 0.01), 2.2) : Math.pow(r(t, T + 0.02 + atraso, fim), 2))
  const tipo = campos.tipo ?? 'faixas'

  if (tipo === 'pneu') {
    const x = passo() * 2300 * s
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          <g transform={`translate(${960 + x} 540) rotate(${x * 0.045})`}>
            <circle r={1280} fill="#0c0d10" />
            {Array.from({ length: 40 }, (_, i) => <rect key={i} x={1215} y={-22} width={70} height={44} fill="#23252b" transform={`rotate(${i * 9})`} />)}
            <circle r={930} fill="none" stroke={cor} strokeWidth={26} strokeDasharray="1200 260" />
            <circle r={760} fill="#1b1d23" stroke="#3a3d46" strokeWidth={14} />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={120} y={-34} width={600} height={68} rx={20} fill="#2c2f38" transform={`rotate(${i * 36})`} />)}
            <circle r={130} fill="#5a5e69" />
          </g>
        </svg>
      </AbsoluteFill>
    )
  }
  if (tipo === 'papel') {
    const y = -passo() * 1500 * s
    const dentes = Array.from({ length: 33 }, (_, i) => [i * 60, 30 + acaso(i) * 55])
    const base = Array.from({ length: 33 }, (_, i) => [1920 - i * 60, 1410 - acaso(i + 50) * 55])
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <svg width={1920} height={1440} viewBox="0 0 1920 1440" style={{ position: 'absolute', top: -180, left: 0, transform: `translateY(${y}px)`, filter: 'drop-shadow(0 0 30px rgba(0,0,0,.6))' }}>
          <polygon points={[...dentes, ...base].map((p) => p.join(',')).join(' ')} fill="#E6E0D2" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} x2={1920} y1={170 + i * 95} y2={170 + i * 95} stroke="#b9b09c" strokeWidth={3} />)}
          <line x1={230} x2={230} y1={95} y2={1345} stroke={cor} strokeWidth={6} />
        </svg>
      </AbsoluteFill>
    )
  }
  if (tipo === 'cortina') {
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: 'absolute', left: i * 480 - 1, width: 482, top: -100, height: 1280, background: i % 2 ? fundo : '#20242e', borderBottom: `16px solid ${cor}`, borderTop: `16px solid ${cor}`, boxSizing: 'border-box', transform: `translateY(${passo(i * 0.015) * 1400 * (i % 2 ? 1 : -1) * s}px)` }} />
        ))}
      </AbsoluteFill>
    )
  }
  if (tipo === 'blocos') {
    return (
      <AbsoluteFill>
        {Array.from({ length: 144 }, (_, i) => {
          const c = i % 16, l = Math.floor(i / 16)
          const ordem = (l / 9) * 0.6 + acaso(i) * 0.4
          const p = t < T ? r(t, ordem * T * 0.55, ordem * T * 0.55 + T * 0.4) : 1 - r(t, T + 0.03 + ordem * (fim - T) * 0.6, T + 0.03 + ordem * (fim - T) * 0.6 + (fim - T) * 0.3)
          return <div key={i} style={{ position: 'absolute', left: c * 120 - 1, top: l * 120 - 1, width: 122, height: 122, background: fundo, opacity: p, transform: `scale(${0.6 + 0.4 * p})` }} />
        })}
      </AbsoluteFill>
    )
  }
  if (tipo === 'fumaca') {
    const v = 1 - Math.abs(passo())
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        {Array.from({ length: 16 }, (_, i) => {
          const d = 700 + acaso(i) * 500
          return <div key={i} style={{ position: 'absolute', width: d, height: d, left: (i % 6) * 360 - d / 2 + passo() * 700 * s, top: Math.floor(i / 6) * 440 - d / 2 + 100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(214,217,222,.95) 0%, rgba(190,194,201,.6) 45%, rgba(190,194,201,0) 70%)', opacity: r(v, 0.1, 0.6), transform: `scale(${0.6 + v * 0.6}) rotate(${t * 60}deg)` }} />
        })}
        <AbsoluteFill style={{ background: '#C6CAD0', opacity: r(v, 0.55, 0.93) }} />
      </AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ position: 'absolute', left: -420, width: 2760, top: i * 180 - 1, height: 182, background: i % 2 ? '#F4F4F4' : cor, transform: `translateX(${passo(i * 0.012) * 2900 * s}px) skewX(-18deg)` }} />
      ))}
    </AbsoluteFill>
  )
}
