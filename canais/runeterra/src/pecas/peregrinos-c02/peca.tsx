import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Peregrinos na encosta',
  descricao: 'Bonecos desenhados sobem uma encosta: a maioria despenca, alguns fogem para trás do quadro da arte e um só segue até o cume, enquanto uma segunda arte empurra a primeira. Para provações em que quase todos desistem.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Primeira arte' },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda arte' },
    tempo2: { tipo: 'numero', rotulo: 'Segunda arte empurra em (s)', padrao: 5 },
    tempoQueda: { tipo: 'numero', rotulo: 'Bonecos despencam em (s)', padrao: 0.6 },
    tempoFuga: { tipo: 'numero', rotulo: 'Bonecos fogem em (s)', padrao: 3 },
    fuga: { tipo: 'texto', rotulo: 'Palavra da fuga', padrao: '' },
    tempoPalavraFuga: { tipo: 'numero', rotulo: 'Palavra da fuga em (s)', padrao: 4 },
    nome: { tipo: 'texto', rotulo: 'Nome de quem segue', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 5.4 },
    tempoSubida: { tipo: 'numero', rotulo: 'Subida final em (s)', padrao: 6.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.7 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.7 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte 2: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte 2: zoom final', padrao: 1.2 },
    focoX2: { tipo: 'numero', rotulo: 'Arte 2: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte 2: foco Y', padrao: 0.3 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte 2: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte 2: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const chao = (x: number) => 1000 - (x - 80) * 0.72 // a encosta

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const t2 = campos.tempo2 ?? 5, tq = campos.tempoQueda ?? 0.6, tf = campos.tempoFuga ?? 3, ts = campos.tempoSubida ?? 6.5
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre
  const e1 = enquadre(campos, frame, Math.round(t2 * fps), { zoomAte: 1.7, focoY: 0.3 })
  const e2 = enquadre(c2, frame, quadros, { zoomAte: 1.2, focoY: 0.3 }, Math.round(t2 * fps))
  const entra = P(0, 0.42, Easing.out(Easing.back(1.2)))
  const empurra = P(t2, 0.45, Easing.bezier(0.16, 1, 0.3, 1))

  const boneco = (key: number, x: number, y: number, rot: number, op: number, passo: number, tinta: string, esp = 7) => (
    <g key={key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`} opacity={op} stroke={tinta} strokeWidth={esp} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx={4} cy={-82} r={14} fill={tinta} />
      <path d={`M 2 -66 Q -3 -48 0 -30 M 0 -30 L ${passo * 15} 0 M 0 -30 L ${-passo * 15} 0 M 1 -56 L ${18 - passo * 5} -42 M 1 -56 L ${-14 + passo * 5} -40 M 24 -62 L 26 0`} />
    </g>
  )
  const bonecos = Array.from({ length: 10 }, (_, i) => {
    const passo = Math.sin(T * 9 + i * 1.7)
    const x0 = 150 + i * 56 + Math.min(T, tq + 0.8) * 34
    if (i < 6) {
      // despenca encosta abaixo, um depois do outro
      const t = tq + [2, 0, 4, 1, 5, 3][i] * 0.15
      const k = Math.max(0, T - t)
      const x = x0 - 150 * k - 260 * k * k
      return boneco(i, x, chao(Math.max(-60, x)) + Math.min(60, 90 * k), -200 * Math.min(1.6, k), interpolate(k, [0.35, 0.9], [1, 0], lim), k > 0 ? 1 : passo, cor)
    }
    if (i < 9) {
      // desce da trilha e some atrás do quadro
      const t = tf + (8 - i) * 0.22
      const p = P(t, 1.7, Easing.in(Easing.quad))
      const x = x0 + (1330 - x0) * p
      if (p >= 1) return null // já está escondido atrás do quadro
      return boneco(i, x, chao(x0) + (1000 - chao(x0)) * Math.min(1, p * 2.2) - Math.abs(passo) * 7 * Math.min(1, p * 9), 8 * Math.min(1, p * 6), 1, passo, cor)
    }
    return null
  })
  // quem segue: patamares curtos até o cume
  const s = Math.min(1, P(t2, 1.4) * 0.35 + P(ts, 1.0) * 0.65)
  const xh = 150 + 9 * 56 + Math.min(T, tq + 0.8) * 34
  const xT = xh + (985 - xh) * s
  const andando = (T < tq + 0.8 || (T > t2 && s < 1)) ? 1 : 0.35
  const pN = P(campos.tempoNome ?? 5.4, 0.35, Easing.out(Easing.back(1.4)))
  const pF = P(campos.tempoPalavraFuga ?? 4, 0.35, Easing.out(Easing.back(1.4))) * (1 - P(t2, 0.7))

  const arte = (src: string, e: { z: number; origem: string }, dy: number) => (
    <div style={{ position: 'absolute', left: 1240, top: 150, width: 580, height: 850, transform: `translateY(${dy}px)` }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
    </div>
  )
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M -20 1006 L 80 1000 Q 300 ${chao(300) + 8} 520 ${chao(520)} T 985 ${chao(985)} L 1060 470 L 1105 500 L 1180 780 L 1215 1002 L 1250 1004 L 1250 1100 L -20 1100 Z`} fill="#E6E7F0" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
        <path d="M 700 760 L 760 720 L 800 790 M 900 640 L 950 700 M 560 880 L 640 850 L 690 910 M 1010 560 L 1040 640" fill="none" stroke="#9a9db0" strokeWidth={6} strokeLinecap="round" />
        {bonecos}
        {boneco(9, xT, chao(xT) - Math.abs(Math.sin(T * 7)) * 9 * (andando === 1 ? 1 : 0), 0, 1, Math.sin(T * 9) * andando, identidade.paleta.apoio ?? '#1B1F4B', 10)}
      </svg>
      {campos.nome ? <div style={{ position: 'absolute', left: xT - 250, width: 500, top: chao(xT) - 185, textAlign: 'center', fontSize: 62, fontWeight: 700, color: cor, opacity: Math.min(1, pN), transform: `scale(${pN})`, transformOrigin: '50% 100%' }}>{campos.nome}</div> : null}
      {campos.fuga ? <div style={{ position: 'absolute', left: 740, width: 440, top: 800, textAlign: 'center', fontSize: 66, fontWeight: 700, color: cor, opacity: Math.min(1, pF), transform: `translateX(${(1 - Math.min(1, pF)) * -50}px)` }}>{campos.fuga}</div> : null}
      {empurra < 1 ? arte(campos.imagem, e1, (1 - entra) * 1000 - empurra * 1080) : null}
      {T >= t2 && campos.imagem2 ? arte(campos.imagem2, e2, (1 - empurra) * 1080) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
