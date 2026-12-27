import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Peça de volta com etiqueta',
  descricao: 'Desenho técnico discreto ao fundo, em movimento, e a foto real da peça já conhecida que volta para a frente e recebe uma etiqueta presa por um fio.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Desenho técnico (fundo branco)' },
    foto: { tipo: 'imagem', rotulo: 'Foto real da peça' },
    etiqueta: { tipo: 'texto', rotulo: 'Etiqueta', padrao: '' },
    tempoFoto: { tipo: 'numero', rotulo: 'Foto entra', padrao: 1.5 },
    tempoEtiqueta: { tipo: 'numero', rotulo: 'Etiqueta entra', padrao: 3.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.2 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.6 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.2 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: 0.9 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Foto: zoom no começo', padrao: 1.25 },
    zoomAte2: { tipo: 'numero', rotulo: 'Foto: zoom no fim', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Foto: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Foto: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Foto: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Foto: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const a = enquadre(c, f, quadros, { zoomAte: 1.6, focoY: 0.5 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const { fundo, texto, destaque } = identidade.paleta
  const foto = p(c.tempoFoto ?? 1.5, 0.95)
  const fio = p(c.tempoEtiqueta ?? 3.2, 0.3)
  const eti = p((c.tempoEtiqueta ?? 3.2) + 0.15, 0.45)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ mixBlendMode: 'multiply', opacity: 0.75 - foto * 0.45, filter: 'grayscale(1)' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 230, top: 130, width: 1060, height: 820, transform: `translateX(${(1 - foto) * -1500}px) scale(${1.25 - foto * 0.25})`, overflow: 'hidden', boxShadow: '0 45px 100px rgba(0,0,0,.42)' }}>
        <Img src={staticFile(c.foto)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 1180 420 C 1260 330, 1330 330, 1400 470" fill="none" stroke={texto} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - fio} opacity={fio > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: 1360, top: 440, opacity: eti, transform: `translateY(${(1 - eti) * -60}px) rotate(3deg)`, transformOrigin: '40px 30px', background: destaque, color: '#fff', padding: '30px 44px 34px 84px', clipPath: 'polygon(50px 0, 100% 0, 100% 100%, 50px 100%, 0 50%)' }}>
        <div style={{ position: 'absolute', left: 36, top: '50%', width: 24, height: 24, marginTop: -12, borderRadius: 12, background: fundo }} />
        <div style={{ fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 92, lineHeight: 1.05, whiteSpace: 'nowrap' }}>{c.etiqueta}</div>
      </div>
    </AbsoluteFill>
  )
}
