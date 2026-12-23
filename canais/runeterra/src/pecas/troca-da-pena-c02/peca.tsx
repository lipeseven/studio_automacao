import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Troca da pena',
  descricao: 'Arte num quadro e, ao lado, uma palavra riscada à mão que é empurrada para cima por outra; uma coroa de pedra cai e a montanha cresce por baixo até a coroa virar o cume. Para penas trocadas e desafios.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    antes: { tipo: 'texto', rotulo: 'O que é trocado', padrao: '' },
    tempoRisco: { tipo: 'numero', rotulo: 'Risco em (s)', padrao: 1 },
    depois: { tipo: 'texto', rotulo: 'O que entra no lugar', padrao: '' },
    tempoDepois: { tipo: 'numero', rotulo: 'Troca em (s)', padrao: 2 },
    detalhe: { tipo: 'texto', rotulo: 'Linha menor', padrao: '' },
    tempoDetalhe: { tipo: 'numero', rotulo: 'Linha menor em (s)', padrao: 3 },
    lugar: { tipo: 'texto', rotulo: 'Nome na montanha', padrao: '' },
    tempoMontanha: { tipo: 'numero', rotulo: 'Montanha cresce em (s)', padrao: 4 },
    tempoLugar: { tipo: 'numero', rotulo: 'Nome da montanha em (s)', padrao: 4.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const peso = Easing.out(Easing.back(1.4))
const suave = Easing.inOut(Easing.cubic)
const contorno = Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * 6).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * 6).toFixed(1)}px 0 #111`).join(', ')
const CX = 1420

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = peso) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const pI = P(0, 0.42), pA = P(0.12, 0.42)
  const risco = P(campos.tempoRisco ?? 1, 0.4, suave)
  const td = campos.tempoDepois ?? 2
  const troca = P(td, 0.42)
  const some = P(td + 0.1, 0.8, suave)
  const coroa = P(td + 0.12, 0.5)
  const det = P(campos.tempoDetalhe ?? 3, 0.4)
  const tm = campos.tempoMontanha ?? 4
  const m = P(tm, 0.6)
  const trilha = P(tm + 0.5, 1, suave)
  const lugar = P(campos.tempoLugar ?? 4.6, 0.35)
  const linha = (y: number, dy: number, tam: number, op: number, filhos: React.ReactNode) => (
    <div style={{ position: 'absolute', left: CX - 460, width: 920, top: y, textAlign: 'center', transform: `translateY(${dy}px)`, opacity: Math.min(1, op) }}>
      <span style={{ position: 'relative', display: 'inline-block', fontSize: tam, fontWeight: 700, color: cor, whiteSpace: 'nowrap', lineHeight: 1.2 }}>{filhos}</span>
    </div>
  )
  // ao tocar a coroa, a montanha a levanta um pouco
  const ergue = -26 * P(tm + 0.22, 0.4)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 110, top: 160, width: 810, height: 820, transform: `translateY(${(1 - pI) * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      {linha(400, (1 - pA) * 700 - troca * 210, 92, pA * (1 - some), <>{campos.antes}<Rasura progresso={risco} cor={identidade.paleta.destaque ?? '#D62828'} semente={5} espessura={13} /></>)}
      {T >= td ? linha(255, (1 - troca) * 820, 100, 1, campos.depois) : null}
      {linha(385, (1 - det) * 40, 52, det, campos.detalhe)}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(0 ${(1 - m) * 520})`}>
          <path d={`M 1010 1090 L 1130 930 L 1185 905 L 1275 760 L 1325 735 L ${CX - 70} 628 L ${CX + 75} 626 L 1505 720 L 1560 748 L 1640 880 L 1712 915 L 1840 1090 Z`} fill={apoio} stroke={cor} strokeWidth={7} strokeLinejoin="round" />
          <path d={`M ${CX - 70} 628 L 1335 728 L 1385 712 L 1410 760 L 1450 706 L 1500 716 L ${CX + 75} 626 Z`} fill="#fff" stroke={cor} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 1180 1070 Q 1420 1030 1580 1000 Q 1390 960 1290 900 Q 1420 870 1520 830 Q 1430 800 1400 770" pathLength={1} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeDasharray={`${trilha} 1`} opacity={trilha > 0 ? 0.75 : 0} />
        </g>
        {T >= td ? (
          <g transform={`translate(${CX} ${652 + ergue + (1 - coroa) * -900}) rotate(${(1 - coroa) * -30})`}>
            <path d="M -130 0 L -142 -92 L -82 -46 L -58 -128 L -4 -56 L 44 -138 L 76 -48 L 140 -98 L 128 2 Q 0 12 -130 0 Z" fill="#a9abb5" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
            <path d="M -86 -4 L -78 -36 M -20 2 L -28 -34 L 20 -40 M 66 0 L 60 -30 M -116 -40 L -96 -28 M 40 -84 L 52 -66" stroke={cor} strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>
        ) : null}
      </svg>
      {campos.lugar ? <div style={{ position: 'absolute', left: CX - 420, width: 840, top: 912, textAlign: 'center', fontSize: 92, fontWeight: 700, color: '#fff', textShadow: contorno, opacity: Math.min(1, lugar), transform: `translateY(${(1 - lugar) * 70}px)` }}>{campos.lugar}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
