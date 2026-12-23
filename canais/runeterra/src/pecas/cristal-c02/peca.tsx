import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Cristal que revela',
  descricao: 'Arte escura em tela cheia com cristais que descem devagar; uma palavra recebe uma etiqueta torta, a etiqueta se solta e cai, e os cristais se fecham em volta da palavra nova. Para defeitos que se revelam virtudes.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia' },
    palavra: { tipo: 'texto', rotulo: 'Palavra', padrao: '' },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra em (s)', padrao: 2 },
    etiqueta: { tipo: 'texto', rotulo: 'Etiqueta', padrao: '' },
    tempoEtiqueta: { tipo: 'numero', rotulo: 'Etiqueta em (s)', padrao: 3 },
    tempoSolta: { tipo: 'numero', rotulo: 'Etiqueta se solta em (s)', padrao: 4 },
    final: { tipo: 'texto', rotulo: 'Palavra final', padrao: '' },
    tempoFinal: { tipo: 'numero', rotulo: 'Palavra final em (s)', padrao: 5 },
    centroX: { tipo: 'numero', rotulo: 'Centro do texto X (0 a 1)', padrao: 0.26 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.75 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const longo = Easing.out(Easing.cubic)
const contorno = Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * 6).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * 6).toFixed(1)}px 0 #111`).join(', ')
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 12.3) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.3 })
  const cx = (campos.centroX ?? 0.26) * 1920
  const te = campos.tempoEtiqueta ?? 3, ts = campos.tempoSolta ?? 4, tf = campos.tempoFinal ?? 5
  const pp = P(campos.tempoPalavra ?? 2, 0.8, longo)
  const pe = P(te, 0.26, Easing.in(Easing.quad))
  const k = Math.max(0, T - ts)
  const fecha = P(ts, 1.3)
  const pf = P(tf, 0.7, longo)
  const texto = (t: string, y: number, tam: number, op: number, dy: number, brilho = 0) => (
    <div style={{ position: 'absolute', left: cx - 480, width: 960, top: y, textAlign: 'center', whiteSpace: 'nowrap', fontSize: tam, lineHeight: 1.2, fontWeight: 700, color: '#fff', textShadow: contorno, opacity: op, transform: `translateY(${dy}px)`, filter: brilho ? `drop-shadow(0 0 ${brilho * 26}px #6fe6ff)` : undefined }}>{t}</div>
  )
  return (
    <AbsoluteFill style={{ background: '#02070c', overflow: 'hidden' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 14 }, (_, i) => {
          const desce = P(rnd(i) * 1.4, 2.6, longo)
          const ang = (i / 14) * Math.PI * 2 + T * 0.12
          const x0 = 70 + rnd(i + 20) * 860, y0 = 90 + rnd(i + 40) * 880
          const x1 = cx + Math.cos(ang) * 470, y1 = 520 + Math.sin(ang) * 330
          const x = x0 + (x1 - x0) * fecha
          const y = -160 + (y0 + 160) * desce + (y1 - y0) * fecha + Math.sin(T * 1.3 + i) * 12
          const e = 0.55 + rnd(i + 60) * 0.75
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i + 80) * 50 - 25 + Math.sin(T * 0.8 + i) * 8}) scale(${e})`} opacity={0.5 + 0.45 * fecha}>
              <polygon points="0,-62 25,-22 19,42 0,64 -20,38 -24,-20" fill="#1e8fc0" />
              <polygon points="0,-62 25,-22 4,-10 -24,-20" fill="#a8f3ff" />
              <polygon points="4,-10 25,-22 19,42 0,64" fill="#4fc9ec" />
            </g>
          )
        })}
      </svg>
      {texto(campos.palavra ?? '', 400, 106, pp, (1 - pp) * -180, fecha)}
      {campos.etiqueta && T >= te ? (
        <div style={{ position: 'absolute', left: cx - 210, width: 420, top: 500, transformOrigin: '8% 10%', transform: `translateY(${1500 * Math.max(0, k - 0.28) ** 2 * 2}px) rotate(${-7 + Math.min(62, k * 210)}deg) scale(${1.7 - 0.7 * pe})`, opacity: pe, background: '#fff', border: '6px solid #111', borderRadius: 8, textAlign: 'center', fontSize: 78, lineHeight: 1.35, fontWeight: 700, color: '#111' }}>{campos.etiqueta}</div>
      ) : null}
      {texto(campos.final ?? '', 540, 128, pf, (1 - pf) * -90, pf)}
    </AbsoluteFill>
  )
}
