import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Desce os degraus',
  descricao: 'O quadro do personagem desce uma escada aos pulos, com uma palavra à frente, e dá de cara com sacerdotes altos que barram o caminho. Para quem leva uma notícia a quem não quer ouvir.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem desce' },
    tempoDesce: { tipo: 'numero', rotulo: 'Começa a descer em (s)', padrao: 1.8 },
    palavra: { tipo: 'texto', rotulo: 'Palavra que ele leva', padrao: '' },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra parte em (s)', padrao: 2.7 },
    tempoSacerdotes: { tipo: 'numero', rotulo: 'Sacerdotes entram em (s)', padrao: 3.4 },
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
const W = 700, H = 420

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.3))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.2 })
  const td = campos.tempoDesce ?? 1.8, ts = campos.tempoSacerdotes ?? 3.4, tp = campos.tempoPalavra ?? 2.7
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  // Dois pulos, um por degrau: sobe um pouco, cai com peso e amassa de leve.
  let x = 230, y = 150, giro = Math.sin(T * 3) * 0.6 * (1 - P(td, 0.2)), amassa = 0
  ;[td, td + 0.48].forEach((t) => {
    const q = interpolate(T, [t, t + 0.4], [0, 1], lim)
    x += q * 185
    y += 130 * q * q - Math.sin(q * Math.PI) * 58
    giro += Math.sin(q * Math.PI) * 5
    if (T > t + 0.4) amassa += Math.exp(-(T - t - 0.4) * 10) * 0.07
  })
  const chega = P(0, 0.6, Easing.out(Easing.cubic))
  const sac = [0, 1, 2].map((i) => P(ts + i * 0.12, 0.5, peso))
  const recua = P(ts + 0.25, 0.4, peso)
  x -= recua * 26
  const pal = P(tp, 0.3, peso), leva = P(tp + 0.1, 0.6)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M -20 576 Q 380 570 742 576 L 738 704 Q 850 700 930 706 L 926 836 Q 1400 830 1950 838 L 1950 1100 L -20 1100 Z" fill="#E7E2D6" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
        <path d="M 60 640 l 120 6 M 300 780 l 150 -4 M 520 920 l 110 6 M 120 960 l 90 -4 M 1500 960 l 160 4 M 1080 1010 l 90 -6" stroke="#B5AD9B" strokeWidth={7} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', left: x, top: y + (1 - chega) * -640, width: W, height: H, transform: `rotate(${giro}deg) scale(${1 + amassa}, ${1 - amassa})`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
      </div>
      {campos.palavra ? <div style={{ position: 'absolute', left: 560 + leva * 260 - recua * 110, top: 884, fontSize: 112, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', color: cor, opacity: Math.min(1, pal), transform: `scale(${0.7 + 0.3 * pal}) rotate(${-recua * 4}deg)`, transformOrigin: '0% 50%' }}>{campos.palavra}</div> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {[1440, 1620, 1800].map((px, i) => sac[i] > 0 ? (
          <g key={i} transform={`translate(${px + (1 - sac[i]) * 640} ${i === 1 ? 960 : 1000}) rotate(${-recua * 3 + Math.sin(T * 2 + i) * 0.7})`} stroke={cor} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
            <path d="M -98 20 Q -104 -360 -58 -520 Q 0 -560 60 -520 Q 106 -350 98 20 Q 0 34 -98 20 Z" fill={i === 1 ? '#F2AE2E' : '#E9C872'} />
            <path d="M -8 -520 L -14 12 M 14 -520 L 20 12" stroke="#fff" strokeWidth={12} />
            <path d="M -46 -548 Q -52 -640 0 -648 Q 52 -640 48 -548 Q 0 -512 -46 -548 Z" fill="#8A6A4A" />
            <path d="M -30 -596 l 22 8 M 8 -588 l 24 -10 M -16 -556 q 14 -10 30 0" fill="none" strokeWidth={7} />
            <path d="M -58 -624 L -84 -720 L -38 -676 L 0 -760 L 38 -676 L 84 -720 L 58 -624 Q 0 -650 -58 -624 Z" fill="#fff" />
            <circle cx={0} cy={-686} r={14} fill="#F2AE2E" strokeWidth={6} />
          </g>
        ) : null)}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
