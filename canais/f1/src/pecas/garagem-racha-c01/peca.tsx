import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Garagem que esquenta e racha',
  descricao: 'O termômetro sobe e a garagem fica quente; duas metades de uma foto se chocam e se empurram até uma faixa de ordem cair entre elas e segurar os dois lados. Para briga interna contida.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da garagem' },
    zoomDe: num('Zoom inicial', 1.05), zoomAte: num('Zoom final', 1.25), focoX: num('Foco X', 0.3), focoY: num('Foco Y', 0.55), focoXAte: num('Foco X final', 0.6), focoYAte: num('Foco Y final', 0.55),
    tempoQuente: num('Temperatura sobe em (s)', 0.96),
    imagem2: { tipo: 'imagem', rotulo: 'Foto dos dois rivais' },
    zoomDe2: num('Rivais: zoom inicial', 1), zoomAte2: num('Rivais: zoom final', 1.08), focoX2: num('Rivais: foco X', 0.45), focoY2: num('Rivais: foco Y', 0.5), focoXAte2: num('Rivais: foco X final', -1), focoYAte2: num('Rivais: foco Y final', -1),
    lado1: txt('Nome da esquerda', 'HAMILTON'), tempoLado1: num('Metade esquerda em (s)', 2.08), lado2: txt('Nome da direita', 'LECLERC'), tempoLado2: num('Metade direita em (s)', 2.82),
    temposChoque: txt('Instantes dos choques', '3.42 3.95 4.46'), ordem: txt('Faixa que segura', 'ORDENS DE EQUIPE'), tempoOrdem: num('Faixa em (s)', 5.4),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))
const RAIO = [[42, 0], [36, 30], [43, 34], [38, 63], [45, 67], [40, 100]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoLado1 * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.25, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.08, focoY: 0.5 }, q2)
  const quente = suave(t, c.tempoQuente, c.tempoQuente + 0.8)
  const choques = String(c.temposChoque).trim().split(/\s+/).map(Number)
  const segura = suave(t, c.tempoOrdem, c.tempoOrdem + 0.35)
  // antes de cada choque os lados recuam; no choque um ganha espaço do outro
  const recuo = choques.reduce((s, q) => s + 75 * suave(t, q - 0.3, q - 0.08) * (1 - r(t, q - 0.08, q)), 0) * (1 - segura) + 42 * segura
  const empurra = choques.reduce((s, q, i) => { const k = t - q; return s + (k > 0 ? (i % 2 ? -1 : 1) * 85 * Math.exp(-k * 4) * Math.sin(Math.min(k * 9, Math.PI / 2)) : 0) }, 0) * (1 - segura)
  const p1 = freia(t, c.tempoLado1, 0.6), p2 = freia(t, c.tempoLado2, 0.6)
  const linha = RAIO.map(([x, y]) => `${x}% ${y}%`)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const metade = (poli: string, dx: number) => <AbsoluteFill style={{ transform: `translateX(${dx}px)`, filter: 'drop-shadow(0 0 14px rgba(0,0,0,.8))' }}><AbsoluteFill style={{ clipPath: `polygon(${poli})` }}><div style={{ position: 'absolute', left: -110, right: -110, top: -62, bottom: -62 }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></div></AbsoluteFill></AbsoluteFill>
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#190d0d' }}>
      <Img src={staticFile(c.imagem)} style={est(e1)} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 100%, rgba(255,90,20,.85), rgba(190,20,10,.35) 60%, rgba(120,10,10,.2))`, opacity: 0.2 + quente * (0.72 + 0.08 * Math.sin(t * 12)) }} />
      <div style={{ position: 'absolute', right: 150, top: 160, width: 150, height: 760, opacity: 1 - 0.0 * quente, transform: `translateX(${Math.sin(t * 50) * 5 * quente}px) rotate(${Math.sin(t * 2) * 1.5}deg)` }}>
        <svg width={150} height={760} viewBox="0 0 150 760">
          <path d="M45 60 A30 30 0 0 1 105 60 V600 A70 70 0 1 1 45 600 Z" fill="rgba(20,22,28,.8)" stroke="#fff" strokeWidth={10} />
          <circle cx={75} cy={660} r={48} fill={V} /><rect x={60} y={620 - 130 - 420 * bate(t, c.tempoQuente, 0.9)} width={30} height={150 + 420 * bate(t, c.tempoQuente, 0.9)} rx={14} fill={V} />
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1={112} x2={140} y1={110 + i * 60} y2={110 + i * 60} stroke="#fff" strokeWidth={7} strokeLinecap="round" />)}
        </svg>
      </div>
      {metade(`-20% 0%,${linha.join(',')},-20% 100%`, (p1 - 1) * 1100 - recuo + empurra)}
      {metade(`${linha.join(',')},120% 100%,120% 0%`, (1 - p2) * 1500 + recuo + empurra)}
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {choques.flatMap((q, j) => Array.from({ length: 16 }, (_, i) => {
          const k = t - q, a = acaso(i + j * 30) * Math.PI * 2, v = 500 + acaso(i + 60 + j) * 900
          return <line key={`${j}-${i}`} x1={800 + Math.cos(a) * v * k} y1={540 + Math.sin(a) * v * k + 700 * k * k} x2={800 + Math.cos(a) * v * (k + 0.05)} y2={540 + Math.sin(a) * v * (k + 0.05) + 700 * k * k} stroke={i % 3 ? A : '#fff'} strokeWidth={9} strokeLinecap="round" opacity={k > 0 ? 1 - r(k, 0.15, 0.5) : 0} />
        }))}
      </svg>
      <div style={{ position: 'absolute', left: 70, top: 60, fontSize: 116, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateX(${(1 - bate(t, c.tempoLado1 + 0.15, 0.55)) * -900 + empurra * 0.6}px)`, ...borda(8) }}>{c.lado1}</div>
      <div style={{ position: 'absolute', right: 70, top: 60, fontSize: 116, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateX(${(1 - bate(t, c.tempoLado2 + 0.1, 0.55)) * 900 + empurra * 0.6}px)`, ...borda(8) }}>{c.lado2}</div>
      <div style={{ position: 'absolute', left: -60, right: -60, top: 700, height: 210, background: '#F4F4F4', borderTop: `18px solid ${V}`, borderBottom: `18px solid ${V}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 136, fontWeight: 700, color: '#14161C', whiteSpace: 'nowrap', boxShadow: '0 20px 50px rgba(0,0,0,.7)', transform: `translateY(${(1 - bate(t, c.tempoOrdem, 0.6)) * -1200}px) rotate(-2deg)` }}>{c.ordem}</div>
    </AbsoluteFill>
  )
}
