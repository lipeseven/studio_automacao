import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Elos na arte',
  descricao: 'Arte de grupo num quadro da página: arcos à mão saem de cada pessoa e chegam à criatura ou ao aliado dela dentro da própria arte, onde um círculo torto se fecha. Para dizer quem serve, pertence ou responde a quem.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Arte do grupo', padrao: '' },
    proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.798),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    elos: { tipo: 'texto', rotulo: 'Elos (deX,deY,ateX,ateY; ...)', padrao: '' },
    temposElos: { tipo: 'texto', rotulo: 'Instante de cada elo (s, separados por espaço)', padrao: '' },
    raio: num('Raio do círculo no destino (px)', 80),
    legenda: { tipo: 'texto', rotulo: 'Legenda', padrao: '' }, tempoLegenda: num('Legenda entra em (s)', 1.6),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const L = 205, A = 150, W = 1440, H = 800

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const [fx, fy] = origem.split(' ').map((v) => parseFloat(v) / 100)
  const prop = campos.proporcaoArte || 1.798
  const h = Math.max(W / prop, H), w = h * prop
  const ponto = (x: number, y: number) => [fx * W + (x - fx) * w * z, fy * H + (y - fy) * h * z]
  const tempos = String(campos.temposElos ?? '').split(/\s+/).filter(Boolean).map(Number)
  const elos = String(campos.elos ?? '').split(';').map((e) => e.split(',').map(Number)).filter((e) => e.length === 4 && e.every(Number.isFinite))
  const entra = P(0, 0.55, Easing.out(Easing.back(1.1)))
  const leg = P(campos.tempoLegenda ?? 1.6, 0.35)
  const r = campos.raio ?? 80

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translateY(${(entra - 1) * 1100}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
        <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {elos.map(([x0, y0, x1, y1], i) => {
            const t = tempos[i] ?? 0.6 + i * 0.35
            const vai = P(t, 0.4, Easing.inOut(Easing.cubic)), fecha = P(t + 0.3, 0.4)
            if (vai <= 0) return null
            const [ax, ay] = ponto(x0, y0), [bx, by] = ponto(x1, y1)
            const lado = bx < ax ? 1 : -1
            const px = bx + lado * r * 0.95, py = by + r * 0.25 // o arco para na borda do círculo
            const arco = `M ${ax} ${ay} Q ${(ax + px) / 2 + 12} ${Math.min(ay, py) - 95 - i * 14} ${px} ${py}`
            const pulsa = 1 + Math.sin(T * 5 + i * 1.8) * 0.03 * fecha
            const circ = Array.from({ length: 41 }, (_, k) => {
              const a = 0.6 * i + (k / 40) * Math.PI * 2.12
              const rr = r * pulsa * (1 + Math.sin(a * 2 + i) * 0.05 + (k / 40) * 0.06)
              return `${k ? 'L' : 'M'} ${(bx + Math.cos(a) * rr * 1.12).toFixed(1)} ${(by + Math.sin(a) * rr).toFixed(1)}`
            }).join(' ')
            return [[17, '#111'], [8, '#fff']].map(([sw, c]) => (
              <g key={`${i}-${sw}`} stroke={c as string} strokeWidth={sw as number}>
                <path d={arco} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - vai} />
                {fecha > 0 ? <path d={circ} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - fecha} /> : null}
              </g>
            ))
          })}
        </svg>
      </div>
      {campos.legenda ? <div style={{ position: 'absolute', left: L, width: W, top: 962, textAlign: 'center', fontSize: 68, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: leg, transform: `translateY(${(1 - leg) * 40}px)` }}>{campos.legenda}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
