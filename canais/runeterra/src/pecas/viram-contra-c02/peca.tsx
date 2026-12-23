import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Viram contra',
  descricao: 'Duas espadas desenhadas se chocam sob a arte, param e giram juntas para apontar para ela. Para inimigos que se unem contra um terceiro.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte (o alvo no centro)' },
    lado1: { tipo: 'texto', rotulo: 'Nome da esquerda', padrao: '' },
    lado2: { tipo: 'texto', rotulo: 'Nome da direita', padrao: '' },
    tempoPara: { tipo: 'numero', rotulo: 'Espadas param em (s)', padrao: 1.8 },
    tempoVira: { tipo: 'numero', rotulo: 'Espadas viram em (s)', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.25 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const peso = Easing.out(Easing.back(1.5))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = peso) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.25, focoY: 0.3 })
  const tp = campos.tempoPara ?? 1.8, tv = campos.tempoVira ?? 3
  const entra = P(0, 0.42), chega = P(0.1, 0.4)
  const luta = 1 - P(tp, 0.3, Easing.inOut(Easing.quad))
  const golpe = Math.abs(Math.sin(T * 6.4)) // 1 = afastadas, 0 = choque
  const vira = P(tv, 0.42)
  const investe = P(tv + 0.35, 0.3) * 60
  const faisca = luta * Math.max(0, 1 - golpe * 4) * (T > 0.45 ? 1 : 0)
  const espada = (lado: 1 | -1) => {
    const ang = -4 - 18 * golpe * luta - 9 * (1 - luta) * (1 - vira) + (-31 + 0) * vira
    const x = 285 - (1 - chega) * 800 + investe * 0.85, y = 930 - investe * 0.5
    return (
      <g transform={lado === 1 ? undefined : 'translate(1920 0) scale(-1 1)'}>
        <g transform={`translate(${x} ${y}) rotate(${ang})`} stroke={cor} strokeWidth={7} strokeLinejoin="round">
          <path d="M 30 -21 L 590 -15 L 668 1 L 588 18 L 30 23 Z" fill={lado === 1 ? '#dfe3f2' : '#8d8790'} />
          <path d="M 60 2 L 560 2" stroke="#6d7080" strokeWidth={5} />
          <path d="M 12 -74 Q 34 -70 32 0 Q 36 66 14 76 L -4 70 Q 10 0 -6 -70 Z" fill={lado === 1 ? '#d8b24a' : '#4a4149'} />
          <path d="M -4 -15 L -116 -13 L -116 15 L -4 16 Z" fill={lado === 1 ? (identidade.paleta.apoio ?? '#1B1F4B') : '#2a1d20'} />
          <circle cx={-134} cy={1} r={24} fill={lado === 1 ? '#d8b24a' : '#4a4149'} />
        </g>
      </g>
    )
  }
  const nome = (t: string, l: number) => <div style={{ position: 'absolute', left: l, width: 520, top: 975, textAlign: 'center', fontSize: 66, lineHeight: 1.2, fontWeight: 700, color: cor, opacity: Math.min(1, chega) }}>{t}</div>
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 500, top: 150, width: 920, height: 620, transform: `translateY(${(1 - entra) * -900}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {espada(1)}
        {espada(-1)}
        {faisca > 0 ? (
          <g transform="translate(960 885)" stroke={cor} strokeWidth={8} strokeLinecap="round" opacity={faisca}>
            {[-80, -45, -15, 20, 55, 85].map((r, i) => <path key={i} transform={`rotate(${r})`} d={`M 0 -36 L ${i % 2 ? 5 : -4} ${-82 - (i % 3) * 14}`} />)}
          </g>
        ) : null}
      </svg>
      {nome(campos.lado1 ?? '', 60)}
      {nome(campos.lado2 ?? '', 1340)}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
