import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Palco com placar',
  descricao: 'Arte de um grupo num quadro varrido por fachos de luz de palco; embaixo, um placar cai com números girando e trava nas letras do nome. Para apresentar um grupo cujo nome é uma sigla.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte do grupo' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    letras: { tipo: 'texto', rotulo: 'Letras do placar (separadas por /)', padrao: 'K/D/A' },
    tempoPlacar: { tipo: 'numero', rotulo: 'O placar cai em (s)', padrao: 3.26 },
    tempoTrava: { tipo: 'numero', rotulo: 'As letras travam em (s)', padrao: 3.8 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; imagem: string; letras?: string; tempoPlacar?: number; tempoTrava?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.4))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const letras = (campos.letras ?? 'K/D/A').split('/').filter(Boolean)
  const cai = P(campos.tempoPlacar ?? 3.26, 0.42)
  const trava = campos.tempoTrava ?? 3.8
  // Batida de palco: pulso curto a cada 0,5 s.
  const batida = Math.exp(-(T % 0.5) * 7)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 340, top: 150, width: 1240, height: 698 }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#17132B' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: 'absolute', left: 90 + i * 300, top: -60, width: 220, height: 960, transformOrigin: '50% 0%', transform: `rotate(${Math.sin(T * 1.7 + i * 1.5) * 24}deg)`, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)', background: `linear-gradient(180deg, ${i % 2 ? 'rgba(255,190,250,0.75)' : 'rgba(190,200,255,0.75)'}, rgba(180,120,255,0) 88%)`, mixBlendMode: 'screen', opacity: 0.35 + 0.35 * batida }} />
          ))}
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      </div>
      {cai > 0 ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 866, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, transform: `translateY(${(1 - cai) * 260}px)` }}>
          {letras.map((l, i) => {
            const t = trava + i * 0.13
            const preso = T >= t
            const bate = preso ? Math.exp(-(T - t) * 9) : 0
            return (
              <React.Fragment key={i}>
                {i ? <div style={{ fontSize: 130, fontWeight: 700, lineHeight: 1.2, color: cor }}>/</div> : null}
                <div style={{ position: 'relative', width: 190, height: 180, borderRadius: 16, background: identidade.paleta.apoio ?? '#17132B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 130, fontWeight: 700, lineHeight: 1.3, color: '#fff', transform: `scale(${1 + bate * 0.16})` }}>
                  {preso ? l : (Math.floor(T * 15) + i * 3) % 10}
                  <div style={{ position: 'absolute', left: 0, right: 0, top: 88, height: 4, background: 'rgba(0,0,0,0.45)' }} />
                </div>
              </React.Fragment>
            )
          })}
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
