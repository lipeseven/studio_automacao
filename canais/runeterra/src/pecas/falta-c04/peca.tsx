import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Lua que falta',
  descricao: 'A lua crescente se descola da arte, balança e cai para fora da tela, deixando um buraco tracejado no quadro. Para a ausência que move a história.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte (proporção 1215x717)' },
    recorte: { tipo: 'texto', rotulo: 'Contorno do pedaço que cai', padrao: 'M 935 40 C 1000 -40 1190 -30 1190 150 C 1190 290 1100 335 1040 325 C 1090 290 1112 220 1112 160 C 1105 80 1030 15 935 40 Z' },
    tempoTreme: { tipo: 'numero', rotulo: 'Pedaço começa a soltar em (s)', padrao: 3 },
    tempoCai: { tipo: 'numero', rotulo: 'Pedaço cai em (s)', padrao: 4 },
    legenda: { tipo: 'texto', rotulo: 'Legenda', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.8 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.1 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const L = 315, A = 140, W = 1290, H = 761
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.1 })
  const tt = campos.tempoTreme ?? 3, tc = campos.tempoCai ?? 4
  const solta = P(tt, 0.5)
  const k = Math.max(0, T - tc)
  const giro = Math.sin((T - tt) * 11) * 2.6 * solta * (1 - P(tc, 0.2)) + k * 75
  const cai = solta * 10 + 2600 * k * k
  const falta = P(tc, 0.35)
  const leg = P(campos.tempoLegenda ?? 3, 0.45, Easing.out(Easing.back(1.4)))

  const camada = (conteudo: React.ReactNode) => (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1215, height: 717, transformOrigin: '0 0', transform: `scale(${W / 1215})` }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>{conteudo}</div>
    </div>
  )
  const arte = (estilo: React.CSSProperties) => <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 0, top: 0, width: 1215, height: 717, objectFit: 'cover', objectPosition: origem, ...estilo }} />

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, overflow: 'hidden', background: '#ddd' }}>
        {camada(<>
          {arte({ filter: `brightness(${1 - falta * 0.28}) saturate(${1 - falta * 0.45})` })}
          {T >= tt ? (
            <svg width={1215} height={717} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <path d={campos.recorte} fill={fundo} stroke={cor} strokeWidth={6} strokeDasharray="18 13" strokeDashoffset={-T * 26} strokeLinejoin="round" />
            </svg>
          ) : null}
        </>)}
      </div>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, boxSizing: 'border-box', border: `5px solid ${cor}` }} />
      {campos.legenda ? <div style={{ position: 'absolute', left: 0, right: 0, top: 922, textAlign: 'center', fontSize: 84, fontWeight: 700, color: cor, opacity: Math.min(1, leg), transform: `translateY(${(1 - leg) * 60}px)` }}>{campos.legenda}</div> : null}
      {T >= tt && cai < 1500 ? (
        <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translate(${k * 70}px, ${cai}px) rotate(${giro}deg)`, transformOrigin: '91% 22%', filter: `drop-shadow(0 0 ${22 * solta}px rgba(150,215,255,0.95))` }}>
          {camada(arte({ clipPath: `path('${campos.recorte}')` }))}
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
