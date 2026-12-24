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
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Festa que se apaga',
  descricao: 'A câmera recua de um abraço até a festa inteira, com papel picado; quando a fala muda de tom, a festa perde a cor e um retrato sóbrio toma o lugar, com uma frase curta que termina em ponto final.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da festa' },
    zoomDe: num('Zoom inicial', 1.7), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.52), focoY: num('Foco Y', 0.62), focoXAte: num('Foco X final', 0.5), focoYAte: num('Foco Y final', 0.4),
    palavra: txt('Palavra grande', 'VICE-CAMPEÃO'), tempoPalavra: num('Palavra grande em (s)', 4.06),
    imagem2: { tipo: 'imagem', rotulo: 'Retrato' },
    zoomDe2: num('Retrato: zoom inicial', 1.25), zoomAte2: num('Retrato: zoom final', 1.31), focoX2: num('Retrato: foco X', 0.04), focoY2: num('Retrato: foco Y', 0.12), focoXAte2: num('Retrato: foco X final', -1), focoYAte2: num('Retrato: foco Y final', -1),
    tempoRetrato: num('Retrato chega em (s)', 5.16),
    linha1: txt('Linha pequena', 'motivo oficial'), linha2: txt('Linha grande', 'PESSOAL'), tempoLinha2: num('Linha grande em (s)', 6.66), tempoPonto: num('Ponto final em (s)', 8.62),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q = Math.round(c.tempoRetrato * fps)
  const e1 = enquadre(cam(c), frame, q, { zoomAte: 1, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.3, focoY: 0.1 }, q)
  const luto = suave(t, c.tempoRetrato - 0.05, c.tempoRetrato + 0.9)
  // o papel picado cai no ritmo da festa e desacelera quando o tom muda
  const queda = t < c.tempoRetrato ? t : c.tempoRetrato + (1 - Math.exp(-(t - c.tempoRetrato) * 1.4)) / 1.4
  const estilo = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ filter: `saturate(${1.12 - luto}) brightness(${1.04 - 0.6 * luto})` }}>
        <Img src={staticFile(c.imagem)} style={estilo(e1)} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 60% 10%, rgba(255,190,90,.35), rgba(20,22,28,0) 60%)', opacity: 1 - luto }} />
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.75), rgba(20,22,28,0) 40%)', opacity: r(t, c.tempoPalavra - 0.3, c.tempoPalavra) }} />
      <AbsoluteFill style={{ opacity: luto, transform: `translateX(${(1 - luto) * 90}px) scale(1.02)`, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem2)} style={estilo(e2)} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(20,22,28,.7), rgba(20,22,28,0) 50%)' }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {Array.from({ length: 60 }, (_, i) => {
          const v = 190 + acaso(i) * 260
          const y = ((acaso(i + 200) * 1300 + queda * v) % 1300) - 100
          const x = acaso(i + 90) * 1920 + Math.sin(queda * 2 + i) * 50
          return <rect key={i} x={-12} y={-7} width={24 + acaso(i + 7) * 18} height={13} fill={[V, '#fff', '#C81E1E'][i % 3]} opacity={0.95 * (1 - r(t, c.tempoRetrato + 0.1, c.tempoRetrato + 1.5))} transform={`translate(${x} ${y}) rotate(${queda * 150 * (i % 2 ? 1 : -1) + i * 40}) scale(1 ${Math.cos(queda * 5 + i)})`} />
        })}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontSize: 190, lineHeight: 1, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(12), opacity: 1 - suave(t, c.tempoRetrato - 0.2, c.tempoRetrato + 0.4), transform: `translateY(${(1 - bate(t, c.tempoPalavra, 0.7)) * 380 + luto * 60}px)` }}>{c.palavra}</div>
      <div style={{ position: 'absolute', left: 100, top: 600, fontWeight: 700, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 60, ...borda(4), opacity: suave(t, c.tempoRetrato + 0.5, c.tempoRetrato + 1.1), transform: `translateY(${(1 - suave(t, c.tempoRetrato + 0.5, c.tempoRetrato + 1.2)) * 30}px)` }}>{c.linha1}</div>
        <div style={{ fontSize: 116, lineHeight: 1.25, ...borda(7), opacity: suave(t, c.tempoLinha2, c.tempoLinha2 + 0.4) }}>{c.linha2}<span style={{ display: 'inline-block', width: 26, height: 26, marginLeft: 14, borderRadius: '50%', background: '#fff', border: '6px solid #000', transform: `translateY(${(1 - bate(t, c.tempoPonto, 0.45)) * -90}px)`, opacity: r(t, c.tempoPonto, c.tempoPonto + 0.12) }} /></div>
        <svg width={600} height={40} viewBox="0 0 600 40" style={{ overflow: 'visible' }}><path d="M4 22 Q90 8 180 19 T360 15 T545 23" fill="none" stroke={A} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - suave(t, c.tempoLinha2 + 0.35, c.tempoPonto)} opacity={r(t, c.tempoLinha2 + 0.35, c.tempoLinha2 + 0.45)} /></svg>
      </div>
    </AbsoluteFill>
  )
}
