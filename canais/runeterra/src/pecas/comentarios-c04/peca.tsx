import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Chuva de comentários',
  descricao: 'Ao lado de uma reação, caixas de comentário sobem e empurram as anteriores; a última é digitada letra por letra. Para pedir comentários no fim do capítulo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte da reação' },
    comentarios: { tipo: 'texto', rotulo: 'Comentários (separados por |)', padrao: '' },
    temposComentarios: { tipo: 'texto', rotulo: 'Comentários entram em (s, separados por espaço)', padrao: '0.6 1.6 2.2' },
    digitado: { tipo: 'texto', rotulo: 'Comentário digitado no fim', padrao: '' },
    tempoDigita: { tipo: 'numero', rotulo: 'Digitação começa em (s)', padrao: 3.3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CORES = ['#FFC23D', '#AFC6F5', '#F0A7A0', '#BFE3B4']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.4 })
  const textos = String(campos.comentarios ?? '').split('|').map((t) => t.trim()).filter(Boolean)
  const tempos = String(campos.temposComentarios ?? '').split(/\s+/).filter(Boolean).map(Number)
  const td = campos.tempoDigita ?? 3.3
  const itens = [...textos.map((t, i) => ({ t, ini: tempos[i] ?? 0, digita: false })), ...(campos.digitado ? [{ t: String(campos.digitado), ini: td, digita: true }] : [])]
  const entradas = itens.map((c) => P(c.ini, 0.38, peso))
  const quadro = P(0, 0.5, peso)
  // A cada comentário que chega, a reação leva um susto.
  const susto = itens.reduce((s, c, i) => (T > c.ini ? s + Math.exp(-(T - c.ini) * 6) * Math.sin((T - c.ini) * 26) * (i % 2 ? -1 : 1) : s), 0)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 90, top: 150, width: 830, height: 820, transform: `translateX(${(1 - quadro) * -1000}px) rotate(${-1.5 + susto * 2.6}deg) scale(${1 + Math.abs(susto) * 0.02})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
      </div>
      {itens.map((c, i) => {
        if (entradas[i] <= 0) return null
        const empurrado = entradas.slice(i + 1).reduce((s, e) => s + e, 0)
        const letras = c.digita ? Math.floor(interpolate(T, [td + 0.15, td + 0.95], [0, c.t.length], lim)) : c.t.length
        const cursor = c.digita && Math.floor(T * 3.4) % 2 === 0
        return (
          <div key={i} style={{ position: 'absolute', left: 990, top: 790 - empurrado * 208 + (1 - entradas[i]) * 330, width: 850, height: 180, transform: `rotate(${(i % 2 ? 1 : -1) * 0.9}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', background: '#fff', border: `${c.digita ? 9 : 6}px solid ${cor}`, borderRadius: 34 }} />
            <svg width={130} height={130} viewBox="-65 -65 130 130" style={{ position: 'absolute', left: 24, top: 25 }}>
              <circle r={54} fill={CORES[i % 4]} stroke={cor} strokeWidth={6} />
              <circle cy={-12} r={17} fill="#fff" stroke={cor} strokeWidth={5} />
              <path d="M -30 34 Q -26 8 0 8 Q 26 8 30 34" fill="#fff" stroke={cor} strokeWidth={5} strokeLinecap="round" />
            </svg>
            <div style={{ position: 'absolute', left: 172, right: 14, top: 0, height: 180, display: 'flex', alignItems: 'center', fontSize: c.digita ? 62 : 50, lineHeight: 1.1, fontWeight: 700, color: cor, whiteSpace: 'nowrap' }}>
              {c.t.slice(0, letras)}
              {c.digita ? <span style={{ display: 'inline-block', width: 7, height: 66, marginLeft: 6, background: cor, opacity: cursor ? 1 : 0 }} /> : null}
            </div>
          </div>
        )
      })}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
