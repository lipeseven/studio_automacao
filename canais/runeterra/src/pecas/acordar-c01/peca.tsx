import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Acordar',
  descricao: 'Arte em tela cheia vista por pálpebras que se abrem: fresta, piscada pesada, foco que volta, com a tela pendendo como quem está no chão e um pulso vermelho de dor nas bordas. Para quem desperta ferido ou volta a si.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.2 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    tempoAbre: { tipo: 'numero', rotulo: 'Olhos começam a abrir em (s)', padrao: 0.5 },
    tempoPisca: { tipo: 'numero', rotulo: 'Piscada e pulso de dor em (s)', padrao: 1.2 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 0 },
    nomeX: { tipo: 'numero', rotulo: 'Nome: X (0 a 1)', padrao: 0.25 },
    nomeY: { tipo: 'numero', rotulo: 'Nome: Y (0 a 1)', padrao: 0.82 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & { imagem: string; tempoAbre?: number; tempoPisca?: number; nome?: string; tempoNome?: number; nomeX?: number; nomeY?: number }
const contorno = (r: number) =>
  Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.5 })
  const a = campos.tempoAbre ?? 0.5
  const b = Math.max(a + 0.4, campos.tempoPisca ?? 1.2)
  const abre = interpolate(T, [0, a, a + 0.35, b, b + 0.14, b + 0.75], [0.1, 0.14, 0.5, 0.42, 0.04, 1.2], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) })
  const lucido = interpolate(T, [a, b + 0.9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
  const dor = T >= b ? Math.exp(-(T - b) * 1.5) * (0.6 + 0.4 * Math.cos((T - b) * 8)) : 0
  const vao = 640 * abre
  const curva = 300 * Math.min(1, abre)
  const pn = campos.nome ? interpolate(T, [campos.tempoNome ?? 0, (campos.tempoNome ?? 0) + 0.45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.3)) }) : 0
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `rotate(${(1 - lucido) * -6}deg) scale(${1 + (1 - lucido) * 0.2})`, filter: `blur(${((1 - lucido) * 13).toFixed(2)}px)` }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: Math.max(0, dor) * 0.75, background: 'radial-gradient(ellipse at center, rgba(160,0,0,0) 45%, rgba(170,8,8,0.9) 100%)' }} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <path d={`M -20 -400 H 1940 V ${540 - vao + curva * 0.5} Q 960 ${540 - vao - curva} -20 ${540 - vao + curva * 0.5} Z`} fill="#050305" />
        <path d={`M -20 1480 H 1940 V ${540 + vao - curva * 0.5} Q 960 ${540 + vao + curva * 0.8} -20 ${540 + vao - curva * 0.5} Z`} fill="#050305" />
      </svg>
      {campos.nome ? <div style={{ position: 'absolute', left: `${(campos.nomeX ?? 0.25) * 100}%`, top: `${(campos.nomeY ?? 0.82) * 100}%`, transform: `translate(-50%, -50%) translateY(${(1 - pn) * 160}px)`, opacity: Math.min(1, pn), fontSize: 140, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(8) }}>{campos.nome}</div> : null}
    </AbsoluteFill>
  )
}
