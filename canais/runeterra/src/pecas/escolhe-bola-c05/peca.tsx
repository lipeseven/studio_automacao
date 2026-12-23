import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Escolhe a bola',
  descricao: 'Fileira de seis objetos: cinco ganham visto à mão; na escolha, a bola salta para o centro, cresce e derruba todos os outros. Para a escolha inútil que vence.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Foto da bola (recortada em círculo)' },
    texto: { tipo: 'texto', rotulo: 'Texto sobre os cinco', padrao: '' },
    tempoAjudam: num('Vistos em (s)', 0.5), tempoEscolhe: num('A bola salta em (s)', 2.1),
    zoomDe: num('Zoom inicial', 1.165), zoomAte: num('Zoom final', 1.165),
    focoX: num('Foco X', 0.38), focoY: num('Foco Y', 0.47), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const X = [270, 545, 820, 1375, 1650], XB = 1097, CHAO = 850

const Objeto = ({ i }: { i: number }) => (
  <g stroke="#111" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
    {i === 0 ? [[-40, -24], [42, -24], [0, -68]].map(([x, y], k) => <path key={k} transform={`translate(${x} ${y})`} d="M -56 24 L -37 -20 L 37 -20 L 56 24 Z" fill="#FFC93C" />) : null}
    {i === 1 ? <g transform="translate(0 -8)"><path d="M -15 -78 L -15 -200 L 0 -232 L 15 -200 L 15 -78 Z" fill="#DCE6F2" /><path d="M -50 -78 h 100 v 18 h -100 Z" fill="#F2AE2E" /><path d="M -10 -60 h 20 v 46 h -20 Z" fill="#7A4A25" /></g> : null}
    {i === 2 ? [{ c: '#111', w: 30 }, { c: '#E985C3', w: 17 }].map((k) => <g key={k.w} fill="none" stroke={k.c} strokeWidth={k.w}><ellipse cy={-34} rx={82} ry={26} /><ellipse cy={-60} rx={74} ry={24} /><ellipse cy={-86} rx={66} ry={22} /><path d="M 62 -80 Q 104 -120 64 -160" /></g>) : null}
    {i > 2 ? <><path d="M -74 0 V -124 H 74 V 0 Z" fill={i === 3 ? '#B9A6E8' : '#9AD6E0'} /><path d="M -84 -124 H 84 V -156 H -84 Z" fill="#fff" /><text x={0} y={-28} textAnchor="middle" fontSize={92} fontWeight={700} fill="#111" stroke="none" style={{ fontFamily: 'inherit' }}>?</text></> : null}
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.165, focoY: 0.47 })
  const ta = campos.tempoAjudam ?? 0.5, te = campos.tempoEscolhe ?? 2.1
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  // A bola agacha, salta, cai no centro já maior e quica no lugar.
  const agacha = P(te - 0.18, 0.18) * (1 - P(te, 0.08))
  const voo = interpolate(T, [te, te + 0.42], [0, 1], lim)
  const cresce = P(te + 0.05, 0.5, peso)
  const tq = te + 0.42
  const quique = T > tq ? Math.abs(Math.sin((T - tq) * 11)) * Math.exp(-(T - tq) * 5) * 90 : 0
  const amassa = T > tq ? Math.exp(-(T - tq) * 9) * 0.16 : agacha * 0.2
  const D = 190 + cresce * 400
  const bx = XB + (960 - XB) * voo, by = CHAO - Math.sin(voo * Math.PI) * 330 - quique
  const sai = P(te, 0.7, Easing.inOut(Easing.cubic))
  const chega = P(0, 0.4, peso)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', fontSize: 108, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: P(ta, 0.3) * (1 - sai), transform: `translateY(${(1 - P(ta, 0.35, peso)) * 50 - sai * 70}px)` }}>{campos.texto}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M 60 ${CHAO + 4} Q 700 ${CHAO - 6} 1100 ${CHAO + 5} T 1860 ${CHAO + 2}`} stroke={cor} strokeWidth={9} strokeLinecap="round" fill="none" />
        {X.map((x, i) => {
          const lado = x < 960 ? -1 : 1
          const q = Math.max(0, T - te - 0.3 - Math.abs(x - 960) / 9000)
          const pula = Math.sin(P(ta + i * 0.13, 0.3, (t) => t) * Math.PI) * 44
          const v = P(ta + 0.08 + i * 0.13, 0.2)
          return (
            <g key={i} transform={`translate(${x + lado * q * 1150} ${CHAO - pula - q * 900 + q * q * 2300 + (1 - chega) * 500}) rotate(${lado * q * 260 + Math.sin(T * 3 + i) * 1.6})`}>
              <Objeto i={i} />
              {v > 0 ? <path d={`${caminhoDoTraco([-46, 62], [-14, 100], i + 3, Math.min(1, v * 2.5))} ${v > 0.4 ? caminhoDoTraco([-14, 100], [58, 24], i + 13, (v - 0.4) / 0.6) : ''}`} fill="none" stroke="#2E8B57" strokeWidth={17} strokeLinecap="round" /> : null}
            </g>
          )
        })}
        <ellipse cx={bx} cy={CHAO + 14} rx={D * 0.42 * (1 - (CHAO - by) / 700)} ry={12} fill="rgba(0,0,0,0.18)" />
      </svg>
      <div style={{ position: 'absolute', left: bx - D / 2, top: by - D + (1 - chega) * 500, width: D, height: D, transform: `scale(${1 + amassa}, ${1 - amassa}) rotate(${voo * 330 + Math.sin(T * 2.4) * 5}deg)`, transformOrigin: '50% 60%' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: -3, borderRadius: '50%', border: `7px solid ${cor}` }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
