import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Chuva de regulamento',
  descricao: 'Arte em tela cheia sobre a qual chovem folhas de regulamento que se empilham à esquerda; a última recebe um carimbo grande. Para burocracia, regras e fama ruim, em tom irônico.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    cabecalho: { tipo: 'texto', rotulo: 'Título das folhas', padrao: 'REGULAMENTO' },
    tempoFolhas: { tipo: 'numero', rotulo: 'Folhas começam a cair em (s)', padrao: 0.2 },
    tempoUltima: { tipo: 'numero', rotulo: 'Última folha cai em (s)', padrao: 1.3 },
    carimbo: { tipo: 'texto', rotulo: 'Carimbo', padrao: '' },
    tempoCarimbo: { tipo: 'numero', rotulo: 'Carimbo bate em (s)', padrao: 3 },
    inclinacao: { tipo: 'numero', rotulo: 'Inclinação do carimbo (graus)', padrao: -11 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const FOLHAS = [[150, 520, -14], [470, 600, 11], [40, 330, 7], [380, 380, -7], [230, 640, 16], [90, 480, -5], [330, 500, 9]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.3 })
  const tf = campos.tempoFolhas ?? 0.2, tu = campos.tempoUltima ?? 1.3, tc = campos.tempoCarimbo ?? 3
  const folha = (i: number, x: number, y: number, r: number, w: number, h: number, t: number, extra?: React.ReactNode) => {
    if (T < t) return null
    const p = interpolate(T, [t, t + 0.62], [0, 1], { ...lim, easing: Easing.out(Easing.quad) })
    const vai = Math.sin(p * Math.PI * 2 + i) * (1 - p)
    return (
      <div key={i} style={{ position: 'absolute', left: x, top: y, width: w, height: h, background: '#fff', border: `3px solid ${cor}`, boxShadow: '0 10px 26px rgba(0,0,0,.35)', transform: `translate(${vai * 150}px, ${(1 - p) * -1300}px) rotate(${r + vai * 22}deg)` }}>
        <div style={{ textAlign: 'center', fontSize: w * 0.095, fontWeight: 700, color: cor, marginTop: h * 0.05 }}>{campos.cabecalho ?? 'REGULAMENTO'}</div>
        <svg width={w} height={h} style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 9 }, (_, k) => <path key={k} d={`M ${w * 0.1} ${h * (0.25 + k * 0.075)} q ${w * 0.2} ${k % 2 ? 5 : -5} ${w * (k % 4 === 3 ? 0.45 : 0.8)} 0`} stroke="#9a9aa3" strokeWidth={7} strokeLinecap="round" fill="none" />)}
        </svg>
        {extra}
      </div>
    )
  }
  const c = interpolate(T, [tc, tc + 0.16], [0, 1], { ...lim, easing: Easing.in(Easing.cubic) })
  const recuo = T > tc + 0.16 ? Math.exp(-9 * (T - tc - 0.16)) * Math.cos((T - tc) * 26) * 16 : 0
  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      {FOLHAS.map(([x, y, r], i) => folha(i, x, y, r, 400, 500, tf + (i * Math.max(0.1, tu - tf)) / FOLHAS.length))}
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${recuo}px)` }}>
        {folha(20, 90, 190, -3, 700, 830, tu, campos.carimbo && T >= tc ? (
          <div style={{ position: 'absolute', left: '50%', top: '56%', whiteSpace: 'nowrap', transform: `translate(-50%,-50%) rotate(${campos.inclinacao ?? -11}deg) scale(${2.4 - 1.4 * c})`, opacity: Math.min(1, c * 1.6), fontSize: 78, fontWeight: 700, color: cor, background: '#fff', border: `11px double ${cor}`, borderRadius: 14, padding: '8px 26px' }}>{campos.carimbo}</div>
        ) : null)}
      </div>
    </AbsoluteFill>
  )
}
