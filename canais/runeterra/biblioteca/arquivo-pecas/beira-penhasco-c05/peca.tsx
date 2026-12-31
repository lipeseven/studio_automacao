import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Beira do penhasco',
  descricao: 'O quadro do personagem foge aos pulos, atropela uma pilha de pergaminhos e é encurralado por sacerdotes até se equilibrar na beira de um penhasco. Para fugas que terminam sem saída.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem foge' },
    tempoFoge: num('Dispara em (s)', 1), tempoTextos: num('Pergaminhos voam em (s)', 1.5),
    tempoSacerdotes: num('Sacerdotes avançam em (s)', 3.6), tempoBeira: num('Recua até a beira em (s)', 5.4), tempoPenhasco: num('Quase cai em (s)', 5.9),
    zoomDe: num('Zoom inicial', 1.1), zoomAte: num('Zoom final', 1.4),
    focoX: num('Foco X', 0.55), focoY: num('Foco Y', 0.25), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 560, H = 380, CHAO = 850

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.3))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.4, focoY: 0.25 })
  const tf = campos.tempoFoge ?? 1, tx = campos.tempoTextos ?? 1.5, ts = campos.tempoSacerdotes ?? 3.6, tb = campos.tempoBeira ?? 5.4, tp = campos.tempoPenhasco ?? 5.9
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.45, peso)
  // Antecipação (recua), corrida em pulos, freada; depois recua diante dos sacerdotes.
  const corre = P(tf, 1.7, Easing.inOut(Easing.quad))
  const antes = P(tf - 0.3, 0.25) * (1 - P(tf, 0.2))
  const cerco = P(ts + 0.6, 0.7, peso), beira = P(tb, 0.45, peso), quase = P(tp, 0.35, peso)
  const x = 360 - antes * 45 + corre * 640 + cerco * 170 + beira * 200
  const pulo = corre > 0 && corre < 1 ? Math.abs(Math.sin(corre * Math.PI * 4)) * 74 : 0
  const treme = T > tb ? Math.sin((T - tb) * 11) * 2.2 : 0
  const giro = -antes * 7 + (corre > 0 && corre < 1 ? 6 : 0) * Math.sin(corre * Math.PI) + beira * 7 + quase * 7 + treme
  const caminhada = P(ts, 1.5, Easing.out(Easing.quad)) + 0.24 * P(tb - 0.3, 0.7)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 1480 1100 L 1560 960 L 1650 1010 L 1760 900 L 1940 1000 V 1100 Z" fill="#F1EEE7" transform={`translate(${-beira * 30} ${beira * 40})`} />
        <path d={`M -20 ${CHAO} Q 700 ${CHAO - 8} 1490 ${CHAO} L 1462 930 L 1492 990 L 1440 1100 H -20 Z`} fill="#E2DCCF" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
        <path d="M 90 930 l 150 5 M 480 1000 l 190 -6 M 860 920 l 130 5 M 1130 1000 l 160 -5" stroke="#AFA691" strokeWidth={8} strokeLinecap="round" />
        <path d={`M 1330 ${CHAO} l 22 34 l -16 30 l 30 44`} fill="none" stroke={cor} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(tp, 0.35)} opacity={T > tp ? 1 : 0} />
        {Array.from({ length: 8 }, (_, n) => {
          const q = T - tb - 0.2 - n * 0.13
          if (q < 0) return null
          return <path key={n} d="M -13 5 L -5 -12 L 12 -7 L 13 9 Z" fill="#B9B09B" stroke={cor} strokeWidth={5} transform={`translate(${1488 + n * 7 + q * 70} ${CHAO + 14 + q * q * 720}) rotate(${q * 300})`} />
        })}
        {[0, 1, 2, 3, 4].map((n) => {
          const q = interpolate(T, [tx + n * 0.05, tx + 0.95 + n * 0.09], [0, 1], lim)
          const x0 = 770 + (n % 2) * 26, y0 = CHAO - 26 - n * 40
          const X = x0 - q * (120 + n * 95), Y = y0 + (CHAO - 24 - y0) * q - Math.sin(q * Math.PI) * (330 + n * 50)
          return (
            <g key={n} transform={`translate(${X} ${Y}) rotate(${q * (360 + n * 60) * (n % 2 ? 1 : -1)})`} stroke={cor} strokeWidth={6} strokeLinejoin="round" opacity={P(0.1 + n * 0.05, 0.2)}>
              <path d="M -80 -17 Q 0 -23 80 -17 L 80 17 Q 0 23 -80 17 Z" fill="#F6E7BF" />
              <ellipse cx={-80} rx={10} ry={19} fill="#E3C987" /><ellipse cx={80} rx={10} ry={19} fill="#E3C987" />
              <path d="M -8 -20 L -8 20" stroke="#D62828" strokeWidth={13} />
            </g>
          )
        })}
        {[0, 1, 2].map((n) => {
          const px = -760 + n * 215 + caminhada * 830 + Math.max(0, n - 1) * 20
          const passo = caminhada > 0 && caminhada < 1.24 ? Math.abs(Math.sin(T * 9 + n)) * 13 : 0
          return (
            <g key={n} transform={`translate(${px} ${CHAO + 34 - passo + (n === 1 ? 22 : 0)}) rotate(${2 + beira * 4 + Math.sin(T * 9 + n) * 1.2}) scale(0.68)`} stroke={cor} strokeWidth={11} strokeLinejoin="round" strokeLinecap="round">
              <path d="M -98 20 Q -104 -360 -58 -520 Q 0 -560 60 -520 Q 106 -350 98 20 Q 0 34 -98 20 Z" fill={n === 1 ? '#B9A6E8' : '#8F7CC9'} />
              <path d="M -46 -548 Q -52 -640 0 -648 Q 52 -640 48 -548 Q 0 -512 -46 -548 Z" fill="#8A6A4A" />
              <path d="M -6 -606 l 22 9 M 24 -596 l 20 -12 M 4 -556 q 14 -10 28 0" fill="none" strokeWidth={9} />
              <path d="M -58 -628 L -84 -700 L 0 -760 L 84 -700 L 58 -628 Q 0 -652 -58 -628 Z" fill="#fff" />
              <path d={`M 60 -430 Q 130 -420 ${190 + beira * 26} ${-452 + Math.sin(T * 6 + n) * 8}`} fill="none" stroke={cor} strokeWidth={34} />
              <path d={`M 60 -430 Q 130 -420 ${190 + beira * 26} ${-452 + Math.sin(T * 6 + n) * 8}`} fill="none" stroke="#8A6A4A" strokeWidth={16} />
            </g>
          )
        })}
      </svg>
      <div style={{ position: 'absolute', left: x - W / 2, top: CHAO - H - pulo + (1 - chega) * 760, width: W, height: H, transform: `rotate(${giro}deg)`, transformOrigin: `${50 + beira * 22}% 100%` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
