import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Explosão lunar',
  descricao: 'A luz da arte pulsa cada vez mais forte até explodir em ondas prateadas que racham a tela; depois a câmera corre e uma fila de sóis se apaga e tomba, um por um. Para perda de controle e suas vítimas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    luzX: { tipo: 'numero', rotulo: 'Ponto da explosão: X (0 a 1)', padrao: 0.5 },
    luzY: { tipo: 'numero', rotulo: 'Ponto da explosão: Y (0 a 1)', padrao: 0.5 },
    tempoExplode: { tipo: 'numero', rotulo: 'Explosão em (s)', padrao: 1.9 },
    tempoSois: { tipo: 'numero', rotulo: 'Fila de sóis entra em (s)', padrao: 4.8 },
    tempoRastro: { tipo: 'numero', rotulo: 'Sóis começam a se apagar em (s)', padrao: 5.4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const te = campos.tempoExplode ?? 1.9, tr = campos.tempoRastro ?? 5.4, ts = campos.tempoSois ?? 4.8
  const lx = (campos.luzX ?? 0.5) * 1920, ly = (campos.luzY ?? 0.5) * 1080
  const carga = P(0.1, te - 0.1, Easing.in(Easing.quad))
  const k = T - te
  const depois = k > 0 ? 1 : 0
  const tremor = depois ? 30 * Math.exp(-2.6 * k) : carga * 9
  const pulso = (0.35 + 0.65 * Math.abs(Math.sin(T * (4 + carga * 3)))) * carga * (1 - P(te + 0.5, 1))
  const cobre = P(te, 0.28, Easing.in(Easing.quad))
  const claro = cobre * (1 - P(te + 0.42, 1.1))
  const racha = P(te + 0.15, 0.4, Easing.out(Easing.cubic)) * (1 - P(te + 1.7, 0.8))
  const fila = P(ts, 0.5, Easing.out(Easing.back(1.2)))

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -36, transform: `translate(${Math.sin(T * 73) * tremor}px, ${Math.cos(T * 61) * tremor * 0.8}px)` }}>
        <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, filter: `brightness(${(1 + claro * 1.4 - carga * 0.25 * (1 - depois)).toFixed(3)})` }} />
        </AbsoluteFill>
      </div>
      <div style={{ position: 'absolute', left: lx - 620, top: ly - 620, width: 1240, height: 1240, mixBlendMode: 'screen', opacity: pulso, transform: `scale(${0.35 + carga * 0.75})`, background: 'radial-gradient(circle, #fff 0%, rgba(200,222,255,0.85) 18%, rgba(110,160,255,0.35) 42%, rgba(80,120,255,0) 68%)' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} fill="none" strokeLinecap="round">
        {racha > 0 ? Array.from({ length: 11 }, (_, i) => {
          const a = i * 0.571 + 0.2, m = 330 + (i % 3) * 70, f = 1500
          const p1: [number, number] = [lx + Math.cos(a) * m, ly + Math.sin(a) * m]
          const p2: [number, number] = [lx + Math.cos(a + (i % 2 ? 0.13 : -0.13)) * f, ly + Math.sin(a + (i % 2 ? 0.13 : -0.13)) * f]
          const d = caminhoDoTraco([lx + Math.cos(a) * 60, ly + Math.sin(a) * 60], p1, i + 2, Math.min(1, racha * 2)) + caminhoDoTraco(p1, p2, i + 30, Math.max(0, racha * 2 - 1))
          return <g key={i} opacity={Math.min(1, racha * 1.5)}><path d={d} stroke="#6E9BFF" strokeWidth={20} opacity={0.5} /><path d={d} stroke="#fff" strokeWidth={7} /></g>
        }) : null}
        {depois ? [0, 0.14, 0.3].map((at, i) => {
          const q = P(te + at, 0.95, Easing.out(Easing.cubic))
          return q > 0 && q < 1 ? <circle key={i} cx={lx} cy={ly} r={q * 1750} stroke={i === 1 ? '#8FB4FF' : '#fff'} strokeWidth={70 * (1 - q) + 6} opacity={1 - q} /> : null
        }) : null}
      </svg>
      {claro > 0 ? <div style={{ position: 'absolute', left: lx - 2400, top: ly - 2400, width: 4800, height: 4800, opacity: Math.min(1, claro), transform: `scale(${0.1 + cobre * 0.9})`, background: 'radial-gradient(circle, #fff 0%, #F4F8FF 40%, rgba(190,214,255,0.85) 58%, rgba(120,160,255,0) 70%)' }} /> : null}
      <AbsoluteFill style={{ opacity: P(ts - 0.2, 0.7), background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0) 38%)' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {fila > 0 ? Array.from({ length: 7 }, (_, i) => {
          // Da frente (perto de quem foge) para trás: cada sol perde a luz e cai de lado.
          const x = 1690 - i * 244
          const q = P(tr + i * 0.13, 0.32, Easing.in(Easing.quad))
          const treme = q > 0 && q < 1 ? Math.sin(T * 60) * 4 : 0
          return (
            <g key={i} transform={`translate(${x + treme - (1 - fila) * 260} ${935 + (1 - fila) * 260 + q * 46}) rotate(${-q * (62 + (i % 3) * 14)})`} opacity={1 - q * 0.25} stroke="#111" strokeWidth={7} strokeLinecap="round">
              {q < 1 ? <circle r={104} fill="#FFC23D" stroke="none" opacity={0.25 * (1 - q)} /> : null}
              {Array.from({ length: 10 }, (_, r) => { const a = r * 0.628; return <path key={r} d={`M ${Math.cos(a) * 58} ${Math.sin(a) * 58} L ${Math.cos(a) * 80} ${Math.sin(a) * 80}`} stroke={q > 0.5 ? '#5A5A62' : '#FFC23D'} strokeWidth={11} /> })}
              <circle r={46} fill="#FFC23D" />
              <circle r={46} fill="#4A4A52" opacity={q} />
              {q > 0.4 ? <path d="M -20 -40 L -4 -12 L -16 6 L 8 40" fill="none" stroke="#111" strokeWidth={6} opacity={(q - 0.4) / 0.6} /> : null}
            </g>
          )
        }) : null}
      </svg>
    </AbsoluteFill>
  )
}
