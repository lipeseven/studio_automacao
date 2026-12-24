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
  nome: 'Esteira de anos',
  descricao: 'Os anos correm para trás sobre a foto apagada e freiam no ano certo, que acende enquanto a foto recupera a cor. Para lembrar há quanto tempo algo não acontece.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da época' },
    zoomDe: num('Zoom inicial', 1.3), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.95), focoY: num('Foco Y', 0.7), focoXAte: num('Foco X final', 0.3), focoYAte: num('Foco Y final', 0.7),
    anoDe: num('Ano em que começa', 2026), anoAte: num('Ano em que para', 2008), tempoPara: num('Esteira para em (s)', 3),
    legenda: txt('Legenda', 'último título'), tempoLegenda: num('Legenda em (s)', 0.78),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.06, focoY: 0.7 })
  const total = Math.max(1, c.anoDe - c.anoAte)
  const x = r(t, 0, c.tempoPara)
  const pos = total * (1 - Math.pow(1 - x, 2.4))
  const vel = (1 - x)
  const acende = bate(t, c.tempoPara - 0.05, 0.5)
  const cor = suave(t, c.tempoPara - 0.7, c.tempoPara + 0.2)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem, filter: `saturate(${0.12 + 1.05 * cor}) brightness(${0.62 + 0.43 * cor})` }} />
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>{Array.from({ length: 24 }, (_, i) => { const l = 2500, px = l - ((acaso(i) * l + pos * 640) % l) - 400; return <line key={i} x1={px} x2={px + 420} y1={330 + acaso(i + 30) * 720} y2={330 + acaso(i + 30) * 720} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.4 * vel} /> })}</svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: 'linear-gradient(180deg, rgba(20,22,28,.94) 70%, rgba(20,22,28,0))' }} />
      {Array.from({ length: total + 5 }, (_, i) => {
        const d = i - pos
        if (Math.abs(d) > 3.2) return null
        const alvo = i === total
        return <div key={i} style={{ position: 'absolute', left: 960 + d * 520, top: 140, transform: `translate(-50%,-50%) skewX(${vel * 14}deg) scale(${alvo ? 1 + 0.42 * acende : 1})`, fontSize: 170, fontWeight: 700, whiteSpace: 'nowrap', opacity: alvo ? 1 : 0.6 - 0.38 * acende, ...borda(11) }}>{c.anoDe - i}{alvo ? <span style={{ position: 'absolute', left: 0, top: 0, color: V, opacity: suave(t, c.tempoPara - 0.05, c.tempoPara + 0.12) }}>{c.anoDe - i}</span> : null}</div>
      })}
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>{[['#000', 20], [A, 10]].map(([k, w]) => <path key={String(w)} d="M690 268 Q850 246 980 262 T1236 252" fill="none" stroke={String(k)} strokeWidth={Number(w)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - suave(t, c.tempoPara + 0.15, c.tempoPara + 0.55)} opacity={r(t, c.tempoPara + 0.15, c.tempoPara + 0.2)} />)}</svg>
      <div style={{ position: 'absolute', left: 960, top: 380, transform: `translate(-50%,-50%) rotate(-2deg) scale(${bate(t, c.tempoLegenda, 0.5)})`, fontSize: 104, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(7) }}>{c.legenda}</div>
    </AbsoluteFill>
  )
}
