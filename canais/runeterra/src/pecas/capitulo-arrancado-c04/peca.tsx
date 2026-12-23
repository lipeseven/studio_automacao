import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Capítulo arrancado',
  descricao: 'A câmera percorre a foto de um livro em tela cheia e, na palavra, metade da imagem é rasgada e puxada embora, com o texto no vazio que sobra. Para provas destruídas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto ou arte em tela cheia' },
    tempoTensao: { tipo: 'numero', rotulo: 'Papel começa a ceder em (s)', padrao: 2.5 },
    tempoArranca: { tipo: 'numero', rotulo: 'Papel é arrancado em (s)', padrao: 3 },
    linha1: { tipo: 'texto', rotulo: 'Texto no vazio, linha 1', padrao: '' },
    linha2: { tipo: 'texto', rotulo: 'Texto no vazio, linha 2', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const rnd = (i: number) => { const x = Math.sin(i * 78.3 + 9.1) * 43758.5453; return x - Math.floor(x) }
const RASGO: [number, number][] = Array.from({ length: 31 }, (_, i) => [900 + Math.sin(i * 0.33) * 60 + (rnd(i) - 0.5) * 62, -20 + i * 37.4])

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.15, focoY: 0.5 })
  const tt = campos.tempoTensao ?? 2.5, ta = campos.tempoArranca ?? 3
  const cede = P(tt, Math.max(0.2, ta - tt))
  const vai = P(ta, 0.5, Easing.in(Easing.quad))
  const treme = cede * (1 - vai) * Math.sin(T * 55) * 3
  const pontos = RASGO.map(([x, y]) => `${x.toFixed(0)}px ${y.toFixed(0)}px`).join(', ')
  const beira = RASGO.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(0)} ${y.toFixed(0)}`).join(' ')
  const arte = (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
    </AbsoluteFill>
  )
  const texto = P(ta + 0.08, 0.3)

  return (
    <AbsoluteFill style={{ background: '#17100A', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 960, width: 940, top: 380, textAlign: 'center', fontSize: 142, lineHeight: 1.15, fontWeight: 700, color: '#fff', textShadow: contorno(7), opacity: texto }}>
        <div>{campos.linha1}</div>
        <div>{campos.linha2}</div>
      </div>
      <AbsoluteFill style={{ clipPath: `polygon(0px -20px, ${pontos}, 0px 1102px)`, transform: `translateX(${-cede * 4}px)` }}>{arte}</AbsoluteFill>
      {cede > 0 ? <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><path d={beira} fill="none" stroke="#F7EBCF" strokeWidth={4 + cede * 12} strokeLinejoin="round" opacity={cede} /></svg> : null}
      <AbsoluteFill style={{ transform: `translate(${cede * 14 + vai * 1350 + treme}px, ${-vai * 420}px) rotate(${cede * 1.2 + vai * 24}deg)`, transformOrigin: '100% 100%', filter: cede > 0 ? 'drop-shadow(-14px 10px 14px rgba(0,0,0,0.6))' : 'none' }}>
        <AbsoluteFill style={{ clipPath: `polygon(1930px -20px, ${pontos}, 1930px 1102px)` }}>{arte}</AbsoluteFill>
        {cede > 0 ? <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><path d={beira} fill="none" stroke="#FFF6DF" strokeWidth={4 + cede * 9} strokeLinejoin="round" opacity={cede} /></svg> : null}
      </AbsoluteFill>
      {vai > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 16 }, (_, i) => {
            const k = T - ta, [x, y] = RASGO[(i * 2) % 31]
            return <path key={i} d="M -14 -9 L 12 -13 L 16 8 L -8 13 Z" fill="#EAD9AE" opacity={Math.max(0, 1 - k * 0.9)} transform={`translate(${x + (60 + rnd(i) * 460) * k} ${y - 260 * k * rnd(i + 40) + 520 * k * k}) rotate(${k * 380 * (rnd(i + 9) - 0.5)})`} />
          })}
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
