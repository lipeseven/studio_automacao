import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Mural na parede',
  descricao: 'A câmera vai até a parede da arte e um mural se desenha nela: soldados de ouro de um lado, guerreiros de prata do outro, sol e lua em cima; no fim as duas fileiras se juntam. Para pinturas antigas e provas em pedra.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    tempoOuro: { tipo: 'numero', rotulo: 'Soldados de ouro em (s)', padrao: 2 },
    tempoPrata: { tipo: 'numero', rotulo: 'Guerreiros de prata em (s)', padrao: 3 },
    tempoSol: { tipo: 'numero', rotulo: 'Sol em (s)', padrao: 4 },
    tempoLua: { tipo: 'numero', rotulo: 'Lua em (s)', padrao: 5 },
    tempoJunta: { tipo: 'numero', rotulo: 'Lados se juntam em (s)', padrao: 6 },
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
  const to = campos.tempoOuro ?? 2, tp = campos.tempoPrata ?? 3
  const escuro = P(to - 0.5, 0.8)
  const junta = P(campos.tempoJunta ?? 6, 0.7, Easing.out(Easing.back(1.2)))
  const deriva = (T - to) * 5

  const figura = (x: number, t: number, cor: string, prata: boolean, i: number) => {
    const q = P(t, 0.6)
    if (q <= 0) return null
    const risco = { pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - q } as const
    const passo = Math.sin(junta * Math.PI * 3 + i) * 10 * (junta > 0 && junta < 1 ? 1 : 0)
    return (
      <g key={`${prata}${i}`} transform={`translate(${x} ${940 + passo})`} stroke={cor} fill={cor} fillOpacity={0.22 * P(t + 0.35, 0.4)} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round">
        <path {...risco} d="M -52 -4 Q -66 -190 -44 -262 Q 0 -290 46 -260 Q 64 -180 54 0 Q 4 10 -52 -4 Z" />
        <path {...risco} d="M -38 -308 Q -40 -374 2 -378 Q 42 -372 38 -306 Q 0 -282 -38 -308 Z" />
        {prata ? <path {...risco} d="M -34 -372 Q -78 -400 -62 -452 Q -36 -404 4 -404 Q 44 -406 66 -454 Q 80 -398 36 -372" /> : <path {...risco} d="M -30 -376 L -44 -432 L -14 -398 L 2 -450 L 18 -398 L 48 -430 L 32 -374" />}
        {prata ? <path {...risco} d="M 84 6 L 88 -330 M 88 -330 Q 30 -400 92 -470 Q 66 -392 124 -344 Q 104 -334 88 -330" /> : <path {...risco} d="M -84 6 L -80 -400 M -100 -392 L -80 -462 L -62 -390 Z" />}
        {prata ? null : <path {...risco} d="M 8 -196 Q 58 -206 80 -190 Q 84 -100 46 -58 Q 6 -100 8 -196 Z" />}
      </g>
    )
  }
  const sol = P(campos.tempoSol ?? 4, 0.6, Easing.out(Easing.back(1.5))), lua = P(campos.tempoLua ?? 5, 0.7, Easing.out(Easing.cubic))

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#0B0E2A', opacity: escuro * 0.6 }} />
      {/* Clarão de tocha que acompanha o lado que está sendo revelado. */}
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: escuro * (0.42 + 0.06 * Math.sin(T * 13)), background: `radial-gradient(circle at ${28 + P(tp - 0.2, 0.7) * 44 - junta * 22}% 60%, rgba(255,190,100,0.8) 0%, rgba(255,150,60,0) 45%)` }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${junta * 150 - deriva} 0)`}>
          {[250, 480, 710].map((x, i) => figura(x, to + i * 0.22, '#FFC23D', false, i))}
          {sol > 0 ? (
            <g transform={`translate(480 270) rotate(${T * 14}) scale(${sol})`} stroke="#FFC23D" strokeWidth={12} strokeLinecap="round">
              <circle r={82} fill="#FFC23D" fillOpacity={0.35} />
              {Array.from({ length: 12 }, (_, i) => { const a = i * 0.5236; return <line key={i} x1={Math.cos(a) * 106} y1={Math.sin(a) * 106} x2={Math.cos(a) * (142 + (i % 2) * 18)} y2={Math.sin(a) * (142 + (i % 2) * 18)} /> })}
            </g>
          ) : null}
        </g>
        <g transform={`translate(${-junta * 150 + deriva} 0)`}>
          {[1210, 1440, 1670].map((x, i) => figura(x, tp + i * 0.2, '#DDE8FF', true, i))}
          {lua > 0 ? (
            <g transform={`translate(1440 ${270 - (1 - lua) * 330}) rotate(${Math.sin(T * 1.6) * 5})`} opacity={Math.min(1, lua * 1.5)}>
              <circle r={170} fill="#9CC0FF" opacity={0.16} />
              <path d="M 24 -118 A 118 118 0 1 0 104 54 A 98 98 0 0 1 24 -118 Z" fill="#DDE8FF" fillOpacity={0.6} stroke="#DDE8FF" strokeWidth={11} strokeLinejoin="round" />
            </g>
          ) : null}
        </g>
      </svg>
    </AbsoluteFill>
  )
}
