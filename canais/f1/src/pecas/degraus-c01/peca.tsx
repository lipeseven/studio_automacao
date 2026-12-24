import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Relógio nos pneus e degraus',
  descricao: 'Cronômetros à mão correm em volta dos pneus da foto; depois quatro degraus sobem do chão, um marcador tenta o primeiro e escorrega até o seu lugar. Para tempo perdido e queda na ordem de força.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto (3:2)' },
    zoomDe: num('Zoom inicial', 1.3), zoomAte: num('Zoom final', 1.05), focoX: num('Foco X', 0.2), focoY: num('Foco Y', 0.8), focoXAte: num('Foco X final', 0.5), focoYAte: num('Foco Y final', 0.75),
    pneu1: txt('Centro e raio do primeiro pneu (em 640x426)', '127 284 50'), pneu2: txt('Centro e raio do segundo pneu (em 640x426)', '492 287 47'),
    texto1: txt('Primeira causa', 'ACERTO'), tempo1: num('Primeira causa em (s)', 0.1), texto2: txt('Segunda causa', 'PNEUS'), tempo2: num('Segunda causa em (s)', 0.62),
    perda: txt('Resultado', '= tempo perdido'), tempoPerda: num('Resultado em (s)', 1.38),
    tempoDegraus: num('Degraus sobem em (s)', 2.56), legenda: txt('Legenda dos degraus', '2 últimas corridas'), marcador: txt('Marcador', 'FERRARI'), tempoEscorrega: num('Marcador escorrega em (s)', 4.12), tempoLugar: num('Marcador para em (s)', 5.12), lugar: num('Degrau final (1 a 4)', 4),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.05, focoY: 0.7 })
  const [fx, fy] = e.origem.split(' ').map((s) => parseFloat(s) / 100)
  const H = 1280, topo = (1080 - H) * fy
  const escuro = suave(t, c.tempoDegraus - 0.05, c.tempoDegraus + 0.45)
  const altura = (n: number) => 640 - (n - 1) * 140
  const x = (n: number) => 330 + (n - 1) * 420
  // desce um degrau de cada vez, com um pulinho em cada queda
  const passo = r(t, c.tempoEscorrega, c.tempoLugar) * (c.lugar - 1)
  const inteiro = Math.floor(passo), resto = passo - inteiro
  const anda = suave(resto, 0.05, 0.75)
  const pos = 1 + inteiro + anda
  const cai = resto * resto * (3 - 2 * resto)
  const base = altura(1 + inteiro) - 140 * (inteiro >= c.lugar - 1 ? 0 : cai)
  const pulo = inteiro >= c.lugar - 1 ? 0 : Math.sin(Math.PI * resto) * 70
  const chega = bate(t, c.tempoDegraus + 0.55, 0.6)
  const acende = suave(t, c.tempoLugar - 0.05, c.tempoLugar + 0.15)
  const pneus = [c.pneu1, c.pneu2].map((s: string) => String(s).trim().split(/\s+/).map(Number))
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <div style={{ position: 'absolute', left: 0, top: topo, width: 1920, height: H, transform: `scale(${e.z})`, transformOrigin: `${fx * 1920}px ${fy * 1080 - topo}px`, filter: `brightness(${1 - 0.68 * escuro}) blur(${escuro * 5}px)` }}>
        <Img src={staticFile(c.imagem)} style={{ width: 1920, height: H, objectFit: 'cover' }} />
        <svg width={1920} height={H} viewBox="0 0 640 426.7" style={{ position: 'absolute', left: 0, top: 0 }}>
          {pneus.map(([px, py, pr], i) => {
            const p = suave(t, c.tempo2 + i * 0.12, c.tempo2 + i * 0.12 + 0.5)
            return (
              <g key={i} transform={`translate(${px} ${py})`} opacity={1 - escuro}>
                <circle r={pr} fill="none" stroke="#000" strokeWidth={8} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} transform="rotate(-90)" opacity={r(p, 0, 0.05)} />
                <circle r={pr} fill="none" stroke={A} strokeWidth={4.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} transform="rotate(-90)" opacity={r(p, 0, 0.05)} />
                {Array.from({ length: 12 }, (_, k) => <line key={k} y1={-pr + 4} y2={-pr + 10} stroke={A} strokeWidth={3} transform={`rotate(${k * 30})`} opacity={r(p, k / 12, k / 12 + 0.05)} />)}
                <line y2={-pr + 9} stroke={V} strokeWidth={4.5} strokeLinecap="round" transform={`rotate(${t * 330})`} opacity={p} />
              </g>
            )
          })}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 80, display: 'flex', justifyContent: 'center', gap: 50, fontSize: 116, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', opacity: 1 - escuro, transform: `translateY(${-escuro * 90}px)` }}>
        <span style={{ transform: `scale(${bate(t, c.tempo1, 0.45)})`, ...borda(8) }}>{c.texto1}</span>
        <span style={{ transform: `scale(${bate(t, c.tempo2, 0.45)})`, ...borda(8) }}>+ {c.texto2}</span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 215, textAlign: 'center', fontSize: 96, fontWeight: 700, color: V, whiteSpace: 'nowrap', opacity: 1 - escuro, transform: `translateY(${-escuro * 90}px) scale(${bate(t, c.tempoPerda, 0.5)})`, ...borda(7) }}>{c.perda}</div>

      {[1, 2, 3, 4].map((n) => (
        <div key={n} style={{ position: 'absolute', left: x(n) - 195, top: 1080 - altura(n), width: 390, height: altura(n) + 60, transform: `translateY(${(1 - bate(t, c.tempoDegraus + n * 0.08, 0.6)) * 760}px)`, background: '#3a4050', borderTop: '12px solid #8a90a0', boxSizing: 'border-box', boxShadow: '0 0 40px rgba(0,0,0,.5)' }}>
          <div style={{ position: 'absolute', inset: 0, background: V, opacity: n === c.lugar ? acende : 0 }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 20, textAlign: 'center', fontSize: 128, lineHeight: 1.1, fontWeight: 700, ...borda(8) }}>{n}º</div>
        </div>
      ))}
      <div style={{ position: 'absolute', left: x(pos), top: 1080 - base - pulo, transform: `translate(-50%,-100%) translateY(${(1 - chega) * -900}px) rotate(${Math.sin(t * 5) * 1.5 + pulo * 0.1}deg)`, transformOrigin: '50% 100%', background: '#B3171B', border: '8px solid #fff', borderRadius: 18, padding: '18px 26px', fontSize: 74, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 14px 30px rgba(0,0,0,.6)', ...borda(4) }}>{c.marcador}</div>
      <div style={{ position: 'absolute', right: 90, top: 80, fontSize: 88, fontWeight: 700, color: A, whiteSpace: 'nowrap', transform: `rotate(2deg) scale(${bate(t, c.tempoDegraus + 0.7, 0.5)})`, ...borda(6) }}>{c.legenda}</div>
    </AbsoluteFill>
  )
}
