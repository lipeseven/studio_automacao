import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Costura disputada',
  descricao: 'Uma arte ocupa a tela; a rival entra empurrando e a linha entre as duas vai e volta a cada argumento, até empatar no meio. Para discussões que ninguém vence.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte que já está na tela (fica à direita)' },
    nome: { tipo: 'texto', rotulo: 'Nome da direita', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome da direita entra em (s)', padrao: 0.5 },
    detalhe: { tipo: 'texto', rotulo: 'Detalhe sob o nome', padrao: '' },
    tempoDetalhe: { tipo: 'numero', rotulo: 'Detalhe entra em (s)', padrao: 1.5 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte que entra (fica à esquerda)' },
    nome2: { tipo: 'texto', rotulo: 'Nome da esquerda', padrao: '' },
    tempoEntra: { tipo: 'numero', rotulo: 'Rival entra em (s)', padrao: 3 },
    temposEmpurra: { tipo: 'texto', rotulo: 'Empurrões em (s, separados por espaço)', padrao: '4 4.6 5.2 5.8' },
    tempoEmpate: { tipo: 'numero', rotulo: 'Empate no meio em (s)', padrao: 6.4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte 2: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte 2: zoom final', padrao: 1.1 },
    focoX2: { tipo: 'numero', rotulo: 'Arte 2: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte 2: foco Y', padrao: 0.3 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte 2: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte 2: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre
  const e1 = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const e2 = enquadre(c2, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const te = campos.tempoEntra ?? 3, tf = campos.tempoEmpate ?? 6.4
  const empurroes = String(campos.temposEmpurra ?? '').split(/\s+/).filter(Boolean).map(Number)

  let s = -20 + 980 * P(te, 0.5, peso)
  empurroes.forEach((t, i) => { s += ((i % 2 ? 1180 : 740) - s) * P(t, 0.32, peso) })
  s += (960 - s) * P(tf, 0.4, peso)
  const travada = P(tf, 0.2)
  s += Math.sin(T * 48) * 7 * travada * (0.45 + 0.55 * Math.exp(-(Math.max(0, T - tf)) * 2))
  const abalo = [te, ...empurroes, tf].reduce((v, t) => (T > t + 0.08 ? v + Math.exp(-(T - t - 0.08) * 9) : v), 0)

  const caixa = (src: string, e: { z: number; origem: string }, x: number) => (
    <div style={{ position: 'absolute', left: x, top: 0, width: 1920, height: 1080 }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
    </div>
  )
  const n1 = P(campos.tempoNome ?? 0.5, 0.4, peso), n2 = P(te + 0.2, 0.4, peso)
  const det = P(campos.tempoDetalhe ?? 1.5, 0.4, peso) * (1 - P(te, 0.6))
  const visivel = Math.max(0, s)
  const nome = (t: string, x: number, q: number) => <div style={{ position: 'absolute', left: x - 500, width: 1000, top: 790, textAlign: 'center', fontSize: 132, lineHeight: 1.1, fontWeight: 700, color: '#fff', textShadow: contorno(8), opacity: Math.min(1, q), transform: `translateY(${(1 - q) * 70}px)` }}>{t}</div>

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateY(${Math.sin(T * 66) * 7 * abalo}px) scale(1.015)` }}>
        {caixa(campos.imagem, e1, visivel * 0.28)}
        <div style={{ position: 'absolute', left: 0, top: 0, width: visivel, height: 1080, overflow: 'hidden' }}>
          {campos.imagem2 ? caixa(campos.imagem2, e2, visivel - 1920) : null}
        </div>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round">
          {T > te ? [{ c: '#111', w: 34 }, { c: '#fff', w: 16 }].map((k) => <path key={k.w} d={caminhoDoTraco([s, -30], [s, 1110], 4, 1)} stroke={k.c} strokeWidth={k.w} />) : null}
          {empurroes.map((t, i) => {
            const k = T - t - 0.05
            if (k <= 0 || k > 0.45) return null
            return <g key={i} opacity={1 - k / 0.45}>{Array.from({ length: 9 }, (_, r) => {
              const a = r * 0.698 + i, y = 330 + (i % 3) * 130, d = 40 + k * 520
              return <path key={r} d={`M ${s + Math.cos(a) * d} ${y + Math.sin(a) * d} l ${Math.cos(a) * 62} ${Math.sin(a) * 62}`} stroke={i % 2 ? '#BFD8FF' : '#FFC94A'} strokeWidth={13} />
            })}</g>
          })}
        </svg>
        {nome(campos.nome ?? '', (visivel + 1920) / 2, n1)}
        {campos.nome2 ? nome(campos.nome2, visivel / 2, n2) : null}
        {campos.detalhe ? <div style={{ position: 'absolute', left: 0, right: 0, top: 945, textAlign: 'center', fontSize: 78, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(6), opacity: Math.min(1, det), transform: `translateX(${visivel / 2}px)` }}>{campos.detalhe}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
