import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Família maior que a janela',
  descricao: 'Arte numa janela no centro da página; na palavra, círculos com constelações brotam de trás dela, a apertam e transbordam a tela. Para grupos maiores do que o que se vê.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte da janela' },
    tempoBrota: { tipo: 'numero', rotulo: 'Círculos brotam em (s)', padrao: 1 },
    legenda: { tipo: 'texto', rotulo: 'Legenda da janela', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda em (s)', padrao: 1.6 },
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
const peso = Easing.out(Easing.back(1.5))
const rnd = (i: number) => { const x = Math.sin(i * 57.3 + 4.1) * 43758.5453; return x - Math.floor(x) }
// x, y, raio de cada círculo; os das bordas passam da tela de propósito
const CIRCULOS = [[330, 400, 105], [1590, 400, 115], [160, 630, 120], [1780, 620, 130], [370, 720, 110], [1560, 730, 105], [180, 930, 135], [1760, 930, 140], [450, 960, 110], [1470, 960, 115], [1450, 190, 80], [1700, 160, 100], [1900, 340, 90], [20, 340, 80], [500, 215, 75]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = peso) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const tb = campos.tempoBrota ?? 1
  const entra = P(0, 0.42)
  const aperta = P(tb, 0.5)
  const pl = P(campos.tempoLegenda ?? 1.6, 0.35)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {CIRCULOS.map(([x, y, r], i) => {
          const p = P(tb + i * 0.035, 0.5)
          if (p <= 0) return null
          const pts = Array.from({ length: 5 }, (_, k) => [(-0.6 + k * 0.3) * r, (rnd(i * 7 + k) - 0.5) * r * 1.0])
          return (
            <g key={i} transform={`translate(${960 + (x - 960) * p + Math.sin(T * 1.6 + i) * 7} ${500 + (y - 500) * p + Math.cos(T * 1.3 + i) * 7}) scale(${0.3 + 0.7 * p})`}>
              <circle r={r} fill={identidade.paleta.apoio ?? '#1B1F4B'} stroke={cor} strokeWidth={8} />
              <polyline points={pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={3} opacity={0.6} />
              {pts.map(([a, b], k) => <circle key={k} cx={a} cy={b} r={(k === i % 5 ? 11 : 6) + Math.sin(T * 5 + k + i) * 1.5} fill={k === i % 5 ? '#ffd45c' : '#fff'} />)}
            </g>
          )
        })}
      </svg>
      <div style={{ position: 'absolute', left: 460, top: 180, width: 1000, height: 640, transform: `translateY(${(1 - entra) * 950}px) scale(${1 - aperta * 0.17}) rotate(${Math.sin(Math.max(0, T - tb) * 14) * Math.exp(-4 * Math.max(0, T - tb)) * 2.5}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 12, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `9px solid ${cor}`, borderRadius: 12 }} />
      </div>
      <div style={{ position: 'absolute', left: 560, width: 800, top: 800, textAlign: 'center', fontSize: 74, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: Math.min(1, pl), transform: `translateY(${(1 - pl) * 60}px)` }}>{campos.legenda}</div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
