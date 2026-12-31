import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Virtual ao lado do real',
  descricao: 'Vídeo limpo num quadro da página; embaixo, um termo vazado, só de contorno, que oscila como holograma, e outro cheio que cai com peso ao lado dele. Para o encontro do virtual com o real.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    largura: { tipo: 'numero', rotulo: 'Largura do quadro (px)', padrao: 1050 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    virtual: { tipo: 'texto', rotulo: 'Termo virtual (vazado)', padrao: '' },
    tempoVirtual: { tipo: 'numero', rotulo: 'Termo virtual em (s)', padrao: 3.2 },
    real: { tipo: 'texto', rotulo: 'Termo real (cheio)', padrao: '' },
    tempoReal: { tipo: 'numero', rotulo: 'Termo real cai em (s)', padrao: 5.8 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; video: string; videoInicio?: number; largura?: number; virtual?: string; tempoVirtual?: number; real?: string; tempoReal?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.2))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const w = campos.largura ?? 1050, sobe = P(0, 0.55)
  const tv = campos.tempoVirtual ?? 3.2, tr = campos.tempoReal ?? 5.8
  const pv = P(tv, 0.6, Easing.out(Easing.cubic)), pr = P(tr, 0.3, Easing.in(Easing.quad))
  const baque = T > tr + 0.3 ? Math.exp(-(T - tr - 0.3) * 8) : 0
  const texto: React.CSSProperties = { fontSize: 88, fontWeight: 700, lineHeight: 1.35, whiteSpace: 'nowrap' }
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 960 - w / 2, top: 150, width: w, height: 720, transform: `translateY(${(1 - sobe) * 980 - baque * 10}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
          <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
            <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 900, display: 'flex', justifyContent: 'center', gap: 34 }}>
        <div style={{ ...texto, color: '#fff', WebkitTextStroke: `4px ${cor}`, opacity: pv * (0.86 + 0.14 * Math.sin(T * 7)), transform: `translateY(${Math.sin(T * 2.6) * 6}px) skewX(${(1 - pv) * -30}deg)` }}>{campos.virtual}</div>
        <div style={{ ...texto, color: cor, opacity: Math.min(1, pr * 3) }}>+</div>
        <div style={{ ...texto, color: cor, opacity: Math.min(1, pr * 3), transform: `translateY(${(1 - pr) * -240}px) scale(${1 + baque * 0.06}, ${1 - baque * 0.14})`, transformOrigin: '50% 85%' }}>{campos.real}</div>
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: P(0, 0.25, Easing.linear) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: P(0, 0.25, Easing.linear) }} /> : null}
    </AbsoluteFill>
  )
}
