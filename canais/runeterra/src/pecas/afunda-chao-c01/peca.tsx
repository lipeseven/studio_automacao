import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Afunda no chão',
  descricao: 'O quadro do personagem está de pé no chão, ao lado do lugar de onde veio; essa palavra é derrubada, o chão sobe e o quadro vai parar debaixo da terra, enquanto lá em cima uma placa foge aos pulos. Para quem é underground ou fica fora do circuito.',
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
    origem: { tipo: 'texto', rotulo: 'De onde veio', padrao: '' },
    tempoOrigem: { tipo: 'numero', rotulo: 'Origem entra em (s)', padrao: 0.9 },
    tempoLarga: { tipo: 'numero', rotulo: 'Origem é derrubada em (s)', padrao: 1.56 },
    fundo: { tipo: 'texto', rotulo: 'Palavra debaixo da terra', padrao: '' },
    tempoAfunda: { tipo: 'numero', rotulo: 'Afunda em (s)', padrao: 3.3 },
    placa: { tipo: 'texto', rotulo: 'Placa lá em cima', padrao: '' },
    tempoPlaca: { tipo: 'numero', rotulo: 'Placa aparece em (s)', padrao: 4 },
    tempoFoge: { tipo: 'numero', rotulo: 'Placa foge em (s)', padrao: 5 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; imagem: string; origem?: string; tempoOrigem?: number; tempoLarga?: number; fundo?: string; tempoAfunda?: number; placa?: string; tempoPlaca?: number; tempoFoge?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 5.1) * 43758.5453; return x - Math.floor(x) }
const W = 700, H = 540

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.4))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const ta = campos.tempoAfunda ?? 3.3, tl = campos.tempoLarga ?? 1.56, tf = campos.tempoFoge ?? 5
  const entra = P(0, 0.45), a = P(ta, 0.75, Easing.inOut(Easing.cubic))
  const chao = 900 - 470 * a
  const topo = 900 - H + 6 + 124 * a
  const treme = T > ta && a < 1 ? Math.sin(T * 60) * 6 * Math.sin(a * Math.PI) : 0
  // Empurrão: o quadro se inclina para a palavra e ela tomba para fora.
  const empurra = Math.sin(P(tl, 0.4, Easing.linear) * Math.PI)
  const o = P(campos.tempoOrigem ?? 0.9, 0.35), tomba = P(tl + 0.14, 0.85, Easing.in(Easing.quad))
  const f = P(ta + 0.3, 0.45), pl = P(campos.tempoPlaca ?? 4, 0.4), foge = Math.max(0, T - tf)
  const pulo = Math.abs(Math.sin(foge * 11)) * 60
  const borda = Array.from({ length: 33 }, (_, i) => `L ${i * 60} ${(chao + (rnd(i) - 0.5) * 12).toFixed(1)}`).join(' ')
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 90, width: 480, top: 735, textAlign: 'center', fontSize: 130, fontWeight: 700, lineHeight: 1.25, color: cor, opacity: Math.min(1, o), transform: `translate(${-tomba * 760}px, ${(1 - o) * 90 + tomba * 60}px) rotate(${-tomba * 100}deg)` }}>{campos.origem}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {pl > 0 ? (
          <g transform={`translate(${1500 + foge * foge * 900 + foge * 160} ${chao + (1 - pl) * 280 - (foge > 0 ? pulo : 0)}) rotate(${foge > 0 ? Math.sin(foge * 22) * 8 : 0})`} stroke={cor} strokeWidth={7} strokeLinejoin="round">
            <path d="M -14 6 L -12 -120 L 14 -121 L 15 6 Z" fill="#B98A5A" />
            <path d="M -248 -238 L 246 -244 L 250 -112 L -244 -106 Z" fill="#fff" />
            <text x={0} y={-145} textAnchor="middle" fontSize={84} fontWeight={700} fill={cor} stroke="none">{campos.placa}</text>
          </g>
        ) : null}
        <path d={`M 0 ${chao} ${borda} L 1920 1100 L 0 1100 Z`} fill="#3B2A26" stroke={cor} strokeWidth={9} strokeLinejoin="round" />
        {Array.from({ length: 26 }, (_, i) => {
          const y = chao + 50 + rnd(i + 30) * 560
          return <ellipse key={i} cx={rnd(i + 60) * 1920} cy={y} rx={12 + rnd(i) * 26} ry={8 + rnd(i + 5) * 13} fill="#5A443C" transform={`rotate(${rnd(i) * 40 - 20} ${rnd(i + 60) * 1920} ${y})`} />
        })}
      </svg>
      <div style={{ position: 'absolute', left: 960 - W / 2 + treme, top: topo, width: W, height: H, transform: `translateY(${(1 - entra) * -980}px) translateX(${-empurra * 90}px) rotate(${-empurra * 7}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <div style={{ position: 'absolute', left: 30, width: 560, top: 700, textAlign: 'center', fontSize: 88, fontWeight: 700, lineHeight: 1.3, color: '#fff', opacity: Math.min(1, f), transform: `translateY(${(1 - f) * -90}px)` }}>{campos.fundo}</div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
