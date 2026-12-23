import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Forja do Aspecto',
  descricao: 'Recorte de fundo preto em tela cheia: a silhueta treme enquanto labaredas sobem e quase a engolem; na virada o fogo se abre, a figura acende de baixo para cima, um sol nasce atrás e símbolos antigos passam a orbitar. Para renascimentos.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Recorte com fundo preto', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.1), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoConsome: num('O fogo quase a engole em (s)', 1),
    tempoSai: num('O fogo se abre em (s)', 2),
    tempoArmadura: num('A figura acende em (s)', 2.5),
    tempoSaber: num('Os símbolos orbitam em (s)', 4),
  },
}

const SINAIS = ['M 14 -26 C -26 -20 -26 22 16 28 C -4 14 -4 -14 14 -26 Z', 'M 0 -28 L 8 -8 L 28 0 L 8 8 L 0 28 L -8 8 L -28 0 L -8 -8 Z', 'M -26 20 L -8 -18 L 12 8 L 28 -24', 'M 0 -26 A 26 26 0 1 1 -1 -26 M 0 -9 A 9 9 0 1 1 -1 -9']

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.1 })
  const tc = campos.tempoConsome ?? 1, ts = campos.tempoSai ?? 2
  const sobe = p(0, 0.5) * 0.45 + p(tc - 0.15, 0.6, Easing.inOut(Easing.cubic)) * 0.55
  const abre = p(ts, 0.6, Easing.inOut(Easing.cubic))
  const acende = p(campos.tempoArmadura ?? 2.5, 0.7, Easing.inOut(Easing.cubic))
  const sol = p(ts + 0.1, 0.9, Easing.out(Easing.back(1.2)))
  const saber = p(campos.tempoSaber ?? 4, 1)
  const luta = Math.sin(T * 47) * 7 * (1 - abre)
  const figura = (filtro: string, clip?: string) => (
    <div style={{ position: 'absolute', left: 400, top: 40, width: 1120, height: 1040, overflow: 'hidden', clipPath: clip, mixBlendMode: 'lighten' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }} />
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 190, background: 'linear-gradient(90deg, #000 45%, rgba(0,0,0,0))' }} />
    </div>
  )
  const labaredas = (n: number, cor: string, alt: number, vel: number, f: number) => Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n) * 2100 - 90, lado = x < 960 ? -1 : 1
    const h = Math.max(0, alt * sobe * (0.72 + 0.28 * Math.sin(T * vel + i * 2.1 + f)) * (1 - abre * 0.8))
    const l = 135, b = Math.sin(T * vel * 0.8 + i * 1.7) * 55
    return <path key={`${cor}${i}`} d={`M ${-l} 40 C ${-l} ${-h * 0.45} ${b - 30} ${-h * 0.55} ${b} ${-h} C ${b + 45} ${-h * 0.5} ${l} ${-h * 0.4} ${l} 40 Z`} transform={`translate(${x + lado * abre * 620} 1100)`} fill={cor} />
  })

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ isolation: 'isolate', transform: `translateX(${luta}px) scale(${1.05 - abre * 0.05})` }}>
        <div style={{ position: 'absolute', left: 1060 - 900, top: 330 - 900, width: 1800, height: 1800, opacity: sol * 0.85, transform: `scale(${0.2 + 0.8 * sol})`, background: 'radial-gradient(circle, rgba(200,110,20,0.85) 0%, rgba(120,45,8,0.7) 30%, rgba(40,10,2,0) 70%)' }} />
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(1060 330) rotate(${T * 7}) scale(${sol})`}>{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M -26 -330 L ${i % 2 ? 5 : -4} ${-560 - (i % 2) * 170} L 26 -330 Z`} transform={`rotate(${i * 22.5})`} fill="#8A4A0E" />)}<circle r={315} fill="none" stroke="#8A4A0E" strokeWidth={16} /></g>
        </svg>
        {figura(`brightness(${0.2 + 0.08 * Math.sin(T * 9)}) sepia(1) saturate(3)`)}
        {acende > 0 ? figura('brightness(1.05)', `inset(${(1 - acende) * 100}% 0 0 0)`) : null}
        {acende > 0 && acende < 1 ? <div style={{ position: 'absolute', left: 420, width: 1080, top: 40 + (1 - acende) * 1040 - 45, height: 90, background: 'radial-gradient(ellipse 50% 50%, rgba(255,246,200,0.95), rgba(255,180,50,0.5) 45%, rgba(255,150,30,0) 100%)' }} /> : null}
      </AbsoluteFill>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g opacity={0.8}>{labaredas(12, '#B92B0C', 1120, 6, 0)}</g>
        <g opacity={0.82}>{labaredas(11, '#F07A14', 820, 7.5, 2)}</g>
        <g opacity={0.9}>{labaredas(10, '#FFD04A', 470, 9, 4)}</g>
        {saber > 0 ? Array.from({ length: 10 }, (_, i) => {
          const ang = (i / 10) * Math.PI * 2 + T * 0.55
          const r = 1 + (1 - saber) * 0.8
          return (
            <g key={i} transform={`translate(${960 + Math.cos(ang) * 780 * r} ${540 + Math.sin(ang) * 400 * r}) scale(${1.7 + Math.sin(T * 3 + i) * 0.12})`} opacity={saber} fill="none" strokeLinejoin="round" strokeLinecap="round">
              <path d={SINAIS[i % 4]} stroke="#FFB52E" strokeWidth={11} opacity={0.35} /><path d={SINAIS[i % 4]} stroke="#FFF3C9" strokeWidth={4.5} />
            </g>
          )
        }) : null}
      </svg>
    </AbsoluteFill>
  )
}
