import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Rabiscos de arteira',
  descricao: 'Arte em tela cheia que sobe para a tela e ganha desenhos de giz (imaginação), balança a cabeça em "não" (teimosia) e termina rabiscada, com um bigode no rosto (arte). Para apresentar crianças e encrenqueiros.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    palavra1: { tipo: 'texto', rotulo: 'Qualidade que desenha', padrao: '' }, tempo1: num('Desenhos em (s)', 1.5),
    palavra2: { tipo: 'texto', rotulo: 'Qualidade que balança', padrao: '' }, tempo2: num('Balança em (s)', 2.3),
    palavra3: { tipo: 'texto', rotulo: 'Qualidade que rabisca', padrao: '' }, tempo3: num('Rabisca em (s)', 3),
    bigodeX: num('Bigode: X (0 a 1)', 0.65), bigodeY: num('Bigode: Y (0 a 1)', 0.61),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.08),
    focoX: num('Foco X', 0.6), focoY: num('Foco Y', 0.75), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.6))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.75 })
  const t1 = campos.tempo1 ?? 1.5, t2 = campos.tempo2 ?? 2.3, t3 = campos.tempo3 ?? 3
  const sobe = P(0, 0.5)
  const nao = T > t2 ? Math.sin((T - t2) * 24) * Math.exp(-(T - t2) * 4.5) : 0
  const salto = T > t3 ? Math.exp(-(T - t3) * 7) : 0
  const giz = (d: string, t0: number, dur: number, cor: string, w = 11) => (
    <path d={d} fill="none" stroke={cor} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(t0, dur, Easing.inOut(Easing.quad))} opacity={T >= t0 ? 0.95 : 0} />
  )
  const flutua = (i: number) => `translate(${Math.sin(T * 1.7 + i) * 9} ${Math.cos(T * 2.1 + i * 2) * 11})`
  const palavra = (t: string | undefined, t0: number, y: number, giro: number, dx: number) => {
    if (!t) return null
    const e = P(t0, 0.3, peso)
    return <div style={{ position: 'absolute', left: 80 + dx, top: y, fontSize: 124, fontWeight: 700, lineHeight: 1.1, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(8), opacity: Math.min(1, e * 1.5), transform: `translateX(${(1 - e) * -420}px) rotate(${giro}deg)`, transformOrigin: '0% 50%' }}>{t}</div>
  }

  return (
    <AbsoluteFill style={{ background: '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden', transform: `translateY(${(1 - sobe) * 1080}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${nao * 60}px) rotate(${nao * 3 + salto * -2}deg) scale(${1.09 + salto * 0.05})`, transformOrigin: '60% 80%' }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
            <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <g transform={`translate(${(campos.bigodeX ?? 0.65) * 1920} ${(campos.bigodeY ?? 0.61) * 1080}) rotate(-4)`}>
                {giz('M 0 4 C 22 -24 62 -18 74 6 C 88 26 112 14 106 -12', t3 + 0.05, 0.22, '#111', 17)}
                {giz('M 0 4 C -24 -22 -62 -16 -76 8 C -90 26 -112 12 -104 -14', t3 + 0.18, 0.22, '#111', 17)}
              </g>
            </svg>
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={flutua(1)}>{giz('M 1660 130 L 1690 208 L 1772 212 L 1708 262 L 1732 342 L 1662 296 L 1594 344 L 1616 264 L 1550 214 L 1634 206 Z', 0.55, 0.5, '#FFE066')}</g>
          <g transform={flutua(3)}>{giz('M 1480 900 C 1400 780 1330 850 1390 920 C 1330 960 1390 1040 1480 930 C 1560 1040 1630 960 1570 915 C 1640 850 1560 780 1480 900 L 1482 990 M 1476 890 Q 1450 830 1430 822 M 1484 890 Q 1510 830 1534 824', t1, 0.6, '#7DF0E2')}</g>
          <g transform={flutua(5)}>{giz('M 1660 620 C 1610 616 1606 548 1664 552 C 1674 490 1764 486 1778 540 C 1846 528 1860 612 1800 622 Z M 1690 660 l -14 44 M 1740 660 l -14 44 M 1788 660 l -14 44', t1 + 0.22, 0.55, '#FF9AD5')}</g>
          <g transform={flutua(7)}>{giz('M 700 150 C 640 60 780 20 800 110 C 830 20 960 70 890 160 L 800 250 Z', t1 + 0.4, 0.45, '#FF6B6B')}</g>
          {giz('M 60 930 L 320 820 L 150 1010 L 520 850 L 330 1040 L 700 880 L 540 1050 L 860 930', t3, 0.4, '#FFE066', 20)}
          {giz('M 1150 60 C 1240 10 1260 130 1180 110 C 1110 90 1250 20 1330 70 C 1400 120 1290 160 1290 90 C 1300 20 1440 40 1450 110', t3 + 0.14, 0.4, '#7DF0E2', 18)}
        </svg>
        {palavra(campos.palavra1, t1, 300, 0, 0)}
        {palavra(campos.palavra2, t2, 480, nao * 5, nao * 40)}
        {palavra(campos.palavra3, t3, 660, -5, 0)}
      </div>
    </AbsoluteFill>
  )
}
