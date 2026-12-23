import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Dedos que acusam',
  descricao: 'Uma palavra é riscada e mãos desenhadas entram de todas as bordas apontando para o rosto na arte em tela cheia; um carimbo enorme cai com a acusação. Para julgamentos sem defesa.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    alvoX: { tipo: 'numero', rotulo: 'Rosto acusado: X (0 a 1)', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Rosto acusado: Y (0 a 1)', padrao: 0.35 },
    negada: { tipo: 'texto', rotulo: 'Palavra riscada', padrao: '' },
    tempoNegada: { tipo: 'numero', rotulo: 'Palavra entra em (s)', padrao: 0.6 },
    tempoDedos: { tipo: 'numero', rotulo: 'Risco e mãos em (s)', padrao: 1.4 },
    carimbo: { tipo: 'texto', rotulo: 'Carimbo', padrao: '' },
    tempoCarimbo: { tipo: 'numero', rotulo: 'Carimbo cai em (s)', padrao: 2.3 },
    inclinacao: { tipo: 'numero', rotulo: 'Inclinação do carimbo (graus)', padrao: 6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.4 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.7 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.35 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
// Ângulo de onde cada mão vem e a distância em que a ponta do dedo para.
const MAOS = [{ a: 172, d: 330 }, { a: 12, d: 350 }, { a: 212, d: 340 }, { a: 332, d: 330 }, { a: 140, d: 390 }, { a: 42, d: 400 }]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.7))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.7, focoY: 0.35 })
  const td = campos.tempoDedos ?? 1.4, tc = campos.tempoCarimbo ?? 2.3
  const cx = (campos.alvoX ?? 0.5) * 1920, cy = (campos.alvoY ?? 0.35) * 1080
  const neg = P(campos.tempoNegada ?? 0.6, 0.35, peso), sai = P(td + 0.25, 0.65)
  const cai = P(tc, 0.2, Easing.in(Easing.quad))
  const k = T - tc - 0.2
  const abalo = k > 0 ? Math.exp(-7 * k) : 0
  const aperta = P(td, 0.8)

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(T * 71) * 14 * abalo}px, ${Math.cos(T * 63) * 14 * abalo}px) scale(1.02)` }}>
        <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ opacity: aperta, background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(0,0,0,0) 260px, rgba(0,0,0,0.72) 900px)` }} />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          {MAOS.map((m, i) => {
            const q = P(td + i * 0.085, 0.3, peso)
            if (q <= 0) return null
            const rad = (m.a * Math.PI) / 180
            const dist = m.d + (1 - q) * 1300 + Math.sin(T * 9 + i * 2) * 9 - abalo * 26
            const vira = m.a > 90 && m.a < 270 ? 1 : -1
            return (
              <g key={i} transform={`translate(${cx + Math.cos(rad) * dist} ${cy + Math.sin(rad) * dist}) rotate(${m.a + 180}) scale(1 ${vira})`} stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
                <path d="M -270 -78 L -1500 -120 L -1500 130 L -268 86 Q -292 0 -270 -78 Z" fill={i % 2 ? '#F2AE2E' : '#E9C872'} />
                <path d="M -286 -58 Q -210 -72 -140 -48 L -20 -26 Q 6 -18 2 -4 Q -4 10 -26 8 L -128 6 Q -112 22 -126 34 Q -110 50 -130 60 Q -128 78 -160 76 Q -230 82 -284 62 Z" fill="#C99B73" />
                <path d="M -128 6 L -172 4 M -126 34 L -168 32 M -130 60 L -166 56 M -236 -52 Q -190 -26 -204 10" fill="none" strokeWidth={6} />
              </g>
            )
          })}
        </svg>
        {campos.negada ? (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 770, textAlign: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-block', fontSize: 150, lineHeight: 1.15, fontWeight: 700, color: '#fff', textShadow: contorno(8), opacity: Math.min(1, neg) * (1 - sai), transform: `translateY(${(1 - neg) * 80 + sai * 150}px) rotate(${sai * 7}deg)` }}>
              {campos.negada}
              <Rasura progresso={P(td, 0.25)} cor={identidade.paleta.destaque ?? '#D62828'} semente={11} espessura={18} />
            </div>
          </div>
        ) : null}
        {campos.carimbo && cai > 0 ? (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 730, textAlign: 'center' }}>
            <div style={{ display: 'inline-block', padding: '6px 54px 14px', border: '14px solid #fff', outline: '6px solid #111', background: identidade.paleta.destaque ?? '#D62828', fontSize: 210, lineHeight: 1.1, fontWeight: 700, color: '#fff', textShadow: contorno(9), opacity: Math.min(1, cai * 2), transform: `rotate(${campos.inclinacao ?? 6}deg) scale(${2.3 - 1.3 * cai})` }}>{campos.carimbo}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
