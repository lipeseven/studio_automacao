import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Achada no feed',
  descricao: 'Arte de quem procura em tela cheia; um celular sobe, o feed rola depressa por publicações vazias e freia na pessoa achada, que ganha um coração. Para descobertas pelas redes sociais.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Quem procura (tela cheia)' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Quem é achado (no celular)' },
    zoomDe2: { tipo: 'numero', rotulo: 'Achado: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Achado: zoom final', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Achado: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Achado: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Achado: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Achado: foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome de quem é achado', padrao: '' },
    celularX: { tipo: 'numero', rotulo: 'Celular: distância da esquerda (px)', padrao: 150 },
    tempoAcha: { tipo: 'numero', rotulo: 'O feed freia em (s)', padrao: 1.5 },
    tempoCurte: { tipo: 'numero', rotulo: 'Coração em (s)', padrao: 2.1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const POST = 640, VAZIOS = 7, TONS = ['#D9D3EA', '#F0D3E2', '#CFE0EE', '#E6E0D0']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.3))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.4 })
  const b = enquadre(Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre, frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const ta = campos.tempoAcha ?? 1.5, tc = campos.tempoCurte ?? 2.1
  const sobe = P(0, 0.5)
  const rola = P(0.2, Math.max(0.3, ta - 0.2 + 0.25), Easing.bezier(0.45, 0, 0.2, 1.04))
  const cora = P(tc, 0.3, Easing.out(Easing.back(2.2)))
  const bate = 1 + Math.max(0, Math.sin((T - tc) * 9)) * 0.07 * Math.min(1, cora)
  const cresce = P(ta, 0.5) * 0.06
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
      <div style={{ position: 'absolute', left: campos.celularX ?? 150, top: 90, width: 520, height: 900, transform: `translateY(${(1 - sobe) * 1050}px) rotate(${-5 + Math.sin(T * 2) * 0.8}deg) scale(${1 + cresce})` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 62, background: '#111', boxShadow: '0 26px 60px rgba(0,0,0,0.5)' }} />
        <div style={{ position: 'absolute', left: 22, top: 26, right: 22, bottom: 26, borderRadius: 42, overflow: 'hidden', background: '#fff' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 90 - rola * VAZIOS * POST }}>
            {Array.from({ length: VAZIOS + 2 }, (_, i) => (
              <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * POST, height: POST }}>
                <div style={{ position: 'absolute', left: 22, top: 10, width: 64, height: 64, borderRadius: 40, background: '#C9C5D6' }} />
                {i === VAZIOS
                  ? <div style={{ position: 'absolute', left: 104, top: 2, fontSize: 58, fontWeight: 700, lineHeight: 1.35, color: '#000', whiteSpace: 'nowrap' }}>{campos.nome}</div>
                  : <div style={{ position: 'absolute', left: 106, top: 28, width: 190 + (i % 3) * 40, height: 26, borderRadius: 13, background: '#DEDBE8' }} />}
                <div style={{ position: 'absolute', left: 0, right: 0, top: 92, height: 500, overflow: 'hidden', background: TONS[i % 4] }}>
                  {i === VAZIOS ? <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} /> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {cora > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path transform={`translate(${(campos.celularX ?? 150) + 500} 720) rotate(10) scale(${cora * 2.7 * bate})`} d="M 0 38 C -60 -4 -44 -46 -18 -42 C -6 -40 0 -28 1 -20 C 4 -32 14 -42 26 -40 C 50 -34 52 2 0 38 Z" fill={identidade.paleta.destaque ?? '#E3172D'} stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
