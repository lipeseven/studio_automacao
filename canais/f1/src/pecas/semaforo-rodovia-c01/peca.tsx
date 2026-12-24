import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Semáforo e rodovia',
  descricao: 'O semáforo abre e a foto do carro dá um tranco para a frente; na rodovia, vultos passam voando por ele e a imagem recua. Comparação bem-humorada de quem sai bem e apanha depois.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do carro' },
    zoomDe: num('Zoom inicial', 1.12), zoomAte: num('Zoom final', 1.12), focoX: num('Foco X', 1), focoY: num('Foco Y', 0.8), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposEnquadre: txt('Câmera: instantes', '0.84 2.32'), pontosEnquadre: txt('Câmera: pontos', '1.4,0.95,0.85; 1.05,0.5,0.8'),
    tempoVerde: num('Semáforo abre em (s)', 0.84), texto1: txt('Texto do semáforo', 'no semáforo: VOA'),
    tempoRodovia: num('Vultos passam em (s)', 2.32), texto2: txt('Texto da rodovia', 'na rodovia: APANHA'),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.1, focoY: 0.8 })
  const verde = r(t, c.tempoVerde - 0.05, c.tempoVerde + 0.03)
  const voa = suave(t, c.tempoVerde, c.tempoVerde + 0.25) * (1 - suave(t, c.tempoRodovia - 0.1, c.tempoRodovia + 0.2))
  const motor = Math.sin(t * 80) * (3 - 1.5 * verde)
  const troca = suave(t, c.tempoRodovia - 0.12, c.tempoRodovia + 0.12)
  const vultos = [{ a: 0, y: 610, cor: V, h: 200 }, { a: 0.42, y: 760, cor: '#2F6BFF', h: 240 }, { a: 0.78, y: 560, cor: '#E9EDF5', h: 180 }, { a: 1.12, y: 720, cor: '#19C9B8', h: 230 }]
  const abalo = vultos.reduce((s, v) => { const k = t - c.tempoRodovia - v.a - 0.12; return s + (k > 0 ? Math.sin(k * 55) * 13 * Math.exp(-k * 8) : 0) }, 0)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translate(${motor + abalo + 26 * voa}px, ${motor * 0.6}px) rotate(${1.3 * voa}deg) scale(1.06)` }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {Array.from({ length: 22 }, (_, i) => { const x = ((acaso(i) * 2600 + t * 3400) % 2600) - 500; return <line key={i} x1={x} x2={x + 380} y1={140 + acaso(i + 40) * 880} y2={140 + acaso(i + 40) * 880} stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.65 * voa} /> })}
        <defs>{vultos.map((v, i) => <linearGradient key={i} id={`vulto${i}`} x1="0" x2="1"><stop offset="0" stopColor={v.cor} /><stop offset="0.35" stopColor={v.cor} stopOpacity={0.8} /><stop offset="1" stopColor={v.cor} stopOpacity={0} /></linearGradient>)}</defs>
        {vultos.map((v, i) => {
          const x = r(t, c.tempoRodovia + v.a - 0.05, c.tempoRodovia + v.a + 0.42, 2050, -2300)
          return (
            <g key={i} transform={`translate(${x} ${v.y}) scale(${v.h / 200})`}>
              <path d="M0 150 Q-6 100 90 86 L210 24 Q330 -8 470 26 L560 84 L1700 96 L1700 168 L20 170 Z" fill={`url(#vulto${i})`} />
              <circle cx={130} cy={166} r={42} fill="#0b0c0f" /><circle cx={490} cy={166} r={42} fill="#0b0c0f" />
              <path d="M150 88 L222 40 Q320 14 440 40 L480 86 Z" fill="#14161C" opacity={0.7} />
            </g>
          )
        })}
      </svg>
      <div style={{ position: 'absolute', left: 90, top: -30, width: 210, height: 580, transform: `translateY(${-troca * 640}px) rotate(${Math.sin(t * 3) * 1.2}deg)`, transformOrigin: '50% 0' }}>
        <div style={{ position: 'absolute', left: 95, top: 0, width: 20, height: 70, background: '#0c0d10' }} />
        <div style={{ position: 'absolute', top: 60, width: 210, height: 510, borderRadius: 40, background: '#15181f', border: '8px solid #3a3f4b', boxSizing: 'border-box' }} />
        {[[V, 1 - verde], ['#F2C14E', 0], ['#35D46A', verde]].map(([cor, o], i) => <div key={i} style={{ position: 'absolute', left: 40, top: 95 + i * 150, width: 130, height: 130, borderRadius: '50%', background: '#262a33' }}><div style={{ width: 130, height: 130, borderRadius: '50%', background: String(cor), opacity: Number(o), boxShadow: `0 0 60px 14px ${cor}` }} /></div>)}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 116, fontWeight: 700, whiteSpace: 'nowrap', ...borda(8), opacity: 1 - troca, transform: `translateX(${100 - troca * 300}px) scale(${bate(t, c.tempoVerde, 0.45)})` }}>{c.texto1}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 130, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(9), transform: `translateX(${(1 - bate(t, c.tempoRodovia + 0.1, 0.6)) * 1800 + abalo}px)` }}>{c.texto2}</div>
    </AbsoluteFill>
  )
}
