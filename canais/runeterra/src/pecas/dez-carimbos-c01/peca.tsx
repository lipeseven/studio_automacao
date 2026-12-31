import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Carimbos que dançam',
  descricao: 'Vídeo num quadro; carimbos numerados batem em volta dele, um por lugar, e depois quadro e carimbos balançam juntos em onda, como coreografia. Para quem viajou muito e dança.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 0.26 },
    quantidade: { tipo: 'numero', rotulo: 'Quantos carimbos (até 10)', padrao: 10 },
    tempoCarimbos: { tipo: 'numero', rotulo: 'Carimbos começam em (s)', padrao: 2.2 },
    tempoDanca: { tipo: 'numero', rotulo: 'A dança começa em (s)', padrao: 3.3 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; video: string; videoInicio?: number; nome?: string; tempoNome?: number; quantidade?: number; tempoCarimbos?: number; tempoDanca?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CORES = ['#5B2A9D', '#B0186E', '#1F5FA8']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.3))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.5 })
  const td = campos.tempoDanca ?? 3.3, tk = campos.tempoCarimbos ?? 2.2
  const danca = P(td, 0.35, Easing.inOut(Easing.quad)), fase = (T - td) * 8.4
  const entra = P(0, 0.5), nome = P(campos.tempoNome ?? 0.26, 0.4)
  const n = Math.max(0, Math.min(10, Math.round(campos.quantidade ?? 10)))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 400, top: 180, width: 1120, height: 660, transform: `translate(${Math.sin(fase) * 16 * danca}px, ${(1 - entra) * -920 - Math.abs(Math.sin(fase)) * 20 * danca}px) rotate(${Math.sin(fase) * 1.7 * danca}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
          <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
            <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {Array.from({ length: n }, (_, i) => {
          const t = tk + i * 0.075
          if (T < t) return null
          const p = P(t, 0.16, Easing.in(Easing.quad))
          const lado = i % 2, linha = Math.floor(i / 2)
          const x = (lado ? 1630 : 130) + (linha % 2 ? 0 : 150), y = 330 + linha * 152
          const passo = Math.sin(fase - linha * 0.8 + lado * Math.PI) * danca
          const c = CORES[i % 3]
          return (
            <g key={i} transform={`translate(${x + passo * 16} ${y - Math.abs(passo) * 26}) rotate(${((i * 37) % 30) - 15 + passo * 12}) scale(${2.4 - 1.4 * p})`} opacity={p}>
              <path d="M 2 -70 C 44 -71 72 -38 70 2 C 71 42 38 71 -2 70 C -42 71 -71 40 -70 -1 C -70 -42 -40 -69 6 -71" fill="#fff" stroke={c} strokeWidth={8} strokeLinecap="round" />
              <circle r={54} fill="none" stroke={c} strokeWidth={4} strokeDasharray="11 7" />
              <text y={25} textAnchor="middle" fontSize={70} fontWeight={700} fill={c}>{i + 1}</text>
            </g>
          )
        })}
      </svg>
      <div style={{ position: 'absolute', left: 400, width: 1120, top: 880, textAlign: 'center', fontSize: 104, fontWeight: 700, lineHeight: 1.3, color: cor, opacity: Math.min(1, nome), transform: `translateY(${(1 - nome) * 90}px)` }}>{campos.nome}</div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
