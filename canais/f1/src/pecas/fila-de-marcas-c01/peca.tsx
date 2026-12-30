import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Fila de marcas contadas',
  descricao: 'Uma marca por ocorrência entra em fila sobre o vídeo real; depois parte delas acende, ou nenhuma, e o número gigante dá o resultado.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    imagem: { tipo: 'imagem', rotulo: 'Foto que entra depois (opcional)', padrao: '' },
    tempoTroca: { tipo: 'numero', rotulo: 'Foto entra', padrao: 4 },
    total: { tipo: 'numero', rotulo: 'Quantas marcas', padrao: 7 },
    acesas: { tipo: 'numero', rotulo: 'Quantas acendem', padrao: 0 },
    rotulo1: { tipo: 'texto', rotulo: 'Texto da contagem', padrao: '' },
    numero: { tipo: 'texto', rotulo: 'Número do resultado', padrao: '' },
    rotulo2: { tipo: 'texto', rotulo: 'Texto do resultado', padrao: '' },
    tempoMarcas: { tipo: 'numero', rotulo: 'Marcas começam', padrao: 0.8 },
    tempoMarcasFim: { tipo: 'numero', rotulo: 'Marcas completas', padrao: 2 },
    tempoNumero: { tipo: 'numero', rotulo: 'Resultado entra', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CLARO = '#F4F1EA'

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const n = Math.max(1, Math.round(c.total ?? 7))
  const acesas = Math.round(c.acesas ?? 0)
  const t0 = c.tempoMarcas ?? 0.8
  const t1 = Math.max(t0 + 0.2, c.tempoMarcasFim ?? 2)
  const tn = c.tempoNumero ?? 3
  const num = p(tn, 0.55)
  const rot = p(t0, 0.5)
  const troca = c.imagem ? p(c.tempoTroca ?? 4, 0.6, Easing.inOut(Easing.cubic)) : 0
  const vao = n > 9 ? 16 : 26
  const larg = (1740 - vao * (n - 1)) / n
  const arte: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  const lente: React.CSSProperties = { position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2, color: CLARO }
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={lente}><Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={arte} /></div>
      {c.imagem ? <AbsoluteFill style={{ opacity: troca, overflow: 'hidden' }}><div style={lente}><Img src={staticFile(c.imagem)} style={{ ...arte, objectFit: 'cover' }} /></div></AbsoluteFill> : null}
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 25%, rgba(10,11,13,.86) 82%)', opacity: rot }} />
      <div style={{ ...dado, position: 'absolute', left: 90, top: 740, fontSize: 80, opacity: rot * (c.rotulo2 ? 1 - p(tn - 0.1, 0.35) : 1) }}>{c.rotulo1}</div>
      <div style={{ position: 'absolute', left: 90, top: 836 - 420, display: 'flex', alignItems: 'flex-end', gap: 34, opacity: num, transform: `translateY(${(1 - num) * 70}px)` }}>
        <div style={{ fontSize: 340, lineHeight: 1.16, height: 394, color: CLARO, textShadow: '0 10px 50px rgba(0,0,0,.5)' }}>{c.numero}</div>
        <div style={{ ...dado, fontSize: 84, paddingBottom: 46 }}>{c.rotulo2}</div>
      </div>
      {Array.from({ length: n }, (_, i) => {
        const k = p(t0 + (n > 1 ? (i / (n - 1)) * (t1 - t0) : 0), 0.35)
        const a = i < acesas ? p(tn + i * 0.09, 0.4) : 0
        return (
          <div key={i} style={{ position: 'absolute', left: 90 + i * (larg + vao), top: 880, width: larg, height: 96, opacity: k, transform: `translateY(${(1 - k) * 50}px)` }}>
            <div style={{ position: 'absolute', inset: 0, background: CLARO, opacity: 0.82 - num * (acesas ? 0.42 : 0.5) }} />
            <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: `${a * 100}%`, background: identidade.paleta.destaque }} />
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
