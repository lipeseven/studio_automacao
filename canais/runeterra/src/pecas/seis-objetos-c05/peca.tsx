import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Seis objetos do céu',
  descricao: 'Arte em tela cheia com seis bolhas que descem do céu em volta do personagem; quatro revelam o objeto na palavra e duas ficam em mistério. Para ofertas e escolhas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    imagem2: { tipo: 'imagem', rotulo: 'Foto da bola (recortada em círculo)' },
    tempoLuz: num('Luz desce do céu em (s)', 0.6), tempoBolhas: num('Bolhas descem em (s)', 1.7),
    nome1: { tipo: 'texto', rotulo: 'Nome do ouro', padrao: 'ouro' }, tempo1: num('Ouro aparece em (s)', 3.5),
    nome2: { tipo: 'texto', rotulo: 'Nome da espada', padrao: 'espada' }, tempo2: num('Espada aparece em (s)', 4.4),
    nome3: { tipo: 'texto', rotulo: 'Nome da corda', padrao: 'corda' }, tempo3: num('Corda aparece em (s)', 5.3),
    nome4: { tipo: 'texto', rotulo: 'Nome da bola', padrao: 'bola' }, tempo4: num('Bola aparece em (s)', 6.7),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    zoomDe2: num('Bola: zoom', 1.165), zoomAte2: num('Bola: zoom final', 1.165), focoX2: num('Bola: foco X', 0.38), focoY2: num('Bola: foco Y', 0.47), focoXAte2: num('Bola: foco X no fim', -1), focoYAte2: num('Bola: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const LUGAR: [number, number][] = [[250, 210], [180, 545], [270, 860], [1670, 210], [1740, 545], [1650, 860]]
const R = 142

const Ouro = () => (
  <g stroke="#111" strokeWidth={6} strokeLinejoin="round">
    {[[-34, 40], [40, 46], [2, 4]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d="M -52 20 L -34 -20 L 34 -20 L 52 20 Z" fill="#FFC93C" />)}
    <path d="M -22 -6 L 18 -6" stroke="#FFF1B8" strokeWidth={8} strokeLinecap="round" />
    <path d="M 0 -78 l 7 18 l 18 7 l -18 7 l -7 18 l -7 -18 l -18 -7 l 18 -7 Z" fill="#fff" strokeWidth={4} />
  </g>
)
const Espada = () => (
  <g transform="rotate(38)" stroke="#111" strokeWidth={6} strokeLinejoin="round">
    <path d="M -14 34 L -14 -72 L 0 -102 L 14 -72 L 14 34 Z" fill="#DCE6F2" /><path d="M 0 -84 L 0 30" stroke="#8FA3BD" />
    <path d="M -46 34 Q 0 22 46 34 L 44 50 Q 0 42 -44 50 Z" fill="#F2AE2E" /><path d="M -9 48 h 18 v 38 h -18 Z" fill="#7A4A25" /><circle cy={95} r={12} fill="#F2AE2E" />
  </g>
)
const Corda = () => (
  <g fill="none" strokeLinecap="round">
    {[{ c: '#111', w: 27 }, { c: '#E985C3', w: 15 }].map((k) => (
      <g key={k.w} stroke={k.c} strokeWidth={k.w}><ellipse cy={26} rx={72} ry={30} /><ellipse cy={4} rx={66} ry={28} /><ellipse cy={-18} rx={60} ry={26} /><path d="M 58 -14 Q 96 -46 60 -76" /></g>
    ))}
  </g>
)

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.8))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.165, focoY: 0.47 })
  const luz = P(campos.tempoLuz ?? 0.6, 0.8)
  const tb = campos.tempoBolhas ?? 1.7
  const revela = [campos.tempo1 ?? 3.5, 999, campos.tempo3 ?? 5.3, campos.tempo2 ?? 4.4, 999, campos.tempo4 ?? 6.7]
  const nomes = [campos.nome1, '', campos.nome3, campos.nome2, '', campos.nome4]

  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, opacity: luz * (0.75 + 0.12 * Math.sin(T * 3)), transform: `translateY(${(1 - luz) * -500}px)`, mixBlendMode: 'screen', background: 'linear-gradient(180deg, rgba(255,186,120,0.75) 0%, rgba(214,110,220,0.4) 30%, rgba(90,60,200,0) 72%)' }} />
      {LUGAR.map(([x, y], i) => {
        const desce = P(tb + i * 0.09, 1, Easing.out(Easing.poly(4)))
        const e = P(revela[i], 0.35, peso)
        const bate = T > revela[i] ? Math.exp(-(T - revela[i]) * 6) * Math.sin((T - revela[i]) * 22) : 0
        const X = x + Math.sin(T * 1.3 + i * 1.7) * 12, Y = y + Math.cos(T * 1.6 + i * 2.1) * 14 - (1 - desce) * 1250
        return (
          <div key={i} style={{ position: 'absolute', left: X - R, top: Y - R, width: R * 2, height: R * 2, transform: `scale(${1 + bate * 0.13}, ${1 - bate * 0.09})` }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle at 35% 28%, rgba(255,255,255,0.95) 0%, rgba(255,240,250,${0.55 + 0.3 * Math.min(1, e)}) 26%, rgba(170,130,255,${0.45 + 0.25 * Math.min(1, e)}) 72%, rgba(255,150,220,0.85) 100%)`, border: '6px solid #fff', boxShadow: '0 0 46px rgba(255,170,240,0.8)' }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150, fontWeight: 700, color: '#fff', textShadow: contorno(7), opacity: 1 - Math.min(1, e), transform: `rotate(${Math.sin(T * 2.4 + i) * 9}deg)` }}>?</div>
            {i === 5 ? (
              <div style={{ position: 'absolute', left: R - 96, top: R - 96, width: 192, height: 192, borderRadius: '50%', overflow: 'hidden', transform: `scale(${e}) rotate(${(1 - e) * -200 + Math.sin(T * 3) * 10}deg)` }}>
                <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
              </div>
            ) : (
              <svg width={R * 2} height={R * 2} viewBox="-142 -142 284 284" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                <g transform={`scale(${e}) rotate(${(1 - e) * -50 + Math.sin(T * 2 + i) * 4})`}>{i === 0 ? <Ouro /> : i === 3 ? <Espada /> : i === 2 ? <Corda /> : null}</g>
              </svg>
            )}
            {nomes[i] ? <div style={{ position: 'absolute', left: -100, right: -100, top: R * 2 - 70, textAlign: 'center', fontSize: 78, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(6), opacity: Math.min(1, e), transform: `translateY(${(1 - e) * 40}px)` }}>{nomes[i]}</div> : null}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
