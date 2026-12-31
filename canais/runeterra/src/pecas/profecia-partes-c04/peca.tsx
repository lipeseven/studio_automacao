import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Profecia em duas partes',
  descricao: 'Arte em tela cheia com as duas partes de uma profecia, cada uma com a sua caixa desenhada à mão. A primeira pode ser marcada como cumprida enquanto a arte tomba e cai, revelando outra por trás, e a parte que falta é circulada. Para promessas plantadas e cobradas depois.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte da frente' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte de trás', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte de trás: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte de trás: zoom final', padrao: 1.08 },
    focoX2: { tipo: 'numero', rotulo: 'Arte de trás: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte de trás: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte de trás: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte de trás: foco Y no fim', padrao: -1 },
    parte1: { tipo: 'texto', rotulo: 'Primeira parte', padrao: '' },
    tempoParte1: { tipo: 'numero', rotulo: 'Primeira parte em (s)', padrao: 0 },
    parte2: { tipo: 'texto', rotulo: 'Segunda parte', padrao: '' },
    tempoParte2: { tipo: 'numero', rotulo: 'Segunda parte em (s)', padrao: 0 },
    partesX: { tipo: 'numero', rotulo: 'Começo das linhas, X (0 a 1)', padrao: 0.45 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 100 },
    tempoMarca: { tipo: 'numero', rotulo: 'Visto na primeira em (s; -1 = não)', padrao: -1 },
    tempoTomba: { tipo: 'numero', rotulo: 'Arte pende em (s; -1 = não)', padrao: -1 },
    tempoCai: { tipo: 'numero', rotulo: 'Arte cai em (s; -1 = não)', padrao: -1 },
    tempoCirculo: { tipo: 'numero', rotulo: 'Círculo na segunda em (s; -1 = não)', padrao: -1 },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number | undefined, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => ((t0 ?? -1) < 0 ? 0 : c(interpolate(T, [t0 as number, (t0 as number) + d], [0, 1], lim)))
  const quica = Easing.out(Easing.back(1.5))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.4 })
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[`${k}2`]]))
  const b = enquadre(c2 as Parameters<typeof enquadre>[0], frame, quadros, { zoomAte: 1.08, focoY: 0.4 })
  const tam = campos.tamanho ?? 100
  const tt = campos.tempoTomba ?? -1, tc = campos.tempoCai ?? -1
  const pende = tt >= 0 && T >= tt ? 7 * (1 - Math.exp(-(T - tt) * 6) * Math.cos((T - tt) * 13)) : 0
  const q = tc >= 0 ? Math.max(0, T - tc) : 0
  const queda = 2600 * q * q + 200 * q
  const claro = P(tc, 0.35)
  const x = (campos.partesX ?? 0.45) * 1920
  const marca = P(campos.tempoMarca, 0.35, Easing.inOut(Easing.quad)), circ = P(campos.tempoCirculo, 0.5, Easing.inOut(Easing.quad))
  const largura2 = String(campos.parte2 ?? '').length * tam * 0.56 + tam * 1.5
  const linha = (texto: string, p: number, y: number, n: number) => (
    <div key={n} style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', columnGap: tam * 0.32, opacity: Math.min(1, p), transform: `translateX(${(1 - p) * 160}px)` }}>
      <svg width={tam} height={tam} viewBox="0 0 100 100" style={{ overflow: 'visible', flexShrink: 0 }}>
        <path d={n === 1 ? 'M 9 12 L 90 7 L 94 91 L 6 94 Z' : 'M 6 8 L 93 12 L 89 94 L 10 90 Z'} fill="rgba(0,0,0,0.45)" stroke="#111" strokeWidth={22} strokeLinejoin="round" />
        <path d={n === 1 ? 'M 9 12 L 90 7 L 94 91 L 6 94 Z' : 'M 6 8 L 93 12 L 89 94 L 10 90 Z'} fill="none" stroke="#fff" strokeWidth={10} strokeLinejoin="round" />
        {n === 1 && marca > 0 ? [{ c: '#111', w: 32 }, { c: '#fff', w: 17 }].map((k) => <path key={k.w} d="M 20 48 C 32 60 38 70 46 84 C 58 44 82 8 118 -18" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - marca} fill="none" stroke={k.c} strokeWidth={k.w} strokeLinecap="round" strokeLinejoin="round" />) : null}
      </svg>
      <span style={{ fontSize: tam, lineHeight: 1.35, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(Math.max(5, tam * 0.07)) }}>{texto}</span>
    </div>
  )

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.apoio ?? '#17132B' }}>
      {campos.imagem2 && claro > 0 ? <Img src={staticFile(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem, filter: `brightness(${0.2 + 0.95 * claro})` }} /> : null}
      {queda < 2600 ? (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transformOrigin: '0 0', transform: `translateY(${queda}px) rotate(${pende + q * 26}deg)` }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
        </div>
      ) : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 30 }, (_, i) => {
          const t = (T * (0.1 + rnd(i) * 0.14) + rnd(i + 50)) % 1
          return <circle key={i} cx={rnd(i + 20) * 1920 + Math.sin(T * 1.5 + i) * 50} cy={1110 - t * 1200} r={3 + rnd(i + 5) * 6} fill={i % 3 ? '#FF8A2E' : '#FFD27A'} opacity={Math.sin(t * Math.PI) * 0.85} />
        })}
      </svg>
      {campos.parte1 ? linha(campos.parte1, P(Math.max(0, campos.tempoParte1 ?? 0), 0.4, quica), 1080 - tam * 3.5, 1) : null}
      {campos.parte2 ? linha(campos.parte2, P(Math.max(0, campos.tempoParte2 ?? 0), 0.4, quica), 1080 - tam * 1.85, 2) : null}
      {circ > 0 ? (
        <svg width={largura2} height={tam * 1.35} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: x, top: 1080 - tam * 1.85, overflow: 'visible' }}>
          {[{ c: '#111', w: 21 }, { c: identidade.paleta.destaque ?? '#E3172D', w: 12 }].map((k) => <path key={k.w} d="M 12 4 C 40 -14 98 -12 103 42 C 106 98 62 112 34 108 C 4 106 -6 78 -3 46 C -1 16 18 -2 46 -8" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - circ} fill="none" stroke={k.c} strokeWidth={k.w} strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
