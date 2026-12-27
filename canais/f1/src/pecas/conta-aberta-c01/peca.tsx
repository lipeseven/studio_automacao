import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Conta que não cabe',
  descricao: 'Foto em painel à direita e, à esquerda, três fatos somados que se espremem dentro de um espaço tracejado pequeno demais.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    item1: { tipo: 'texto', rotulo: 'Fato 1', padrao: '' },
    item2: { tipo: 'texto', rotulo: 'Fato 2', padrao: '' },
    item3: { tipo: 'texto', rotulo: 'Fato 3', padrao: '' },
    espaco: { tipo: 'texto', rotulo: 'Nome do espaço', padrao: '2026' },
    tempoCabe: { tipo: 'numero', rotulo: 'Fatos se espremem', padrao: 0.9 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 1 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.15, focoY: 0.4 })
  const { fundo, texto, destaque } = identidade.paleta
  const cabe = p(c.tempoCabe ?? 0.9, 0.7, Easing.inOut(Easing.cubic))
  const itens = [c.item1, c.item2, c.item3].filter(Boolean)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 1050, top: 0, width: 870, height: 1080, overflow: 'hidden', boxShadow: '-30px 0 70px rgba(0,0,0,.35)' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      <svg width={1050} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: cabe }}>
        <rect x={265} y={330} width={520} height={420} fill="none" stroke={texto} strokeWidth={4} strokeLinecap="round" strokeDasharray="16 14" opacity={0.75} />
      </svg>
      <div style={{ position: 'absolute', left: 265, top: 770, width: 520, textAlign: 'center', fontSize: 130, lineHeight: 1, color: texto, opacity: cabe }}>{c.espaco}</div>
      {itens.map((t: string, i: number) => {
        const q = p(-0.1 + i * 0.16, 0.45)
        const solto = 190 + i * 250
        const junto = 372 + i * 122
        return (
          <div key={i} style={{ position: 'absolute', left: 525, top: solto + (junto - solto) * cabe, transform: `translate(calc(-50% + ${(1 - q) * -500}px), 0) scale(${1 - cabe * 0.12}) rotate(${cabe * [-3, 2, -2][i]}deg)`, opacity: q, background: i === 2 ? destaque : texto, color: '#fff', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 88, lineHeight: 1.1, padding: '16px 36px', whiteSpace: 'nowrap', boxShadow: '0 16px 36px rgba(0,0,0,.25)' }}>{t}</div>
        )
      })}
    </AbsoluteFill>
  )
}
