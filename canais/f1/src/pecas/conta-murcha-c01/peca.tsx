import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Conta feita, torcida murcha',
  descricao: 'Os quatro quadros da conta se revelam em sequência com somas à mão; em seguida a torcida cai por cima, perde a cor e uma linha de vitórias com dois picos segue reta até o fim. Para euforia seguida de jejum.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Meme de quatro quadros' },
    zoomDe: num('Zoom inicial', 1.14), zoomAte: num('Zoom final', 1.2), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposQuadros: txt('Instantes dos quadros', '0 0.45 0.9 1.35'), soma: txt('Soma à mão', '25 + 25 + 25...'), tempoSoma: num('Soma em (s)', 0.54),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da torcida' },
    zoomDe2: num('Torcida: zoom inicial', 1.3), zoomAte2: num('Torcida: zoom final', 1.02), focoX2: num('Torcida: foco X', 0.35), focoY2: num('Torcida: foco Y', 0.6), focoXAte2: num('Torcida: foco X final', 0.5), focoYAte2: num('Torcida: foco Y final', 0.3),
    tempoTorcida: num('Torcida em (s)', 2.52), pico1: txt('Primeiro pico', 'Barcelona'), pico2: txt('Segundo pico', 'Silverstone'), tempoFim: num('Linha chega ao fim em (s)', 5.5),
    frase: txt('Frase final', 'NÃO VENCEU MAIS'), tempoFrase: num('Frase final em (s)', 5.26),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoTorcida * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.2, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.02, focoY: 0.4 }, q2)
  const ts = String(c.temposQuadros).trim().split(/\s+/).map(Number)
  const cai = freia(t, c.tempoTorcida, 0.6)
  const murcha = suave(t, c.tempoTorcida + 0.7, c.tempoFrase + 0.3)
  const traco = r(t, c.tempoTorcida + 0.45, c.tempoTorcida + 1.2, 0, 0.36) + suave(t, c.tempoTorcida + 1.2, c.tempoFim) * 0.64
  const linha = 'M60 300 L190 300 L250 60 L310 300 L440 300 L500 40 L560 300 Q900 306 1180 299 T1860 301'
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateY(${cai * 1080}px)` }}>
        <Img src={staticFile(c.imagem)} style={est(e1)} />
        {ts.slice(0, 4).map((q, i) => (
          <div key={i} style={{ position: 'absolute', left: i % 2 ? 960 : 0, top: i > 1 ? 560 : 0, width: 960, height: i > 1 ? 520 : 560, background: '#14161C', opacity: 0.93 * (1 - suave(t, q - 0.02, q + 0.16)) }} />
        ))}
        <div style={{ position: 'absolute', left: 960, top: 540, transform: `translate(-50%,-50%) rotate(${-4 + Math.sin(t * 6) * 1.5}deg) scale(${bate(t, c.tempoSoma, 0.5)})`, fontSize: 150, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(11) }}>{c.soma}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(cai - 1) * 1080}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ filter: `saturate(${1.15 - 1.05 * murcha}) brightness(${1 - 0.42 * murcha})`, transform: `translateY(${murcha * 26}px) scale(1.06)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.95) 22%, rgba(20,22,28,0) 60%)' }} />
        <svg width={1920} height={380} viewBox="0 0 1920 380" style={{ position: 'absolute', top: 640, overflow: 'visible' }}>
          {[['#000', 24], ['#fff', 13]].map(([cor, w]) => <path key={String(w)} d={linha} fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - traco} opacity={r(traco, 0, 0.01)} />)}
          {[250, 500].map((x, i) => <circle key={x} cx={x} cy={i ? 40 : 60} r={24 * bate(t, c.tempoTorcida + 0.7 + i * 0.3, 0.4)} fill={V} stroke="#000" strokeWidth={6} />)}
        </svg>
        {[c.pico1, c.pico2].map((n: string, i: number) => <div key={i} style={{ position: 'absolute', left: i ? 545 : 60, top: i ? 640 : 590, fontSize: 60, fontWeight: 700, whiteSpace: 'nowrap', transform: `scale(${bate(t, c.tempoTorcida + 0.8 + i * 0.3, 0.45)})`, transformOrigin: '0 100%', ...borda(4) }}>{n}</div>)}
        <div style={{ position: 'absolute', right: 80, top: 740, fontSize: 118, lineHeight: 1.1, fontWeight: 700, color: V, whiteSpace: 'nowrap', opacity: suave(t, c.tempoFrase, c.tempoFrase + 0.2), transform: `translateY(${(1 - bate(t, c.tempoFrase, 0.8)) * -130}px)`, ...borda(8) }}>{c.frase}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
