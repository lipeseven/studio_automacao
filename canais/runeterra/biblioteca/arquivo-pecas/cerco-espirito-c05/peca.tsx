import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Cerco ao espírito',
  descricao: 'Aparição luminosa em tela cheia diante de uma multidão em silhueta: um menino grita, todos correm para os lados e lanças de guardas avançam das bordas. Para mal-entendidos que viram pânico.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte da aparição (fundo escuro)' },
    tempoAponta: num('O menino aponta em (s)', 0.8),
    grito: { tipo: 'texto', rotulo: 'Grito do menino', padrao: '' }, tempoGrito: num('Grito em (s)', 1.4),
    tempoCorre: num('Todos correm em (s)', 2.3), tempoGuardas: num('Lanças entram em (s)', 3.6), tempoAtaca: num('Lanças atacam em (s)', 4),
    alvoX: num('Alvo das lanças: X (0 a 1)', 0.52), alvoY: num('Alvo das lanças: Y (0 a 1)', 0.55),
    zoomDe: num('Zoom inicial', 1.1), zoomAte: num('Zoom final', 1.35),
    focoX: num('Foco X', 0.3), focoY: num('Foco Y', 0.9), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 4.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.6))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.35, focoY: 0.9 })
  const ta = campos.tempoAponta ?? 0.8, tg = campos.tempoGrito ?? 1.4, tc = campos.tempoCorre ?? 2.3, tl = campos.tempoGuardas ?? 3.6, tk = campos.tempoAtaca ?? 4
  const ax = (campos.alvoX ?? 0.52) * 1920, ay = (campos.alvoY ?? 0.55) * 1080
  const golpe = T > tk ? Math.abs(Math.sin((T - tk) * 7)) * 90 : 0
  const susto = T > tk ? Math.exp(-(T - tk) * 3) : 0
  const g = P(tg, 0.3, peso), gs = P(tc + 0.35, 0.7, Easing.inOut(Easing.cubic))

  const pessoa = (i: number, x: number, menino = false) => {
    const lado = x < 960 ? -1 : 1
    const q = Math.max(0, T - tc - rnd(i) * 0.22)
    const corre = q * 520 + q * q * 900
    const pulo = q > 0 ? Math.abs(Math.sin(q * 17 + i)) * 46 : Math.abs(Math.sin(T * 2 + i)) * 5
    const recua = P(tg + rnd(i + 9) * 0.15, 0.2) * 18
    const k = (menino ? 0.95 : 1.22) + rnd(i + 3) * 0.18
    const braco = P(ta, 0.25, peso)
    return (
      <g key={i} transform={`translate(${x + lado * (corre + recua)} ${1110 - pulo}) scale(${k}) rotate(${lado * Math.min(1, q * 5) * 13})`} stroke="#CFC6FF" strokeWidth={5} fill="#2A2352" strokeLinejoin="round" strokeLinecap="round">
        <path d="M -52 0 Q -62 -150 -34 -178 Q 0 -196 34 -178 Q 62 -150 52 0 Z" fill={menino ? '#4A3E8C' : '#2A2352'} />
        <circle cy={-222} r={43} fill={menino ? '#4A3E8C' : '#2A2352'} />
        {menino ? <path d={`M 34 -150 L ${34 + 84 * braco} ${-150 - 82 * braco}`} strokeWidth={22} /> : null}
        {!menino && q > 0 ? <path d={`M -40 -150 L ${-84} ${-232 + Math.sin(T * 22 + i) * 18} M 40 -150 L 84 ${-232 - Math.sin(T * 22 + i) * 18}`} strokeWidth={17} /> : null}
      </g>
    )
  }

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${Math.sin(T * 50) * 13 * susto}px, ${Math.sin(T * 1.8) * 16}px)`, filter: `brightness(${0.95 + 0.1 * Math.sin(T * 3)})` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        </div>
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {[120, 330, 780, 1010, 1230, 1450, 1660, 1840].map((x, i) => pessoa(i, x))}
        {pessoa(20, 560, true)}
        {Array.from({ length: 10 }, (_, i) => {
          const lado = i % 2 ? 1 : -1
          const e = P(tl + i * 0.035, 0.4, peso)
          if (e <= 0) return null
          const bx = 960 + lado * 1080, by = 250 + Math.floor(i / 2) * 200
          const g2 = (Math.atan2(ay - by, ax - bx) * 180) / Math.PI
          const dist = Math.hypot(ax - bx, ay - by)
          const ponta = (dist - 370) * e + (i % 3 ? golpe : golpe * 0.6)
          return (
            <g key={i} transform={`translate(${bx} ${by}) rotate(${g2})`} stroke="#111" strokeWidth={6} strokeLinejoin="round">
              <path d={`M -200 -11 H ${ponta} V 11 H -200 Z`} fill="#8A5A2B" /><path d={`M ${ponta} -31 L ${ponta + 112} 0 L ${ponta} 31 L ${ponta + 16} 0 Z`} fill="#E6EDF5" />
            </g>
          )
        })}
      </svg>
      {campos.grito ? (
        <div style={{ position: 'absolute', left: 70, top: 600, padding: '20px 44px 26px', background: '#fff', border: '7px solid #111', borderRadius: 48, fontSize: 96, fontWeight: 700, lineHeight: 1.1, color: '#111', whiteSpace: 'nowrap', opacity: Math.min(1, g * 1.6) * (1 - gs), transform: `translateY(${-gs * 60}px) scale(${0.5 + 0.5 * g}) rotate(-4deg)`, transformOrigin: '75% 140%' }}>
          {campos.grito}
          <svg width={90} height={80} style={{ position: 'absolute', left: '64%', top: '100%', marginTop: -6, overflow: 'visible' }}><path d="M 0 0 Q 20 40 8 74 Q 54 46 66 0" fill="#fff" stroke="#111" strokeWidth={7} strokeLinejoin="round" /></svg>
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
