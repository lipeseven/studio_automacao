import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Patrulha que cai, sol que recusa',
  descricao: 'Página branca com título e esfera: a arte num quadro alto à direita e, à esquerda, uma fileira de escudos desenhados que tomba um a um; do alto desce um sol, que se apaga e vai embora na recusa. Para tropa dizimada e ajuda negada.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    escudos: { tipo: 'numero', rotulo: 'Quantos escudos na fileira', padrao: 5 },
    tempoCaem: { tipo: 'numero', rotulo: 'Escudos começam a cair em (s)', padrao: 1 },
    tempoSol: { tipo: 'numero', rotulo: 'O sol desce em (s)', padrao: 2 },
    rotuloSol: { tipo: 'texto', rotulo: 'Nome embaixo do sol', padrao: '' },
    tempoRecusa: { tipo: 'numero', rotulo: 'O sol recusa e vai embora em (s)', padrao: 3 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string
  escudos?: number; tempoCaem?: number; tempoSol?: number; rotuloSol?: string; tempoRecusa?: number
}
const rnd = (i: number) => {
  const x = Math.sin(i * 91.7 + 3.1) * 43758.5453
  return x - Math.floor(x)
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const vermelho = identidade.paleta.destaque ?? '#D62828'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.2 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const entra = p(0, 0.45, Easing.out(Easing.back(1.1)))
  const n = Math.max(1, Math.min(7, Math.round(campos.escudos ?? 5)))
  const passo = 860 / n

  const desce = p(campos.tempoSol ?? 2, 0.8, Easing.bezier(0.16, 1, 0.3, 1))
  const recusa = p(campos.tempoRecusa ?? 3, 1.3, Easing.inOut(Easing.cubic))
  const apaga = p(campos.tempoRecusa ?? 3, 0.5)
  const ySol = -340 + desce * 680 - recusa * 700
  const xSol = 610 + Math.sin(T * 1.4) * 8

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {/* Chão riscado à mão */}
        <path d="M 150 942 Q 420 930 640 944 T 1075 938" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p(0, 0.5)} fill="none" stroke={cor} strokeWidth={8} strokeLinecap="round" />
        {Array.from({ length: n }, (_, i) => {
          const x = 185 + passo * (i + 0.5)
          const sobe = p(0.05 + i * 0.06, 0.4, Easing.out(Easing.back(1.4)))
          const ini = (campos.tempoCaem ?? 1) + i * 0.16
          const cai = p(ini, 0.4, Easing.bounce)
          const risco = p(ini - 0.08, 0.14)
          const lado = i % 2 ? -1 : 1
          const marcha = Math.sin(T * 7 + i) * 5 * (1 - Math.min(1, cai * 5))
          return (
            <g key={i}>
              <g transform={`translate(${x} ${940 + (1 - sobe) * 420 + marcha}) rotate(${cai * lado * (78 + rnd(i) * 10)})`} opacity={1 - cai * 0.45}>
                <line x1={42} y1={6} x2={48} y2={-300} stroke={cor} strokeWidth={9} strokeLinecap="round" />
                <path d="M 48 -345 L 28 -290 L 68 -290 Z" fill={cor} />
                <circle cx={0} cy={-92} r={70} fill={cai > 0.5 ? '#8d8f9c' : apoio} stroke={cor} strokeWidth={8} />
                <circle cx={2} cy={-93} r={42} fill="none" stroke="#fff" strokeWidth={7} />
                <circle cx={0} cy={-92} r={12} fill="#fff" />
              </g>
              {risco > 0 ? <path d={`M ${x - 72} ${760 + rnd(i + 9) * 30} Q ${x + 10} ${800 + rnd(i + 4) * 40} ${x + 78} ${925 - rnd(i + 2) * 30}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - risco} fill="none" stroke={vermelho} strokeWidth={13} strokeLinecap="round" opacity={1 - p(ini + 0.5, 0.7)} /> : null}
            </g>
          )
        })}
        {desce > 0 && recusa < 1 ? (
          <g transform={`translate(${xSol} ${ySol})`}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2 + T * 0.35
              const r1 = 172 + rnd(i + 20) * 26 - apaga * 48
              return <line key={i} x1={Math.cos(a) * 122} y1={Math.sin(a) * 122} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={cor} strokeWidth={12} strokeLinecap="round" opacity={1 - apaga * 0.7} />
            })}
            <circle r={96} fill="#EDB021" stroke={cor} strokeWidth={9} />
            <circle r={96} fill="#B9B9B9" stroke={cor} strokeWidth={9} opacity={apaga} />
          </g>
        ) : null}
      </svg>
      {campos.rotuloSol && desce > 0 && recusa < 1 ? <div style={{ position: 'absolute', left: 150, width: 920, top: ySol + 200, textAlign: 'center', fontSize: 70, fontWeight: 700, lineHeight: 1.1, color: cor }}>{campos.rotuloSol}</div> : null}

      {campos.imagem ? (
        <div style={{ position: 'absolute', left: 1130, top: 150, width: 620, height: 800, transform: `translateY(${(1 - entra) * 1000}px)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
