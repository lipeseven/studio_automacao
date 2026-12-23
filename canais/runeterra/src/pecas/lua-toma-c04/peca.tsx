import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'A Lua toma',
  descricao: 'Tela escura: a lua desce do alto até o personagem, se dissolve nele e a arte acende em prata; a câmera visita cada mudança enquanto as palavras se acumulam e um crescente de luz percorre a lâmina. Para posse por um Aspecto.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    alvoX: { tipo: 'numero', rotulo: 'Onde a lua entra: X (0 a 1)', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Onde a lua entra: Y (0 a 1)', padrao: 0.4 },
    tempoToma: { tipo: 'numero', rotulo: 'Lua toca o personagem em (s)', padrao: 1.3 },
    tempoDesperta: { tipo: 'numero', rotulo: 'Arte acende em (s)', padrao: 2.4 },
    palavra1: { tipo: 'texto', rotulo: 'Palavra 1', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Palavra 1 em (s)', padrao: 3 },
    palavra2: { tipo: 'texto', rotulo: 'Palavra 2', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Palavra 2 em (s)', padrao: 4 },
    palavra3: { tipo: 'texto', rotulo: 'Palavra 3', padrao: '' },
    tempo3: { tipo: 'numero', rotulo: 'Palavra 3 em (s)', padrao: 5 },
    tempoCrescente: { tipo: 'numero', rotulo: 'Crescente de luz na lâmina em (s)', padrao: 6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const rnd = (i: number) => { const x = Math.sin(i * 57.3 + 1.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const tt = campos.tempoToma ?? 1.3, td = campos.tempoDesperta ?? 2.4
  const ax = (campos.alvoX ?? 0.5) * 1920, ay = (campos.alvoY ?? 0.4) * 1080
  const desce = P(0, tt + 0.05, Easing.bezier(0.3, 0.1, 0.25, 1))
  const funde = P(tt, 0.75, Easing.out(Easing.cubic))
  const acende = 0.13 + 0.25 * funde + 0.62 * P(td, 0.55)
  const pulso = T > td ? Math.exp(-(T - td) * 2.6) : 0
  const cresc = P(campos.tempoCrescente ?? 6, 0.55)
  const palavras = [[campos.palavra1, campos.tempo1], [campos.palavra2, campos.tempo2], [campos.palavra3, campos.tempo3]] as [string | undefined, number | undefined][]

  return (
    <AbsoluteFill style={{ background: '#04050d', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, filter: `brightness(${(acende + pulso * 0.7).toFixed(3)}) saturate(${0.35 + 0.65 * P(td, 0.9)})` }} />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round">
          {cresc > 0 ? [{ w: 60, c: '#8FB8FF', o: 0.28 }, { w: 26, c: '#C9DDFF', o: 0.55 }, { w: 9, c: '#fff', o: 1 }].map((k) => <path key={k.w} d="M 1235 250 Q 905 560 1062 1050" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cresc} stroke={k.c} strokeWidth={k.w} opacity={k.o * (0.85 + 0.15 * Math.sin(T * 14))} />) : null}
        </svg>
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 34 }, (_, i) => {
          // Poeira de luz sugada para dentro do personagem enquanto a lua se funde.
          const q = P(tt - 0.5 + rnd(i) * 0.9, 0.9, Easing.in(Easing.quad))
          if (q <= 0 || q >= 1) return null
          const a = rnd(i + 50) * 6.283, d = (420 + rnd(i + 80) * 500) * (1 - q)
          return <circle key={i} cx={ax + Math.cos(a) * d} cy={ay + Math.sin(a) * d} r={4 + rnd(i + 20) * 7} fill="#DDEBFF" opacity={Math.min(1, q * 4)} />
        })}
      </svg>
      {funde < 1 ? (
        <div style={{ position: 'absolute', left: ax - 170, top: -400 + (ay + 230) * desce, width: 340, height: 340, borderRadius: '50%', opacity: 1 - funde, transform: `scale(${1 + funde * 3.4})`, background: 'radial-gradient(circle at 40% 38%, #fff 0%, #E3EDFF 42%, #A9C3F2 72%, #7FA2E0 100%)', boxShadow: '0 0 130px 50px rgba(140,180,255,0.75)' }} />
      ) : null}
      {palavras.map(([t, ini], i) => {
        if (!t) return null
        const e = P(ini ?? 0, 0.4, Easing.out(Easing.back(1.4)))
        return <div key={i} style={{ position: 'absolute', left: 80, top: 640 + i * 126, fontSize: 98, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(6), opacity: Math.min(1, e), transform: `translateY(${(1 - e) * -60}px)` }}>{t}</div>
      })}
    </AbsoluteFill>
  )
}
