import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Citação que ganha chifres',
  descricao: 'Página branca: retrato do autor com o nome embaixo e a citação que se escreve palavra a palavra ao lado; numa palavra, a frase ganha chifres e rabo à mão e as chamas sobem do pé da página. Para citações sobre o mal que está por perto.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome do autor', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 0.6 },
    linha1: { tipo: 'texto', rotulo: 'Citação: primeira parte', padrao: '' },
    temposLinha1: { tipo: 'texto', rotulo: 'Instante de cada palavra da primeira parte', padrao: '' },
    linha2: { tipo: 'texto', rotulo: 'Citação: segunda parte', padrao: '' },
    temposLinha2: { tipo: 'texto', rotulo: 'Instante de cada palavra da segunda parte', padrao: '' },
    palavraChifre: { tipo: 'texto', rotulo: 'Palavra que ganha chifres', padrao: '' },
    tempoChifre: { tipo: 'numero', rotulo: 'Chifres e chamas em (s)', padrao: 3.6 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho da citação (px)', padrao: 108 },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#000'
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const quica = Easing.out(Easing.back(1.7))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.15, focoY: 0.3 })
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const entra = P(0, 0.5, Easing.out(Easing.back(1.1)))
  const pn = P(campos.tempoNome ?? 0.6, 0.35, quica)
  const tch = campos.tempoChifre ?? 3.6
  const ch = P(tch, 0.35, quica), rabo = P(tch + 0.12, 0.45), fogo = P(tch, 1.1)
  const tam = campos.tamanho ?? 108

  const linha = (texto: string, tempos: string, comChifre: boolean) => {
    const ts = String(tempos ?? '').split(/\s+/).filter(Boolean).map(Number)
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: tam * 0.28, rowGap: tam * 0.12 }}>
        {String(texto ?? '').split(/\s+/).filter(Boolean).map((w, i) => {
          const p = P(ts[i] ?? ts[ts.length - 1] ?? 0, 0.25, quica)
          const tem = comChifre && w === campos.palavraChifre
          return (
            <span key={i} style={{ position: 'relative', display: 'inline-block', fontSize: tam, lineHeight: 1.3, fontWeight: 700, color: cor, opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 46}px) rotate(${tem ? Math.sin(Math.max(0, T - tch) * 5) * 2 * ch : 0}deg)` }}>
              {w}
              {tem && ch > 0 ? (
                <svg width="100%" height="100%" viewBox="0 0 100 40" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                  <g fill={identidade.paleta.destaque ?? '#E3172D'} stroke={cor} strokeWidth={5} strokeLinejoin="round">
                    <path d="M 4 9 C -5 3 -6 -7 -1 -14 C 1 -5 6 -1 13 3 Z" vectorEffect="non-scaling-stroke" transform={`translate(8 8) scale(${ch}) translate(-8 -8)`} />
                    <path d="M 95 8 C 104 2 106 -8 100 -15 C 99 -6 93 -1 86 3 Z" vectorEffect="non-scaling-stroke" transform={`translate(91 8) scale(${ch}) translate(-91 -8)`} />
                  </g>
                  <path d={`M 99 29 C 109 36 113 27 109 20 C 106 13 113 ${9 + Math.sin(T * 6) * 2} 118 13`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - rabo} fill="none" stroke={cor} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
              ) : null}
            </span>
          )
        })}
      </div>
    )
  }

  const chama = (n: number, alt: number, c: string, s: number) => {
    let d = 'M -40 1120 '
    const L = 2000 / n
    for (let i = 0; i < n; i++) {
      const x = -40 + i * L, h = alt * (0.55 + rnd(i + s) * 0.55) * (1 + 0.16 * Math.sin(T * 8 + i * 1.9 + s)) * fogo
      d += `L ${x} ${1085} Q ${x + L * 0.12} ${1085 - h * 0.55} ${x + L * 0.5 + Math.sin(T * 5 + i + s) * 16} ${1085 - h} Q ${x + L * 0.62} ${1085 - h * 0.35} ${x + L} 1085 `
    }
    return <path d={`${d} L 2000 1120 Z`} fill={c} stroke={cor} strokeWidth={6} strokeLinejoin="round" />
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 170, top: 165, width: 560, height: 700, transform: `translateX(${(1 - entra) * -900}px) rotate(${(1 - entra) * -9 + Math.sin(T * 1.4) * 0.6}deg)`, transformOrigin: '50% 0' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <div style={{ position: 'absolute', left: 130, width: 640, top: 872, textAlign: 'center', fontSize: 68, lineHeight: 1.3, fontWeight: 700, color: cor, opacity: Math.min(1, pn), transform: `translateY(${(1 - pn) * 40}px)` }}>{campos.nome}</div>
      <div style={{ position: 'absolute', left: 830, top: 215, width: 960 }}>
        {linha(campos.linha1, campos.temposLinha1, false)}
        <div style={{ height: tam * 0.4 }} />
        {linha(campos.linha2, campos.temposLinha2, true)}
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {fogo > 0 ? <>{chama(13, 105, '#F2701D', 1)}{chama(17, 62, '#FFC93C', 40)}</> : null}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
