import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Anos mudos',
  descricao: 'Capa de disco ao lado de barras de som que tocam e desabam até virar uma linha reta; sobre a linha muda, os anos giram um a um enquanto a capa perde a cor. Para hiatos e silêncios longos.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Capa do disco' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    tempoSilencio: { tipo: 'numero', rotulo: 'O som desaba em (s)', padrao: 0.9 },
    tempoDestaque: { tipo: 'numero', rotulo: 'A capa dá um passo à frente em (s)', padrao: 2.3 },
    anoDe: { tipo: 'numero', rotulo: 'Primeiro ano', padrao: 2020 },
    anoAte: { tipo: 'numero', rotulo: 'Último ano', padrao: 2026 },
    tempoAno: { tipo: 'numero', rotulo: 'Primeiro ano entra em (s)', padrao: 3.5 },
    tempoConta: { tipo: 'numero', rotulo: 'Os anos começam a girar em (s)', padrao: 4.5 },
    tempoFim: { tipo: 'numero', rotulo: 'Chega ao último ano em (s)', padrao: 6 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; imagem: string; tempoSilencio?: number; tempoDestaque?: number; anoDe?: number; anoAte?: number; tempoAno?: number; tempoConta?: number; tempoFim?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CORES = ['#3E7BD6', '#8B5CF6', '#D94FA6']
const BASE = 610, X = 1010, LARG = 780

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.3))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const ts = campos.tempoSilencio ?? 0.9, tc = campos.tempoConta ?? 4.5, tf = Math.max(tc + 0.2, campos.tempoFim ?? 6)
  const de = Math.round(campos.anoDe ?? 2020), n = Math.max(1, Math.round((campos.anoAte ?? 2026) - de))
  const entra = P(0, 0.45), passo = P(campos.tempoDestaque ?? 2.3, 0.5), ano = P(campos.tempoAno ?? 3.5, 0.4)
  const cinza = P(tc, tf - tc, Easing.linear)
  // Cada ano gira e assenta antes do próximo.
  const bruto = interpolate(T, [tc, tf], [0, n], lim), inteiro = Math.min(n, Math.floor(bruto))
  const giro = inteiro >= n ? n : inteiro + Easing.inOut(Easing.cubic)(Math.min(1, (bruto - inteiro) / 0.75))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 190, top: 215, width: 700, height: 700, transform: `translateY(${(1 - entra) * 950}px) rotate(${-3 + passo * 3 - cinza * 2.5}deg) scale(${0.92 + passo * 0.1 - cinza * 0.05})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 8, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.22})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 8 }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {Array.from({ length: 13 }, (_, i) => {
          const cai = P(ts + i * 0.03, 0.4, Easing.in(Easing.cubic))
          const alt = (110 + 150 * Math.abs(Math.sin(T * (5 + (i % 4)) + i * 1.7)) * (0.6 + 0.4 * Math.sin(i * 2.3))) * P(0.05, 0.35) * (1 - cai)
          return alt > 1 ? <rect key={i} x={X + i * 60} y={BASE - alt} width={42} height={alt} rx={8} fill={CORES[i % 3]} /> : null
        })}
        <path d={`M ${X - 14} ${BASE + 2} Q ${X + 260} ${BASE - 5} ${X + 420} ${BASE + 3} T ${X + LARG + 10} ${BASE}`} stroke={cor} strokeWidth={10} strokeLinecap="round" fill="none" />
        {Array.from({ length: n }, (_, i) => {
          const p = Math.max(0, Math.min(1, giro - i))
          const x = X + ((i + 0.5) / n) * LARG
          return p > 0 ? <path key={i} d={`M ${x + 4} ${BASE - 44 * p} Q ${x - 5} ${BASE} ${x + (i % 2 ? 5 : -4)} ${BASE + 44 * p}`} stroke={cor} strokeWidth={11} strokeLinecap="round" fill="none" /> : null
        })}
      </svg>
      <div style={{ position: 'absolute', left: X, width: LARG, top: 670, height: 270, overflow: 'hidden', opacity: Math.min(1, ano), transform: `translateY(${(1 - ano) * 80}px)` }}>
        {Array.from({ length: n + 1 }, (_, i) => Math.abs(i - giro) < 1 ? (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: (i - giro) * 270, height: 270, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 190, fontWeight: 700, lineHeight: 1.3, color: cor }}>{de + i}</div>
        ) : null)}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
