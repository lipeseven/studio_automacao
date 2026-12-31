import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Almas que caem no quadro',
  descricao: 'Página branca: almas desenhadas à mão despencam do alto da página e são engolidas pela arte num quadro largo, que incha a cada uma e clareia no fim. Para um destino que recebe todo mundo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    quantidade: { tipo: 'numero', rotulo: 'Quantidade de almas', padrao: 26 },
    tempoAlmas: { tipo: 'numero', rotulo: 'Almas começam a cair em (s)', padrao: 0.4 },
    tempoEnche: { tipo: 'numero', rotulo: 'A arte clareia em (s)', padrao: 2 },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const X = 180, Y = 400, W = 1560, H = 610

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.4 })
  const pe = campos.esferaEntra ? interpolate(T, [0, 0.25], [0, 1], lim) : 1
  const sobe = Easing.out(Easing.back(1.2))(interpolate(T, [0, 0.45], [0, 1], lim))
  const ta = campos.tempoAlmas ?? 0.4, te = campos.tempoEnche ?? 2
  const n = Math.max(1, Math.round(campos.quantidade ?? 26))
  const almas = Array.from({ length: n }, (_, i) => ({ i, t0: ta + (i / n) * Math.max(0.6, te - ta) + rnd(i) * 0.15, x: X + 130 + rnd(i + 30) * (W - 260), k: 0.8 + rnd(i + 60) * 0.6 }))
  const QUEDA = 0.62 // s do alto da página até dentro do quadro
  const engole = almas.reduce((s, a) => { const t = T - a.t0 - QUEDA; return t > 0 ? s + Math.exp(-t * 9) : s }, 0)
  const tranco = T >= te ? Math.exp(-(T - te) * 5) * Math.sin((T - te) * 34) * 16 : 0
  const cheio = interpolate(T, [te, te + 0.4], [0, 1], lim)
  const esc = 1 + Math.min(0.02, engole * 0.006)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, transform: `translateY(${(1 - sobe) * 720 + tranco}px) scale(${esc})`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `brightness(${1 + 0.22 * cheio + Math.min(0.2, engole * 0.05)})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {almas.map((a) => {
          const t = T - a.t0
          if (t <= 0 || t > QUEDA + 0.3) return null
          const p = t / QUEDA, y = -90 + (Y + 210) * p * p + 60 * p
          const some = interpolate(t, [QUEDA - 0.08, QUEDA + 0.28], [1, 0], lim)
          const o = Math.sin(T * 14 + a.i) * 9
          return (
            <g key={a.i} transform={`translate(${a.x + Math.sin(T * 7 + a.i * 2) * 12} ${y}) scale(${a.k * (0.35 + 0.65 * some)})`} opacity={some} stroke={cor} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
              <path d={`M -34 8 C -38 48 36 50 35 6 C 34 -26 ${16 + o} -50 ${20 - o} -104 C ${4 + o} -82 ${-4 + o} -76 ${-8 - o} -122 C ${-22 + o} -72 -31 -40 -34 8 Z`} fill="#fff" />
              <path d="M -13 2 v 9 M 13 1 v 9" fill="none" />
              <ellipse cx={0} cy={27} rx={6} ry={8} fill={cor} stroke="none" />
            </g>
          )
        })}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
