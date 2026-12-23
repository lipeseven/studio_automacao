import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Caminho único',
  descricao: 'Dois emblemas (sol e lua) lançam cada um a sua estrada; elas se juntam numa só, o quadro do personagem anda por ela e empurra para fora a pedra que cai na frente. Para convicção e reconciliação.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do personagem' },
    lado1: { tipo: 'texto', rotulo: 'Nome sob o sol', padrao: '' },
    tempoLado1: { tipo: 'numero', rotulo: 'Sol entra em (s)', padrao: 2 },
    lado2: { tipo: 'texto', rotulo: 'Nome sob a lua', padrao: '' },
    tempoLado2: { tipo: 'numero', rotulo: 'Lua entra em (s)', padrao: 3 },
    tempoJunta: { tipo: 'numero', rotulo: 'Estradas se juntam em (s)', padrao: 4 },
    tempoAnda: { tipo: 'numero', rotulo: 'Quadro começa a andar em (s)', padrao: 5 },
    tempoPedra: { tipo: 'numero', rotulo: 'Pedra cai em (s)', padrao: 6 },
    tempoEmpurra: { tipo: 'numero', rotulo: 'Pedra é empurrada em (s)', padrao: 7 },
    legenda: { tipo: 'texto', rotulo: 'Legenda sob a estrada', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 960, H = 620, CHAO = 800

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.2 })
  const t1 = campos.tempoLado1 ?? 2, t2 = campos.tempoLado2 ?? 3, tj = campos.tempoJunta ?? 4
  const ta = campos.tempoAnda ?? 5, tp = campos.tempoPedra ?? 6, tm = campos.tempoEmpurra ?? 7
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const sobe = P(0, 0.5, peso)
  const sol = P(t1, 0.4, peso), lua = P(t2, 0.7, Easing.bezier(0.16, 1, 0.3, 1))
  const via1 = P(t1 + 0.25, Math.max(0.4, tj - t1 - 0.25)), via2 = P(t2 + 0.25, Math.max(0.4, tj - t2 - 0.25)), via = P(tj, 0.9)
  const bate = T > tj ? Math.exp(-(T - tj) * 4) : 0
  const anda = P(ta, 0.9), forca = P(tm, 0.3, Easing.in(Easing.quad))
  const passo = anda > 0 && anda < 1 ? Math.abs(Math.sin(anda * Math.PI * 3)) * 26 : 0
  // No começo, com a página ainda limpa, o quadro fica no centro; ele abre espaço quando o sol chega.
  const centro = 1 - P(t1 - 0.25, 0.6)
  const x = 640 - centro * 160 + anda * 70 + forca * 120
  const cai = P(tp, 0.28, Easing.in(Easing.quad))
  const kp = T - tp - 0.28
  const quique = kp > 0 ? Math.abs(Math.sin(kp * 13)) * 40 * Math.exp(-kp * 7) : 0
  const vaiPedra = P(tm + 0.08, 0.3, Easing.in(Easing.quad))
  const leg = P(campos.tempoLegenda ?? 6, 0.4, peso)
  const estrada = (d: string, q: number, c: string) => q > 0 ? (
    <g fill="none" strokeLinecap="round">
      <path d={d} pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1 - q} stroke={cor} strokeWidth={46} />
      <path d={d} pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1 - q} stroke={c} strokeWidth={30} />
    </g>
  ) : null
  const rotulo = (t: string, y: number, q: number) => <div style={{ position: 'absolute', left: 20, width: 340, top: y, textAlign: 'center', fontSize: 72, lineHeight: 1.1, fontWeight: 700, color: cor, opacity: Math.min(1, q), transform: `translateY(${(1 - q) * 30}px)` }}>{t}</div>

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {estrada('M 600 832 Q 1000 822 1300 834 T 1990 828', via, '#C9B8E8')}
        {estrada('M 290 365 C 430 380 400 800 600 832', via1, '#FFC23D')}
        {estrada('M 290 790 C 400 800 480 836 600 832', via2, '#AFC6F5')}
        <circle cx={600} cy={832} r={(24 + bate * 70) * Math.min(1, via * 5)} fill="#fff" stroke={cor} strokeWidth={8} />
        {sol > 0 ? (
          <g transform={`translate(190 ${360 + (1 - sol) * 80}) rotate(${T * 12}) scale(${sol})`} stroke={cor} strokeWidth={8} strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => { const a = i * 0.5236; return <line key={i} x1={Math.cos(a) * 80} y1={Math.sin(a) * 80} x2={Math.cos(a) * (100 + (i % 2) * 10)} y2={Math.sin(a) * (100 + (i % 2) * 10)} /> })}
            <circle r={64} fill="#FFC23D" />
          </g>
        ) : null}
        {lua > 0 ? (
          <g transform={`translate(190 ${780 - (1 - lua) * 160}) rotate(${Math.sin(T * 1.8) * 6})`} opacity={Math.min(1, lua * 1.4)}>
            <path d="M 18 -88 A 88 88 0 1 0 80 40 A 74 74 0 0 1 18 -88 Z" fill="#AFC6F5" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
          </g>
        ) : null}
      </svg>
      {campos.lado1 ? rotulo(campos.lado1, 475, sol) : null}
      {campos.lado2 ? rotulo(campos.lado2, 885, lua) : null}
      {T > tp ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(${1770 + vaiPedra * 420} ${-160 + cai * (CHAO + 60) - quique}) rotate(${cai * 20 + vaiPedra * 210})`} stroke={cor} strokeWidth={8} strokeLinejoin="round">
            <path d="M -92 20 L -70 -66 L -6 -98 L 74 -70 L 98 14 L 62 82 L -34 94 Z" fill="#A79E8E" />
            <path d="M -30 -50 l 34 30 l -10 40 M 40 20 l 24 -20" fill="none" stroke="#6F675A" strokeWidth={7} strokeLinecap="round" />
          </g>
        </svg>
      ) : null}
      <div style={{ position: 'absolute', left: x, top: CHAO - H - 6, width: W, height: H, transform: `translateY(${(1 - sobe) * 950 - passo}px) rotate(${Math.sin(anda * Math.PI * 3) * 1.4 + forca * 2.5}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
      </div>
      {campos.legenda ? <div style={{ position: 'absolute', left: 560, width: 1240, top: 900, textAlign: 'center', fontSize: 92, lineHeight: 1.1, fontWeight: 700, color: cor, opacity: Math.min(1, leg), transform: `translateY(${(1 - leg) * 50}px)` }}>{campos.legenda}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
