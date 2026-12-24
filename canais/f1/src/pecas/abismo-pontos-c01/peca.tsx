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
  nome: 'Abismo de pontos',
  descricao: 'Uma foto de dois rivais se parte e a pista se estica entre eles enquanto a diferença conta; depois os fatos viram uma conta absurda ao lado de uma reação. Para diferença numérica seguida de pergunta.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto dos dois rivais' },
    zoomDe: num('Zoom inicial', 1.02), zoomAte: num('Zoom final', 1.16), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.7), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    corte: num('Onde a foto se parte (0 a 1)', 0.488),
    fato1: txt('Primeiro fato', 'CARRO ELOGIADO'), tempo1: num('Primeiro fato em (s)', 3.04),
    fato2: txt('Segundo fato', 'VICE-CAMPEONATO'), tempo2: num('Segundo fato em (s)', 4.64),
    numero: num('Número da diferença', 191), unidade: txt('Unidade', 'pontos'), tempoAbre: num('A foto se parte em (s)', 5.68), tempoNumero: num('Número completo em (s)', 6.78),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da reação' },
    zoomDe2: num('Reação: zoom inicial', 1.5), zoomAte2: num('Reação: zoom final', 1.62), focoX2: num('Reação: foco X', 1), focoY2: num('Reação: foco Y', 0.3), focoXAte2: num('Reação: foco X final', -1), focoYAte2: num('Reação: foco Y final', -1),
    tempoReacao: num('Reação chega em (s)', 8.62), resultado: txt('Resultado da conta', '= ???'), tempoResultado: num('Resultado em (s)', 10.4),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A, fundo: F } = identidade.paleta
  const qr = Math.round(c.tempoReacao * fps)
  const e1 = enquadre(cam(c), frame, qr, { zoomAte: 1.15, focoY: 0.7 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.6, focoY: 0.3 }, qr)
  const ox = (parseFloat(e1.origem) / 100) * 1920
  const X = ox + (c.corte * 1920 - ox) * e1.z
  const vao = 430 * (0.1 * r(t, c.tempoAbre - 0.12, c.tempoAbre) * 0 + freia(t, c.tempoAbre, c.tempoNumero - c.tempoAbre + 0.5))
  const conta = Math.round(c.numero * suave(t, c.tempoAbre, c.tempoNumero))
  const sobe = freia(t, c.tempoReacao, 0.6)
  const viaja = suave(t, c.tempoReacao, c.tempoReacao + 0.6)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const cartao = (texto: string, em: number, x: number, y: number, y2: number, g: number, sinal: string) => {
    const p = bate(t, em, 0.55)
    return (
      <div style={{ position: 'absolute', left: x + (400 - x) * viaja, top: y + (y2 - y) * viaja, transform: `translate(-50%,-50%) translateY(${(1 - p) * -460}px) rotate(${g * (1 - viaja * 0.6) + Math.sin(t * 2 + x) * 0.7}deg) scale(${1 - 0.16 * viaja})`, background: '#F1ECDF', color: '#14161C', padding: '20px 34px', fontSize: 64, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 16px 34px rgba(0,0,0,.55)' }}>
        <span style={{ color: '#B3261E', marginRight: 14 * viaja, fontSize: 64 * viaja }}>{sinal}</span>{texto}
      </div>
    )
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#2A2D35' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        <rect width={1920} height={1080} fill="#2B2E36" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={X - 14} y={((i * 170 + t * 520) % 1530) - 200} width={28} height={95} fill="#cfd2d8" opacity={0.55} />)}
        <rect x={X - vao - 40} width={40 + vao * 0.12} height={1080} fill="rgba(0,0,0,.35)" />
        <rect x={X + vao * 0.88} width={60} height={1080} fill="rgba(0,0,0,.35)" />
      </svg>
      <AbsoluteFill style={{ clipPath: `inset(0 ${1920 - X}px 0 0)`, transform: `translateX(${-vao}px)`, filter: `brightness(${1 - 0.18 * (vao / 430)})` }}><Img src={staticFile(c.imagem)} style={est(e1)} /></AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${X}px)`, transform: `translateX(${vao}px)` }}><Img src={staticFile(c.imagem)} style={est(e1)} /></AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', opacity: r(vao, 40, 160) }}>
        {[['#000', 18], [A, 9]].map(([cor, w]) => (
          <g key={String(w)} fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round" strokeLinejoin="round">
            <path d={`M${X - vao + 26} 742 Q${X - vao / 2} 728 ${X} 744 T${X + vao - 26} 738`} />
            <path d={`M${X - vao + 64} 708 L${X - vao + 24} 742 L${X - vao + 68} 774 M${X + vao - 66} 706 L${X + vao - 24} 738 L${X + vao - 62} 772`} />
          </g>
        ))}
      </svg>
      <div style={{ position: 'absolute', left: X, top: 470, transform: `translate(-50%,-50%) scale(${r(vao, 30, 300, 0.2, 1) + 0.12 * Math.sin(Math.PI * r(t, c.tempoNumero, c.tempoNumero + 0.35))})`, opacity: r(vao, 30, 130), textAlign: 'center', fontWeight: 700, lineHeight: 1 }}>
        <div style={{ fontSize: 270, color: V, ...borda(15) }}>{conta}</div>
        <div style={{ fontSize: 78, ...borda(6) }}>{c.unidade}</div>
      </div>

      <AbsoluteFill style={{ transform: `translateY(${(1 - sobe) * 1100}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `rotate(${Math.sin(t * 2.4) * 1.1}deg) scale(1.05)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <div style={{ position: 'absolute', left: -60, top: -60, width: 860, height: 1200, background: F, borderRight: '10px solid #fff', transform: 'rotate(2deg)', boxShadow: '20px 0 50px rgba(0,0,0,.6)' }} />
      </AbsoluteFill>
      {cartao(c.fato1, c.tempo1, 470, 150, 210, -3, '')}
      {cartao(c.fato2, c.tempo2, 1430, 180, 410, 2.5, '+')}
      <div style={{ position: 'absolute', left: 400, top: 610, transform: `translate(-50%,-50%) scale(${bate(t, c.tempoReacao + 0.45, 0.5)})`, fontSize: 82, color: V, fontWeight: 700, whiteSpace: 'nowrap', ...borda(6) }}>+ {c.numero} {c.unidade}</div>
      <div style={{ position: 'absolute', left: 400, top: 850, transform: `translate(-50%,-50%) rotate(${Math.sin(t * 5) * 2}deg) scale(${bate(t, c.tempoResultado, 0.5)})`, fontSize: 180, fontWeight: 700, whiteSpace: 'nowrap', ...borda(11) }}>{c.resultado}</div>
    </AbsoluteFill>
  )
}
