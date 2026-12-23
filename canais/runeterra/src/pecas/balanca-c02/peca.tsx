import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Balança',
  descricao: 'Balança desenhada à mão que pende conforme os pesos (palavras) caem nos pratos na fala, ao lado da arte num quadro. Para comparar o que pesa mais em alguém.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    peso1: { tipo: 'texto', rotulo: 'Peso do prato esquerdo', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Peso esquerdo cai em (s)', padrao: 0.3 },
    peso2: { tipo: 'texto', rotulo: 'Primeiro peso do prato direito', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Primeiro peso direito cai em (s)', padrao: 2 },
    peso3: { tipo: 'texto', rotulo: 'Segundo peso do prato direito', padrao: '' },
    tempo3: { tipo: 'numero', rotulo: 'Segundo peso direito cai em (s)', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CX = 530, CY = 400, BRACO = 310, CORDA = 280
const mola = (k: number) => (k <= 0 ? 0 : 1 - Math.exp(-5 * k) * Math.cos(10 * k))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const ts = [campos.tempo1 ?? 0.3, campos.tempo2 ?? 2, campos.tempo3 ?? 3] as number[]
  const QUEDA = 0.24 // o peso toca o prato no instante da palavra + QUEDA, e só então a balança reage
  const graus = -12 * mola(T - ts[0] - QUEDA) + 15 * mola(T - ts[1] - QUEDA) + 11 * mola(T - ts[2] - QUEDA) + Math.sin(T * 1.7) * 0.6
  const a = (graus * Math.PI) / 180
  const esq = { x: CX - BRACO * Math.cos(a), y: CY - BRACO * Math.sin(a) }
  const dir = { x: CX + BRACO * Math.cos(a), y: CY + BRACO * Math.sin(a) }
  const cai = (t: number) => (1 - interpolate(T, [t, t + QUEDA], [0, 1], { ...lim, easing: Easing.in(Easing.quad) })) * -1000
  const entra = interpolate(T, [0, 0.42], [0, 1], { ...lim, easing: Easing.out(Easing.back(1.3)) })

  const pedra = (texto: string, x: number, base: number, t: number, i: number) =>
    texto && T >= t ? (
      <div key={i} style={{ position: 'absolute', left: x - 160, top: base - 118, width: 320, height: 118, transform: `translateY(${cai(t)}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={320} height={118} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d={i % 2 ? 'M 14 116 Q 2 62 20 12 Q 150 -4 298 8 Q 322 58 308 116 Q 160 120 14 116 Z' : 'M 8 116 Q 10 50 30 6 Q 170 4 304 14 Q 312 70 312 116 Q 150 119 8 116 Z'} fill={fundo} stroke={cor} strokeWidth={6} strokeLinejoin="round" />
        </svg>
        <div style={{ position: 'relative', fontSize: 40, lineHeight: 1.1, fontWeight: 700, color: cor, textAlign: 'center', padding: '0 26px' }}>{texto}</div>
      </div>
    ) : null
  const prato = (p: { x: number; y: number }, k: number) => (
    <g key={k} fill="none" stroke={cor} strokeWidth={6} strokeLinecap="round">
      <path d={`M ${p.x} ${p.y} L ${p.x - 178} ${p.y + CORDA} M ${p.x} ${p.y} L ${p.x + 178} ${p.y + CORDA}`} strokeWidth={4} />
      <path d={`M ${p.x - 192} ${p.y + CORDA} Q ${p.x} ${p.y + CORDA + 8} ${p.x + 192} ${p.y + CORDA - 2} Q ${p.x} ${p.y + CORDA + 78} ${p.x - 192} ${p.y + CORDA}`} fill={fundo} />
    </g>
  )

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 1090, top: 160, width: 750, height: 820, transform: `translateY(${(1 - entra) * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 900}px)` }}>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g fill="none" stroke={cor} strokeLinecap="round">
            <path d={caminhoDoTraco([CX, CY], [CX, 1000], 7, 1)} strokeWidth={14} />
            <path d={caminhoDoTraco([CX - 130, 1004], [CX + 130, 1004], 9, 1)} strokeWidth={16} />
            <path d={`M ${esq.x} ${esq.y} Q ${CX} ${CY - 14} ${dir.x} ${dir.y}`} strokeWidth={13} />
          </g>
          {prato(esq, 0)}
          {prato(dir, 1)}
          <circle cx={CX} cy={CY - 6} r={17} fill={cor} />
        </svg>
        {pedra(campos.peso1, esq.x, esq.y + CORDA + 3, ts[0], 1)}
        {pedra(campos.peso2, dir.x, dir.y + CORDA + 3, ts[1], 2)}
        {pedra(campos.peso3, dir.x, dir.y + CORDA - 115, ts[2], 3)}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
