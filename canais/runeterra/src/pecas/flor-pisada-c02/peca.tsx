import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Flor pisada',
  descricao: 'Arte larga que é empurrada para cima por um retrato entre dois exércitos de lanças; uma flor desenhada nasce aos pés dele, é pisada na lama e recebe um círculo à mão. Para o conto em que algo pequeno importa no meio da guerra.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte larga' },
    legenda: { tipo: 'texto', rotulo: 'Legenda da arte larga', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda em (s)', padrao: 0.3 },
    imagem2: { tipo: 'imagem', rotulo: 'Retrato central' },
    tempo2: { tipo: 'numero', rotulo: 'Retrato empurra em (s)', padrao: 4 },
    lado1: { tipo: 'texto', rotulo: 'Exército da esquerda', padrao: '' },
    lado2: { tipo: 'texto', rotulo: 'Exército da direita', padrao: '' },
    tempoLado2: { tipo: 'numero', rotulo: 'Exército da direita em (s)', padrao: 5 },
    tempoFlor: { tipo: 'numero', rotulo: 'Flor nasce em (s)', padrao: 6 },
    tempoPisada: { tipo: 'numero', rotulo: 'Pisada em (s)', padrao: 7 },
    tempoCirculo: { tipo: 'numero', rotulo: 'Círculo à mão em (s)', padrao: 8 },
    ultima: { tipo: 'texto', rotulo: 'Texto ao lado do círculo', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.2 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.1 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Retrato: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Retrato: zoom final', padrao: 1.08 },
    focoX2: { tipo: 'numero', rotulo: 'Retrato: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Retrato: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Retrato: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Retrato: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const forte = Easing.bezier(0.16, 1, 0.3, 1)
const peso = Easing.out(Easing.back(1.3))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const t2 = campos.tempo2 ?? 4, tl2 = campos.tempoLado2 ?? 5, tf = campos.tempoFlor ?? 6, tp = campos.tempoPisada ?? 7, tc = campos.tempoCirculo ?? 8
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre
  const e1 = enquadre(campos, frame, Math.round(t2 * fps), { zoomAte: 1.2, focoY: 0.4 })
  const e2 = enquadre(c2, frame, quadros, { zoomAte: 1.08, focoY: 0.4 }, Math.round(t2 * fps))
  const entra = P(0, 0.42, peso), sobe = P(t2, 0.5, forte)
  const pe = campos.esferaEntra ? P(0, 0.3) : 1
  const pl = P(campos.tempoLegenda ?? 0.3, 0.4, peso)
  const quadro = (src: string, e: { z: number; origem: string }, l: number, t: number, w: number, h: number, dy: number, filho?: React.ReactNode) => (
    <div style={{ position: 'absolute', left: l, top: t, width: w, height: h, transform: `translateY(${dy}px)` }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      {filho}
    </div>
  )
  // lanças dos dois exércitos, avançando sobre o retrato aos trancos
  const lancas = (lado: 1 | -1, t: number) => T < t ? null : (
    <g transform={lado === 1 ? undefined : 'translate(1920 0) scale(-1 1)'} stroke={cor} strokeLinecap="round" strokeLinejoin="round">
      {[430, 510, 590, 670, 750].map((y, i) => {
        const p = P(t + i * 0.06, 0.45, peso)
        const x = -720 + p * 720 + Math.sin(T * 5 + i * 1.9 + lado) * 14 + 26 * P(tf - 0.4, 1.6)
        const ponta = 560 + (i % 2) * 70
        return (
          <g key={y} transform={`translate(${x} ${y}) rotate(${(i - 2) * -1.6})`}>
            <path d={`M -80 0 Q ${ponta / 2} ${i % 2 ? 7 : -7} ${ponta} 0`} strokeWidth={11} fill="none" />
            <path d={`M ${ponta} -17 L ${ponta + 66} 0 L ${ponta} 17 L ${ponta + 12} 0 Z`} fill="#c9ccd8" strokeWidth={5} />
          </g>
        )
      })}
    </g>
  )
  const nasce = P(tf, 0.4, peso)
  const amassa = P(tp, 0.1, Easing.in(Easing.quad))
  const bota = P(tp - 0.14, 0.24, Easing.in(Easing.quad)) * (1 - P(tp + 0.34, 0.5))
  const lama = P(tp + 0.04, 0.35, forte)
  const circ = P(tc, 0.55)
  const pu = P(tc, 0.4, peso)
  const nome = (t: string, x: number, p: number, dx: number) => <div style={{ position: 'absolute', left: x - 300, width: 600, top: 285, textAlign: 'center', fontSize: 88, fontWeight: 700, color: cor, opacity: Math.min(1, p), transform: `translateX(${(1 - p) * dx}px)` }}>{t}</div>
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {lancas(1, t2)}
        {lancas(-1, tl2)}
      </svg>
      {T >= t2 ? nome(campos.lado1 ?? '', 420, P(t2, 0.4, peso), -500) : null}
      {T >= tl2 ? nome(campos.lado2 ?? '', 1500, P(tl2, 0.4, peso), 500) : null}
      {T >= t2 && campos.imagem2 ? quadro(campos.imagem2, e2, 750, 150, 420, 650, (1 - sobe) * 1000) : null}
      {sobe < 1 ? quadro(campos.imagem, e1, 270, 150, 1380, 780, (1 - entra) * 1000 - sobe * 1100,
        <div style={{ position: 'absolute', left: 0, right: 0, top: 796, textAlign: 'center', fontSize: 72, fontWeight: 700, color: cor, opacity: Math.min(1, pl) * (1 - P(t2, 0.4)) }}>{campos.legenda}</div>) : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {T >= tp ? (
          <g fill="#5b4232" stroke={cor} strokeWidth={5}>
            <path transform={`translate(960 1022) scale(${lama} ${lama})`} d="M -190 0 Q -150 -26 -90 -18 Q -20 -34 60 -20 Q 140 -30 186 -2 Q 150 28 60 24 Q -40 34 -110 22 Q -170 24 -190 0 Z" />
            {[-1, -0.55, 0.5, 1].map((d, i) => <circle key={i} cx={960 + d * 230 * lama} cy={1010 - Math.sin(Math.PI * lama) * (70 + i * 14)} r={9 + i * 2} opacity={1 - P(tp + 0.6, 0.5)} />)}
          </g>
        ) : null}
        {T >= tf ? (
          <g transform={`translate(960 1016) rotate(${amassa * 24 + Math.sin(T * 2) * 2 * (1 - amassa)}) scale(${nasce * (1 + amassa * 0.45)} ${nasce * (1 - amassa * 0.68)})`} stroke={cor} strokeWidth={5} strokeLinejoin="round">
            <path d="M 0 0 Q -14 -60 2 -122" fill="none" stroke="#2f7a3d" strokeWidth={10} strokeLinecap="round" />
            <path d="M -5 -44 Q -52 -72 -64 -32 Q -32 -22 -5 -44 Z" fill="#4da35c" />
            {[0, 72, 144, 216, 288].map((r) => <path key={r} transform={`translate(2 -142) rotate(${r + 8})`} d="M 0 0 Q -32 -34 0 -62 Q 32 -34 0 0 Z" fill="#8f7bea" />)}
            <circle cx={2} cy={-142} r={15} fill="#ffd45c" />
          </g>
        ) : null}
        {bota > 0 ? (
          <path transform={`translate(950 ${1000 - (1 - bota) * 1300})`} d="M -70 -420 L 52 -420 L 56 -110 Q 130 -92 150 -40 L 152 4 L -78 4 Z" fill="#2a2a33" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
        ) : null}
        <path d="M 760 1000 C 750 880 1130 860 1172 980 C 1190 1070 830 1086 752 1016 C 738 960 800 920 870 906" pathLength={1} fill="none" stroke={identidade.paleta.destaque ?? '#D62828'} strokeWidth={11} strokeLinecap="round" strokeDasharray={`${circ} 1.1`} opacity={circ > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: 1215, top: 920, fontSize: 80, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: Math.min(1, pu), transform: `translateY(${(1 - pu) * 60}px)` }}>{campos.ultima}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div>
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
