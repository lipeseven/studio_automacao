import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.2), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Aluna-problema',
  descricao: 'O quadro de uma personagem cede lugar a outro que chega e esbarra nele; interrogações saem do segundo e quicam no primeiro, até uma placa de castigo cair e entortar o quadro. Para duplas opostas.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    imagem: { tipo: 'imagem', rotulo: 'Quem já estava', padrao: '' }, ...cam('', 'Primeira'),
    imagem2: { tipo: 'imagem', rotulo: 'Quem chega', padrao: '' }, ...cam('2', 'Segunda'),
    nome1: txt('Nome da primeira'), tempoNome1: num('Nome da primeira entra em (s)', 0.3),
    nome2: txt('Nome da segunda'), tempoNome2: num('Nome da segunda entra em (s)', 2),
    tempoChega: num('A segunda chega em (s)', 1),
    tempoPerguntas: num('As perguntas começam em (s)', 3),
    placa: txt('Texto da placa'), tempoPlaca: num('A placa cai em (s)', 5),
  },
}

const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.2 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.08, focoY: 0.05 })
  const tc = campos.tempoChega ?? 1, tq = campos.tempoPerguntas ?? 3, tp = campos.tempoPlaca ?? 5
  const entra = p(0, 0.45, Easing.out(Easing.back(1.2)))
  const chega = p(tc, 0.5, Easing.out(Easing.back(1.3)))
  const placa = p(tp, 0.35, Easing.in(Easing.quad))
  const bate = T > tp + 0.35 ? T - tp - 0.35 : 0
  const torto = bate > 0 ? 6 * (1 - Math.exp(-bate * 6) * Math.cos(bate * 16)) : 0
  const cede = p(tc + 0.08, 0.5, Easing.out(Easing.back(1.8)))

  // Cada interrogação sai da segunda, faz um arco, quica no quadro da primeira e cai no chão.
  const perguntas = Array.from({ length: 7 }, (_, i) => {
    const t = (T - tq - i * 0.24) / 0.55
    if (t <= 0) return null
    const x0 = 1190, y0 = 420, xb = 800, yb = 330 + (i % 4) * 95
    const q = Math.min(1, t)
    const d = Math.max(0, t - 1) * 0.55
    const chao = 930 - (i % 2) * 74
    const x = x0 + (xb - x0) * q + Math.min(d, 0.75) * (60 + i * 38)
    const y = Math.min(chao, y0 + (yb - y0) * q - 190 * Math.sin(q * Math.PI) + 1500 * d * d)
    return <div key={i} style={{ position: 'absolute', left: x - 50, top: y - 90, width: 100, textAlign: 'center', fontSize: 110 + (i % 3) * 30, lineHeight: 1, fontWeight: 700, color: '#fff', textShadow: contorno(6), transform: `scale(${Math.min(1, t * 3)}) rotate(${(i % 2 ? 1 : -1) * (12 + Math.min(d, 0.75) * 70)}deg)` }}>?</div>
  })
  const recuo = Array.from({ length: 7 }, (_, i) => T - tq - i * 0.24 - 0.55).reduce((s, d) => s + (d > 0 ? Math.sin(d * 24) * Math.exp(-d * 9) : 0), 0) * -9

  const quadro = (src: string, a: { z: number; origem: string }, left: number, transform: string, origin: string, nome: string, tn: number, extra?: React.ReactNode) => {
    const n = p(tn, 0.3)
    return (
      <div style={{ position: 'absolute', left, top: 185, width: 600, height: 700, transform, transformOrigin: origin }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
          <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
        {extra}
        {nome ? <div style={{ position: 'absolute', left: 0, right: 0, top: 706, textAlign: 'center', fontSize: 84, fontWeight: 700, lineHeight: 1.15, color: cor, opacity: n, transform: `translateY(${(1 - n) * 40}px)` }}>{nome}</div> : null}
      </div>
    )
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {campos.imagem ? quadro(campos.imagem, a1, 660 - cede * 430, `translate(${recuo}px, ${(1 - entra) * 1000}px) rotate(${Math.sin(cede * Math.PI) * -4}deg)`, '50% 100%', campos.nome1, campos.tempoNome1 ?? 0.3) : null}
      {campos.imagem2 ? quadro(campos.imagem2, a2, 1090 + (1 - chega) * 1100, `rotate(${(1 - chega) * 9 + torto}deg)`, '100% 0%', campos.nome2, campos.tempoNome2 ?? 2, campos.placa ? (
        <div style={{ position: 'absolute', left: 40, top: 430 - (1 - placa) * 1300, width: 520, height: 150, background: '#D9A760', border: `6px solid ${cor}`, boxSizing: 'border-box', borderRadius: 12, textAlign: 'center', fontSize: 96, lineHeight: '132px', fontWeight: 700, color: '#fff', textShadow: contorno(6), transform: `rotate(${-7 + (bate > 0 ? Math.sin(bate * 18) * 5 * Math.exp(-bate * 5) : 0)}deg)` }}>
          <svg width={520} height={1500} style={{ position: 'absolute', left: -6, top: -1500 }}><path d="M 70 1500 L 90 0 M 450 1500 L 430 0" stroke={cor} strokeWidth={8} /></svg>
          {campos.placa}
        </div>
      ) : null) : null}
      {perguntas}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
