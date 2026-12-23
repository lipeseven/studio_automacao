import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Puxado até o topo',
  descricao: 'O quadro do personagem é arrastado por uma corda encosta acima, aos trancos: avança, escorrega, sua e só então chega à bandeira. Para conquistas que custam caro.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem sobe' },
    tempo1: num('Primeiro puxão em (s)', 2), tempo2: num('Segundo puxão em (s)', 3.4),
    tempoSofre: num('Escorrega em (s)', 4.1), tempoTopo: num('Arranca até o topo em (s)', 4.7),
    bandeira: { tipo: 'texto', rotulo: 'Texto da bandeira', padrao: 'topo' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.2),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 600, H = 354
const CAMINHO: [number, number][] = [[430, 948], [860, 820], [1190, 598]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.3 })
  const t1 = campos.tempo1 ?? 2, t2 = campos.tempo2 ?? 3.4, ts = campos.tempoSofre ?? 4.1, tt = campos.tempoTopo ?? 4.7
  const s = 0.3 * P(t1, 0.6, peso) + 0.32 * P(t2, 0.55, peso) - 0.2 * P(ts, 0.35, Easing.in(Easing.quad)) + 0.58 * P(tt, 0.55, Easing.out(Easing.back(1.1)))
  const k = s * 2
  const i = k < 1 ? 0 : 1
  const f = k - i
  const [a, b] = [CAMINHO[i], CAMINHO[i + 1]]
  const chegou = P(tt + 0.15, 0.5)
  const esforco = 1 - chegou
  const x = a[0] + (b[0] - a[0]) * f + Math.sin(T * 27) * 2.5 * esforco
  const y = a[1] + (b[1] - a[1]) * f
  const giro = -15 * esforco + Math.sin(T * 5) * 1.4 * esforco + P(ts, 0.3) * 6 * (1 - P(tt, 0.3))
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const rad = (giro * Math.PI) / 180
  // Ponta direita do quadro, onde a corda está amarrada.
  const px = x + Math.cos(rad) * (W / 2) + Math.sin(rad) * (H * 0.55), py = y + Math.sin(rad) * (W / 2) - Math.cos(rad) * (H * 0.55)
  const folga = 34 * P(ts, 0.2) * (1 - P(tt, 0.15)) + chegou * 46
  const onda = Math.sin(T * 7) * 9

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M -20 420 L 260 330 L 470 520 L 760 300 L 1010 560 L 1250 380 L 1500 520 L 1940 300 V 1100 H -20 Z" fill="#F1EEE7" transform={`translate(${-s * 60} ${s * 26})`} />
        <path d="M -20 1010 L 250 1000 L 520 922 L 700 872 L 880 812 L 990 716 Q 1050 610 1140 600 L 1860 588 L 1950 660 V 1100 H -20 Z" fill="#E2DCCF" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
        <path d="M 330 1040 l 130 -30 M 760 960 l 110 -44 M 1120 850 l 120 -50 M 1380 760 l 150 4 M 1000 1020 l 170 -8 M 1580 930 l 140 6" stroke="#AFA691" strokeWidth={8} strokeLinecap="round" />
        <path d={`M 1800 592 L 1806 306`} stroke={cor} strokeWidth={14} strokeLinecap="round" />
        <path d={`M 1800 312 Q 1720 ${296 + onda} 1650 ${318 - onda} Q 1590 ${330 + onda} 1530 ${312 + onda} L 1536 ${418 + onda} Q 1600 ${436 + onda} 1655 ${424 - onda} Q 1730 ${402 + onda} 1802 420 Z`} fill="#F2AE2E" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
        <text x={1666} y={390} textAnchor="middle" fontSize={78} fontWeight={700} fill={cor} style={{ fontFamily: 'inherit' }}>{campos.bandeira}</text>
        <path d={`M ${px} ${py} Q ${(px + 1802) / 2} ${(py + 540) / 2 + folga + Math.sin(T * 30) * 2 * esforco} 1802 540`} fill="none" stroke="#8A5A2B" strokeWidth={12} strokeLinecap="round" />
        {Array.from({ length: 7 }, (_, n) => {
          const q = T - ts - n * 0.05
          if (q < 0 || q > 1.2) return null
          return <path key={n} d="M -16 6 L -6 -14 L 14 -8 L 16 10 Z" fill="#B9B09B" stroke={cor} strokeWidth={5} transform={`translate(${x - 120 - n * 34 - q * (220 + n * 40)} ${y - 10 - Math.sin(Math.min(1, q * 1.6) * Math.PI) * (70 + n * 9) + q * q * 260}) rotate(${-q * 420})`} />
        })}
      </svg>
      <div style={{ position: 'absolute', left: x - W / 2, top: y - H, width: W, height: H, transform: `rotate(${giro}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {[0, 1, 2, 3].map((n) => {
            const q = (T * 1.5 + n * 0.27) % 1
            const lado = n % 2 ? 1 : -1
            return <path key={n} d="M 0 -20 Q 15 4 0 12 Q -15 4 0 -20 Z" fill="#6EC4F0" stroke={cor} strokeWidth={4} opacity={esforco * Math.sin(q * Math.PI)} transform={`translate(${W / 2 + lado * (120 + q * 150)} ${-20 - Math.sin(q * Math.PI * 0.9) * 60}) rotate(${lado * 45})`} />
          })}
        </svg>
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
