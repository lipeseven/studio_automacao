import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Cortina da diva',
  descricao: 'Arte em tela cheia sob um refletor; a cortina do palco fecha e deixa só o rosto numa fresta, a onda da música toca por cima, leva um X à mão e a cortina bate de vez. Para quem abandona o palco.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 0.46 },
    tempoLuz: { tipo: 'numero', rotulo: 'Refletor acende em (s)', padrao: 1.16 },
    tempoCortina: { tipo: 'numero', rotulo: 'Cortina fecha até a fresta em (s)', padrao: 2.4 },
    tempoMusica: { tipo: 'numero', rotulo: 'Música toca em (s)', padrao: 3.6 },
    tempoX: { tipo: 'numero', rotulo: 'X na música em (s)', padrao: 4.86 },
    tempoFecha: { tipo: 'numero', rotulo: 'Cortina bate de vez em (s)', padrao: 5.4 },
    fresta: { tipo: 'numero', rotulo: 'Largura da fresta (px)', padrao: 400 },
    corCortina: { tipo: 'cor', rotulo: 'Cor da cortina', padrao: '#5A1240' },
  },
}

type Campos = CamposEnquadre & { imagem: string; nome?: string; tempoNome?: number; tempoLuz?: number; tempoCortina?: number; tempoMusica?: number; tempoX?: number; tempoFecha?: number; fresta?: number; corCortina?: string }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * 8).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * 8).toFixed(1)}px 0 #000`).join(', ')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const tc = campos.tempoCortina ?? 2.4, tm = campos.tempoMusica ?? 3.6, tx = campos.tempoX ?? 4.86, tf = campos.tempoFecha ?? 5.4
  const nome = P(campos.tempoNome ?? 0.46, 0.35), sai = P(tc - 0.1, 0.7, Easing.inOut(Easing.cubic)), luz = P(campos.tempoLuz ?? 1.16, 0.25)
  const fresta = (campos.fresta ?? 400) / 2
  const fecha = P(tc, 0.85, Easing.inOut(Easing.cubic)), bate = P(tf, 0.22, Easing.in(Easing.quad))
  const borda = 1010 - fecha * (1010 - fresta) - bate * (fresta + 14) // distância do meio da tela até a cortina
  const tranco = T > tf + 0.22 ? Math.exp(-(T - tf - 0.22) * 7) * Math.sin((T - tf) * 34) * 12 : 0
  const onda = P(tm, 0.3) * (1 - P(tx, 0.18)), some = P(tf - 0.05, 0.3)
  const x1 = P(tx, 0.16, Easing.linear), x2 = P(tx + 0.18, 0.16, Easing.linear)
  const cor = campos.corCortina ?? '#5A1240'
  const pontos = Array.from({ length: 121 }, (_, i) => {
    const u = i / 120
    return `${(u * 1920).toFixed(0)},${(890 + onda * 95 * Math.sin(u * Math.PI) * Math.sin(u * 70 - T * 17) * (0.55 + 0.45 * Math.sin(u * 23 + T * 6))).toFixed(1)}`
  }).join(' ')
  const cortina = (lado: -1 | 1) => (
    <div style={{ position: 'absolute', top: -20, height: 1120, width: 1030, left: lado < 0 ? 960 - borda - 1030 + tranco : 960 + borda + tranco, backgroundColor: cor, backgroundImage: `repeating-linear-gradient(90deg, rgba(0,0,0,0.55) 0px, rgba(255,255,255,0.13) ${46 + Math.sin(T * 2) * 4}px, rgba(0,0,0,0.1) 80px, rgba(0,0,0,0.55) 118px)`, boxShadow: '0 0 50px rgba(0,0,0,0.8)' }} />
  )
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <div style={{ position: 'absolute', left: 460, top: -80, width: 1000, height: 1200, clipPath: 'polygon(44% 0, 56% 0, 88% 100%, 12% 100%)', background: 'linear-gradient(180deg, rgba(255,225,250,0.6), rgba(255,160,230,0.1) 85%)', mixBlendMode: 'screen', opacity: luz * (0.75 + 0.1 * Math.sin(T * 6)), transform: `rotate(${(1 - luz) * 16}deg)`, transformOrigin: '50% 0' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', fontSize: 130, fontWeight: 700, lineHeight: 1.3, color: '#fff', textShadow: contorno, opacity: nome * (1 - sai), transform: `translateY(${(1 - nome) * 90 + sai * 60}px)` }}>{campos.nome}</div>
      {cortina(-1)}
      {cortina(1)}
      {T >= tm ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} opacity={(1 - some) * P(tm, 0.2)} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={pontos} stroke="#000" strokeWidth={26} />
          <polyline points={pontos} stroke="#fff" strokeWidth={12} />
          {[{ w: 40, c: '#000' }, { w: 26, c: identidade.paleta.destaque ?? '#E3172D' }].map((k) => (
            <g key={k.w} stroke={k.c} strokeWidth={k.w}>
              {x1 > 0 ? <path d={caminhoDoTraco([850, 775], [1078, 1002], 5, x1)} /> : null}
              {x2 > 0 ? <path d={caminhoDoTraco([1070, 782], [842, 994], 12, x2)} /> : null}
            </g>
          ))}
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
