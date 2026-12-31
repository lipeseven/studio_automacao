import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Céu que quebra',
  descricao: 'Arte em tela cheia cuja metade de cima trinca como vidro a partir de um ponto e despenca em cacos, deixando o mesmo lugar escuro e avermelhado por trás. Para um céu, uma ordem ou um mundo destruído de verdade.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    impactoX: { tipo: 'numero', rotulo: 'Impacto X (0 a 1)', padrao: 0.35 },
    impactoY: { tipo: 'numero', rotulo: 'Impacto Y (0 a 1)', padrao: 0.15 },
    alturaCeu: { tipo: 'numero', rotulo: 'Altura que quebra (0 a 1)', padrao: 0.62 },
    tempoRacha: { tipo: 'numero', rotulo: 'Trinca em (s)', padrao: 1 },
    tempoCai: { tipo: 'numero', rotulo: 'Cacos caem em (s)', padrao: 1.8 },
    frase: { tipo: 'texto', rotulo: 'Frase', padrao: '' },
    tempoFrase: { tipo: 'numero', rotulo: 'Frase em (s)', padrao: 2.6 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho da frase (px)', padrao: 150 },
  },
}

type Campos = Record<string, any>
type V = [number, number]
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const COLS = 6, LINS = 3

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const tr = campos.tempoRacha ?? 1, tc = campos.tempoCai ?? 1.8
  const ix = (campos.impactoX ?? 0.35) * 1920, iy = (campos.impactoY ?? 0.15) * 1080
  const H = (campos.alturaCeu ?? 0.62) * 1080

  // Malha torta: cada vértice é dividido pelos cacos vizinhos, então não sobra fresta antes da queda.
  const v = (c: number, l: number): V => {
    const k = l * 20 + c
    const x = c === 0 ? -60 : c === COLS ? 1980 : (c / COLS) * 1920 + (rnd(k) - 0.5) * 190
    const y = l === 0 ? -60 : (l / LINS) * H + (rnd(k + 90) - 0.5) * 130
    return [x, y]
  }
  const cacos: V[][] = []
  for (let l = 0; l < LINS; l++) for (let c = 0; c < COLS; c++) {
    const a = v(c, l), b = v(c + 1, l), d = v(c, l + 1), e = v(c + 1, l + 1)
    if (rnd(l * 9 + c + 300) > 0.5) cacos.push([a, b, e], [a, e, d])
    else cacos.push([a, b, d], [b, e, d])
  }
  const borda = Array.from({ length: COLS + 1 }, (_, c) => v(c, LINS))
  const pts = (p: V[]) => p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')

  const quebrou = T >= tc
  const golpe = (t: number, k: number) => (T >= t ? Math.exp(-(T - t) * 6) * k : 0)
  const abalo = golpe(tr, 14) + golpe(tc, 24)
  const arte = (filtro?: string) => <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: filtro }} />
  const pf = Easing.out(Easing.back(1.5))(interpolate(T, [campos.tempoFrase ?? 2.6, (campos.tempoFrase ?? 2.6) + 0.35], [0, 1], lim))
  const tam = campos.tamanho ?? 150

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${Math.sin(T * 78) * abalo}px, ${Math.cos(T * 63) * abalo}px) scale(1.03)` }}>
        {quebrou ? (
          <>
            {arte('grayscale(0.8) sepia(0.9) hue-rotate(-38deg) saturate(3) brightness(0.42)')}
            <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${pts(borda)}, 1980px 1140px, -60px 1140px)` }}>{arte()}</div>
            {cacos.map((p, i) => {
              const cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3
              const t = Math.max(0, T - tc - Math.hypot(cx - ix, cy - iy) / 3600 - rnd(i + 40) * 0.12)
              const dy = 260 * t + 1500 * t * t
              if (cy + dy > 1500) return null
              return (
                <div key={i} style={{ position: 'absolute', inset: 0, transform: `translate(${(rnd(i) - 0.5) * 340 * t}px, ${dy}px) rotate(${(rnd(i + 7) - 0.5) * 150 * t}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
                  <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${pts(p)})` }}>{arte()}</div>
                  <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><polygon points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" opacity={0.85} /></svg>
                </div>
              )
            })}
          </>
        ) : (
          <>
            {arte()}
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              {cacos.map((p, i) => {
                const d = Math.min(...p.map(([x, y]) => Math.hypot(x - ix, y - iy)))
                const q = interpolate(T, [tr + d / 3400, tr + d / 3400 + 0.2], [0, 1], lim)
                return q > 0 ? <path key={i} d={`M ${p.map((k) => k.join(' ')).join(' L ')} Z`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" /> : null
              })}
            </svg>
          </>
        )}
      </div>
      {campos.frase ? <div style={{ position: 'absolute', left: 0, right: 0, top: 830, textAlign: 'center', fontSize: tam, lineHeight: 1.3, fontWeight: 700, color: '#fff', textShadow: contorno(9), opacity: Math.min(1, pf), transform: `translateY(${(1 - pf) * 90}px)` }}>{campos.frase}</div> : null}
    </AbsoluteFill>
  )
}
