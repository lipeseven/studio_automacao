import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Todos se afastam',
  descricao: 'Figuras encapuzadas cercam o quadro do personagem, que leva golpes cada vez mais fortes; depois elas vão embora para os lados e ele fica só. Para isolamento.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do personagem' },
    temposGolpes: { tipo: 'texto', rotulo: 'Golpes em (s, separados por espaço)', padrao: '1 2 3' },
    tempoAfasta: { tipo: 'numero', rotulo: 'Figuras se afastam em (s)', padrao: 4 },
    legenda: { tipo: 'texto', rotulo: 'Legenda no espaço vazio', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.5 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const L = 460, A = 150, W = 1000, H = 600
const XS = [150, 360, 590, 1330, 1560, 1770]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.5, focoY: 0.3 })
  const golpes = String(campos.temposGolpes ?? '').split(/\s+/).filter(Boolean).map(Number)
  const ta = campos.tempoAfasta ?? 4
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  let desce = 0, giro = 0, tremor = 0
  golpes.forEach((t, i) => {
    const q = P(t, 0.22, Easing.out(Easing.back(2.5)))
    desce += q * (12 + i * 8)
    giro += q * (i % 2 ? -1 : 1) * (2 + i * 1.6)
    if (T > t) tremor += Math.exp(-(T - t) * 8) * (8 + i * 6)
  })
  const so = P(ta + 0.5, 1.1)
  const leg = P(campos.tempoLegenda ?? 5, 0.5, peso)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translate(${Math.sin(T * 70) * tremor}px, ${desce * (1 - so * 0.4)}px) rotate(${giro * (1 - so * 0.5)}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${so * 0.75}) brightness(${1 - so * 0.2})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round">
          {golpes.map((t, i) => {
            const q = P(t, 0.13, Easing.out(Easing.quad))
            if (q <= 0) return null
            const some = 1 - P(t + 0.35, 0.7)
            const d = i % 2 ? caminhoDoTraco([W + 50, 40 + i * 30], [110, H - 60], i + 5, q) : caminhoDoTraco([-50, 60 + i * 40], [W - 90, H - 30], i + 5, q)
            return <g key={i} opacity={some}><path d={d} stroke="#111" strokeWidth={26 + i * 8} /><path d={d} stroke={identidade.paleta.destaque ?? '#D62828'} strokeWidth={14 + i * 6} /></g>
          })}
        </svg>
      </div>
      {campos.legenda ? <div style={{ position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', fontSize: 108, fontWeight: 700, color: cor, opacity: Math.min(1, leg), transform: `translateY(${(1 - leg) * 50}px)` }}>{campos.legenda}</div> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {XS.map((x, i) => {
          const lado = i < 3 ? -1 : 1
          const ordem = i < 3 ? i : 5 - i
          const sobe = P(0.05 + ordem * 0.09, 0.45, peso)
          const sai = P(ta + ordem * 0.16, 1.5, Easing.in(Easing.quad))
          const passo = Math.abs(Math.sin(T * 9 + i)) * 16 * Math.min(1, sai * 8) * (sai < 1 ? 1 : 0)
          const susto = golpes.reduce((s, t) => (T > t ? s + Math.exp(-(T - t) * 5) : s), 0)
          return (
            <g key={i} transform={`translate(${x + lado * (sai * 980 + susto * 14)} ${1090 + (1 - sobe) * 460 - passo}) rotate(${lado * (sai > 0 ? 5 : susto * 5)}) scale(${lado * -1} 1)`} stroke={cor} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
              <path d="M -112 20 Q -118 -150 -62 -205 Q -78 -330 4 -362 Q 82 -330 66 -205 Q 116 -150 112 20 Z" fill="#E9C872" />
              <path d="M -34 -222 Q -40 -306 10 -318 Q 56 -300 50 -222 Q 8 -190 -34 -222 Z" fill="#2B2116" />
              <circle cx={4} cy={-112} r={24} fill="#fff" />
              {Array.from({ length: 8 }, (_, r) => <line key={r} x1={4 + Math.cos(r * 0.785) * 34} y1={-112 + Math.sin(r * 0.785) * 34} x2={4 + Math.cos(r * 0.785) * 46} y2={-112 + Math.sin(r * 0.785) * 46} />)}
            </g>
          )
        })}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
