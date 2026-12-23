import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Janela que cresce',
  descricao: 'A arte desce do alto numa janela da página, ao lado de um castelinho cercado à mão; na palavra, a janela cresce até cobrir tudo. Para quando algo pequeno vira imenso.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 1 },
    pequeno: { tipo: 'texto', rotulo: 'O pequeno', padrao: '' },
    tempoPequeno: { tipo: 'numero', rotulo: 'O pequeno em (s)', padrao: 2 },
    tempoCresce: { tipo: 'numero', rotulo: 'Janela cresce em (s)', padrao: 3 },
    grande: { tipo: 'texto', rotulo: 'O grande', padrao: '' },
    tempoGrande: { tipo: 'numero', rotulo: 'O grande em (s)', padrao: 4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const longo = Easing.out(Easing.cubic)
const peso = Easing.out(Easing.back(1.4))
const contorno = Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * 8).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * 8).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.3 })
  const desce = P(0, 0.75, longo)
  const g = P(campos.tempoCresce ?? 3, 0.65)
  const m = (a: number, b: number) => a + (b - a) * g
  const pe = campos.esferaEntra ? P(0, 0.3) : 1
  const pn = P(campos.tempoNome ?? 1, 0.4, peso)
  const pp = P(campos.tempoPequeno ?? 2, 0.4, peso)
  const cerca = P((campos.tempoPequeno ?? 2) + 0.1, 0.45)
  const pg = P(campos.tempoGrande ?? 4, 0.4, peso)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 100, width: 800, top: 270, textAlign: 'center', fontSize: 110, fontWeight: 700, color: cor, opacity: Math.min(1, pn), transform: `translateY(${(1 - pn) * 70}px)` }}>{campos.nome}</div>
      <svg width={1000} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <g transform={`translate(500 ${800 + (1 - pp) * 420})`} fill="#E6E7F0" stroke={cor} strokeWidth={7} strokeLinejoin="round">
          <path d="M -92 0 L -90 -108 L -72 -108 L -72 -90 L -52 -92 L -52 -110 L -32 -108 L -32 -66 L 32 -68 L 32 -110 L 52 -108 L 52 -90 L 72 -92 L 72 -110 L 92 -108 L 90 2 Z" />
          <path d="M -20 0 L -20 -30 Q 0 -54 20 -30 L 20 0 Z" fill={cor} />
          <path d="M 0 -68 L 0 -148 L 42 -134 L 0 -118" fill={identidade.paleta.apoio ?? '#1B1F4B'} />
        </g>
        <path d="M 340 660 C 380 560 640 540 700 680 C 750 810 640 880 490 872 C 340 866 280 770 348 646" pathLength={1} fill="none" stroke={cor} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${cerca} 1.1`} opacity={cerca > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: 100, width: 800, top: 890, textAlign: 'center', fontSize: 72, fontWeight: 700, color: cor, opacity: Math.min(1, pp) }}>{campos.pequeno}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div>
      <div style={{ position: 'absolute', left: m(1000, 0), top: m(160, 0), width: m(820, 1920), height: m(820, 1080), transform: `translateY(${(1 - desce) * -1050}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: m(10, 0), background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: m(10, 0), opacity: 1 - g }} />
      </div>
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe * (1 - g), transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
      <div style={{ position: 'absolute', left: 60, width: 900, top: 760, textAlign: 'center', fontSize: 150, fontWeight: 700, color: '#fff', textShadow: contorno, opacity: Math.min(1, pg), transform: `translateY(${(1 - pg) * 80}px)` }}>{campos.grande}</div>
    </AbsoluteFill>
  )
}
