import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Quadro que se reinventa',
  descricao: 'Quadro pequeno e desbotado ganha uma estrela pregada no canto; ela se solta e cai, e então o quadro gira sobre si e volta maior e com toda a cor. Para quem perde a fama antiga e recomeça.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 1.4 },
    tempoEstrela: { tipo: 'numero', rotulo: 'Estrela é pregada em (s)', padrao: 2.4 },
    tempoCai: { tipo: 'numero', rotulo: 'Estrela cai em (s)', padrao: 3.4 },
    tempoGira: { tipo: 'numero', rotulo: 'Quadro gira e cresce em (s)', padrao: 4.2 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; imagem: string; nome?: string; tempoNome?: number; tempoEstrela?: number; tempoCai?: number; tempoGira?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 1240, H = 732, CX = 960, CY = 532

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.5))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const tg = campos.tempoGira ?? 4.2, tc = campos.tempoCai ?? 3.4, te = campos.tempoEstrela ?? 2.4
  const entra = P(0, 0.5), nome = P(campos.tempoNome ?? 1.4, 0.35), prega = P(te, 0.3)
  // Antecipação (encolhe um pouco) e giro completo; o verso é a mesma arte, sem espelhar.
  const antecipa = Math.sin(P(tg - 0.18, 0.36, Easing.linear) * Math.PI) * 0.05
  const giro = P(tg, 0.85, Easing.inOut(Easing.cubic))
  const larguraDoGiro = Math.max(0.02, Math.abs(Math.cos(giro * Math.PI * 2)))
  const escala = 0.76 + 0.24 * P(tg + 0.1, 0.85, Easing.out(Easing.back(1.6))) - antecipa
  const cheia = P(tg + 0.2, 0.45, Easing.inOut(Easing.quad))
  const q = Math.max(0, T - tc)
  const pendura = Math.min(1, q / 0.3) * 55
  const queda = Math.max(0, q - 0.25)
  const raios = P(tg + 0.55, 0.6, Easing.out(Easing.cubic))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {raios > 0 && raios < 1 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2 + 0.1, r = 1 + raios * 0.17 + (i % 3) * 0.02
            const x = CX + Math.cos(a) * 690 * r, y = CY + Math.sin(a) * 430 * r
            return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * 60} y2={y + Math.sin(a) * 60} stroke={cor} strokeWidth={9} strokeLinecap="round" opacity={1 - raios} />
          })}
        </svg>
      ) : null}
      <div style={{ position: 'absolute', left: CX - W / 2, top: CY - H / 2, width: W, height: H, transform: `translateX(${(1 - entra) * 1700}px) scale(${escala * larguraDoGiro}, ${escala})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `saturate(${0.35 + 0.65 * cheia}) brightness(${0.9 + 0.1 * cheia})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      {T >= te && queda < 1.2 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <g transform={`translate(${1412 + queda * 130} ${240 + queda * queda * 1900}) rotate(${-8 + pendura + queda * 160 + Math.sin(T * 5) * 3}) scale(${prega * 1.25})`}>
            <path d="M 2 -92 L 27 -31 L 91 -27 L 42 16 L 58 80 L 0 46 L -56 82 L -41 15 L -92 -25 L -25 -32 Z" fill="#FFD23F" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
          </g>
        </svg>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 916, textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.3, color: cor, opacity: Math.min(1, nome), transform: `translateY(${(1 - nome) * 80}px)` }}>{campos.nome}</div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
