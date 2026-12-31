import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Plano com etiqueta',
  descricao: 'Arte panorâmica num quadro; embaixo, um item do plano ganha visto à mão e, na palavra, uma etiqueta de loja despenca do canto do quadro e balança. Para planos com intenção de venda.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte panorâmica' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    item: { tipo: 'texto', rotulo: 'Item do plano', padrao: '' },
    tempoItem: { tipo: 'numero', rotulo: 'Item entra em (s)', padrao: 1.5 },
    tempoVisto: { tipo: 'numero', rotulo: 'Visto no item em (s)', padrao: 2.1 },
    etiqueta: { tipo: 'texto', rotulo: 'Texto da etiqueta', padrao: '' },
    tempoEtiqueta: { tipo: 'numero', rotulo: 'Etiqueta cai em (s)', padrao: 3.5 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; imagem: string; item?: string; tempoItem?: number; tempoVisto?: number; etiqueta?: string; tempoEtiqueta?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.3))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const entra = P(0, 0.5), it = P(campos.tempoItem ?? 1.5, 0.35)
  const v = P(campos.tempoVisto ?? 2.1, 0.35, Easing.inOut(Easing.quad))
  const te = campos.tempoEtiqueta ?? 3.5
  const cai = P(te, 0.28, Easing.in(Easing.quad))
  const depois = Math.max(0, T - te - 0.2)
  const balanco = Math.exp(-depois * 1.9) * Math.sin(depois * 8.5) * 24
  const puxao = Math.exp(-depois * 6) * Math.sin(depois * 26) * (depois > 0 ? 9 : 0)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 275, top: 160, width: 1370, height: 580, transform: `translateX(${(1 - entra) * -1750}px) translateY(${puxao}px) rotate(${puxao * 0.09}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <g opacity={Math.min(1, it)} transform={`translate(0 ${(1 - it) * 90})`} fill="none" stroke={cor} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 288 846 L 384 842 L 388 938 L 292 941 Z" />
        </g>
        {v > 0 ? <g fill="none" stroke={cor} strokeWidth={15} strokeLinecap="round"><path d={caminhoDoTraco([302, 886], [334, 926], 4, Math.min(1, v * 2.6))} />{v > 0.38 ? <path d={caminhoDoTraco([334, 926], [424, 806], 9, (v - 0.38) / 0.62)} /> : null}</g> : null}
        {cai > 0 ? (
          <g transform={`translate(1450 ${730 + puxao}) rotate(${balanco})`}>
            <path d={`M 0 0 Q 6 ${40 * cai} 0 ${88 * cai}`} stroke={cor} strokeWidth={6} fill="none" />
            <g transform={`translate(0 ${88 * cai - 20}) scale(${0.4 + 0.6 * cai})`} opacity={Math.min(1, cai * 3)}>
              <path d="M -58 0 L 56 -2 L 172 66 L 170 218 L -170 220 L -172 64 Z" fill="#FFE58A" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
              <circle cx={0} cy={32} r={15} fill="#fff" stroke={cor} strokeWidth={6} />
              <text x={0} y={168} textAnchor="middle" fontSize={112} fontWeight={700} fill={cor}>{campos.etiqueta}</text>
            </g>
          </g>
        ) : null}
      </svg>
      <div style={{ position: 'absolute', left: 450, top: 828, fontSize: 96, fontWeight: 700, lineHeight: 1.3, color: cor, whiteSpace: 'nowrap', opacity: Math.min(1, it), transform: `translateY(${(1 - it) * 90}px)` }}>{campos.item}</div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
