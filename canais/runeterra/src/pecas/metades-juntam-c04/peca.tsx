import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Metades que se juntam',
  descricao: 'As duas metades da arte estão separadas por uma palavra; elas se fecham, espremem a palavra para fora e se encaixam com um clarão na costura. Para rivalidades desfeitas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte com dois lados' },
    palavra: { tipo: 'texto', rotulo: 'Palavra no vão', padrao: '' },
    tempoJunta: { tipo: 'numero', rotulo: 'Metades se fecham em (s)', padrao: 1.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.3 })
  const tj = campos.tempoJunta ?? 1.5
  const abre = P(0, 0.45, Easing.out(Easing.back(1.3)))
  const fecha = P(tj, 0.42, Easing.in(Easing.cubic))
  const vao = Math.max(0, abre * (290 - T * 14) * (1 - fecha))
  const k = T - tj - 0.42
  const bate = k > 0 ? Math.exp(-4 * k) : 0
  const metade = (esq: boolean) => (
    <div style={{ position: 'absolute', left: esq ? 0 : 960, top: 0, width: 960, height: 1080, overflow: 'hidden', transform: `translate(${(esq ? -1 : 1) * vao}px, ${(esq ? -1 : 1) * vao * 0.12}px)` }}>
      <div style={{ position: 'absolute', left: esq ? 0 : -960, top: 0, width: 1920, height: 1080 }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
    </div>
  )
  const espreme = Math.min(1, vao / 235)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${1 + bate * 0.03})` }}>
        {campos.palavra ? <div style={{ position: 'absolute', left: 660, width: 600, top: 470, textAlign: 'center', fontSize: 104, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: Math.min(1, abre * 1.2), transform: `translateY(${-(1 - espreme) * 720}px) scale(${Math.max(0.05, espreme)}, ${1 + (1 - espreme) * 0.9}) rotate(${Math.sin(T * 7) * 1.5}deg)` }}>{campos.palavra}</div> : null}
        {metade(true)}
        {metade(false)}
        {k > 0 ? <div style={{ position: 'absolute', left: 960 - 330, width: 660, top: -100, height: 1280, opacity: Math.min(1, bate + 0.18), background: 'radial-gradient(ellipse 50% 50%, rgba(255,255,255,1) 0%, rgba(214,226,255,0.65) 26%, rgba(255,220,150,0) 72%)' }} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
