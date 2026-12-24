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
  nome: 'Pergunta riscada',
  descricao: 'Uma pergunta se escreve palavra a palavra sobre a cena; quem responde encobre a tela, a pergunta sobrevive à troca, encolhe e é riscada à mão pela resposta curta.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Cena da pergunta' },
    zoomDe: num('Zoom inicial', 1.02), zoomAte: num('Zoom final', 1.2), focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0), focoXAte: num('Foco X final', 0.6), focoYAte: num('Foco Y final', 0.15),
    titulo: txt('Título de abertura', 'NÃO ERA SÓ O MOTOR'), pergunta: txt('Pergunta', 'É trocar o motor e pronto?'), temposPergunta: txt('Instantes de cada palavra', '1.7 1.84 2.16 2.26 2.52 3.2'),
    imagem2: { tipo: 'imagem', rotulo: 'Quem responde' },
    zoomDe2: num('Resposta: zoom inicial', 1.02), zoomAte2: num('Resposta: zoom final', 1.1), focoX2: num('Resposta: foco X', 0.6), focoY2: num('Resposta: foco Y', 0.3), focoXAte2: num('Resposta: foco X final', -1), focoYAte2: num('Resposta: foco Y final', -1),
    tempoResposta: num('Quem responde entra em (s)', 3.8), resposta: txt('Resposta', 'NÃO.'), tempoNao: num('Resposta em (s)', 5.32),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V } = identidade.paleta
  const q2 = Math.round(c.tempoResposta * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.2, focoY: 0 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.1, focoY: 0.3 }, q2)
  const ts = String(c.temposPergunta).trim().split(/\s+/).map(Number)
  const some = suave(t, ts[0] - 0.4, ts[0] - 0.05)
  const entra = freia(t, c.tempoResposta, 0.6)
  const anda = suave(t, c.tempoResposta, c.tempoResposta + 0.6)
  const k = t - c.tempoNao
  const abalo = k > 0 ? Math.sin(k * 60) * 14 * Math.exp(-k * 9) : 0
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateX(${-entra * 700}px)` }}>
        <Img src={staticFile(c.imagem)} style={est(e1)} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,22,28,.25), rgba(20,22,28,.55) 45%, rgba(20,22,28,.1))' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 1960}px)`, overflow: 'hidden', boxShadow: '-20px 0 60px rgba(0,0,0,.8)' }}>
        <AbsoluteFill style={{ transform: `translateY(${abalo}px) scale(1.03)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(20,22,28,.85), rgba(20,22,28,0) 52%)' }} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 400, textAlign: 'center', fontSize: 158, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', opacity: 1 - some, transform: `translateY(${-some * 90}px) scale(${1 + 0.02 * t})`, ...borda(11) }}>{c.titulo}</div>
      <div style={{ position: 'absolute', left: 960 - 490 * anda, top: 450 - 210 * anda, transform: `translate(-50%,-50%) scale(${1 - 0.5 * anda})`, whiteSpace: 'nowrap', fontSize: 128, lineHeight: 1.1, fontWeight: 700 }}>
        {String(c.pergunta).split(' ').map((p, i) => <span key={i} style={{ display: 'inline-block', marginRight: 34, opacity: r(t, ts[Math.min(i, ts.length - 1)], ts[Math.min(i, ts.length - 1)] + 0.08), transform: `translateY(${(1 - bate(t, ts[Math.min(i, ts.length - 1)], 0.4)) * 70}px)`, ...borda(9) }}>{p}</span>)}
        <svg width={1700} height={150} viewBox="0 0 1700 150" preserveAspectRatio="none" style={{ position: 'absolute', left: -20, top: 0, width: '102%', height: '100%', overflow: 'visible' }}>
          <path d="M10 88 Q260 52 520 82 T1050 70 T1688 62" fill="none" stroke={V} strokeWidth={24} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - suave(t, c.tempoNao - 0.12, c.tempoNao + 0.22)} opacity={r(t, c.tempoNao - 0.12, c.tempoNao - 0.06)} />
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 470, top: 620, transform: `translate(-50%,-50%) rotate(-3deg) scale(${bate(t, c.tempoNao, 0.45)})`, fontSize: 320, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(18) }}>{c.resposta}</div>
    </AbsoluteFill>
  )
}
