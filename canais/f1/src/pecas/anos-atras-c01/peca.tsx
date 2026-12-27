import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Anos que voltam',
  descricao: 'Contador de ano que gira para trás sobre a foto em cinza; quando chega ao ano certo, a foto recupera a cor.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    anoDe: { tipo: 'numero', rotulo: 'Ano inicial', padrao: 2026 },
    anoAte: { tipo: 'numero', rotulo: 'Ano final', padrao: 2008 },
    rotulo: { tipo: 'texto', rotulo: 'Rótulo', padrao: '' },
    tempoVolta: { tipo: 'numero', rotulo: 'Ano começa a girar', padrao: 0.7 },
    tempoChega: { tipo: 'numero', rotulo: 'Ano chega', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.25 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.8 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: 0.4 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const H = 290

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.6 })
  const { fundo, texto, destaque } = identidade.paleta
  const de = Math.round(c.anoDe ?? 2026)
  const ate = Math.round(c.anoAte ?? 2008)
  const chega = c.tempoChega ?? 3
  const ano = interpolate(f, [(c.tempoVolta ?? 0.7) * fps, chega * fps], [de, ate], { ...K, easing: Easing.inOut(Easing.cubic) })
  const cor = interpolate(f, [(chega - 0.25) * fps, (chega + 0.5) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
  const entra = interpolate(f, [0, 0.5 * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const base = Math.floor(ano)
  const resto = ano - base // 0 mostra `base`; perto de 1, `base + 1`
  // Cada casa só gira quando o algarismo dela muda entre os dois anos vizinhos.
  const casa = (n: number, i: number) => String(n).padStart(4, '0')[i]
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${1 - cor}) brightness(${0.55 + cor * 0.45})` }} />
      <div style={{ position: 'absolute', left: 90, top: 80, transform: `translateY(${(1 - entra) * -420}px)` }}>
        <div style={{ display: 'flex', gap: 12 }}>
          {[0, 1, 2, 3].map((i) => {
            const a = casa(base, i)
            const b = casa(base + 1, i)
            const y = a === b ? 0 : -resto * H
            return (
              <div key={i} style={{ width: 190, height: H, background: fundo, color: cor > 0.5 ? destaque : texto, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,.4)' }}>
                <div style={{ transform: `translateY(${y}px)`, fontSize: 270, lineHeight: `${H}px`, textAlign: 'center' }}>
                  <div style={{ height: H }}>{a}</div>
                  <div style={{ height: H }}>{b}</div>
                </div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: 16, width: 'max-content', background: texto, color: fundo, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 68, lineHeight: 1.1, padding: '10px 28px', whiteSpace: 'nowrap' }}>{c.rotulo}</div>
      </div>
    </AbsoluteFill>
  )
}
