import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Surge no salão',
  descricao: 'Arte com dois estados do mesmo lugar empilhados (vazio em cima, ocupado embaixo): em tela cheia, um círculo de ritual se desenha no pedestal vazio, a figura se materializa de baixo para cima e a sombra desce e apaga a luz. Para rituais, retornos e invocações.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte com os dois estados empilhados', padrao: '' },
    proporcaoArte: num('Proporção da arte inteira (largura ÷ altura)', 0.8866),
    zoomDe: num('Zoom inicial', 1.7), zoomAte: num('Zoom final', 1.2),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y (só a metade de cima)', 0.27),
    focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', 0.08),
    pedestalX: num('Centro do círculo, X (0 a 1 da arte)', 0.5), pedestalY: num('Centro do círculo, Y (0 a 1 da metade)', 0.9),
    raio: num('Raio do círculo (px)', 390),
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' }, tempoNome: num('Nome entra em (s)', 0.6), tempoSaiNome: num('Nome sai em (s)', 2.8),
    tempoCirculo: num('O círculo se desenha em (s)', 3), tempoSurge: num('A figura surge em (s)', 4.7), tempoEscurece: num('A sombra desce em (s)', 6.4),
    corMagia: { tipo: 'cor', rotulo: 'Cor da magia', padrao: '#B26BFF' },
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

// Elipse de traço à mão, que passa um pouco do começo.
const elipse = (cx: number, cy: number, rx: number, ry: number, s: number) =>
  Array.from({ length: 61 }, (_, k) => {
    const a = s + (k / 60) * Math.PI * 2.06
    const r = 1 + Math.sin(a * 3 + s) * 0.018 + (k / 60) * 0.02
    return `${k ? 'L' : 'M'} ${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r).toFixed(1)}`
  }).join(' ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = suave) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.27 })
  const [fx, fy] = origem.split(' ').map((v) => parseFloat(v) / 100)
  const H = 1920 / (campos.proporcaoArte ?? 0.8866), M = H / 2
  const X = fx * (1920 - 1920 / z), Y = fy * (H - 1080 / z)
  const tc = campos.tempoCirculo ?? 3, ts = campos.tempoSurge ?? 4.7, te = campos.tempoEscurece ?? 6.4
  const cor = campos.corMagia ?? '#B26BFF'
  const cx = (campos.pedestalX ?? 0.5) * 1920, cy = (campos.pedestalY ?? 0.9) * M, R = campos.raio ?? 390
  const circ = P(tc, 1.1), surge = P(ts, 1.5), noite = P(te, 1.7)
  const pulsa = 0.8 + 0.2 * Math.sin(T * 4.4)
  const nome = P(campos.tempoNome ?? 0.6, 0.4, Easing.out(Easing.cubic)), sai = P(campos.tempoSaiNome ?? 2.8, 0.8)
  const corte = surge * 125 - 20
  const mascara = `linear-gradient(to top, #000 ${corte}%, transparent ${corte + 18}%)`
  const topo = M * (1 - surge)

  return (
    <AbsoluteFill style={{ background: '#0d0a18', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: H, transformOrigin: '0 0', transform: `scale(${z}) translate(${-X}px, ${-Y}px)` }}>
        <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: H }} />
        {surge > 0 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: M, overflow: 'hidden', WebkitMaskImage: mascara, maskImage: mascara }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 0, top: -M, width: 1920, height: H }} />
          </div>
        ) : null}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: M, background: '#2b1450', mixBlendMode: 'multiply', opacity: 0.55 * circ }} />
        <div style={{ position: 'absolute', left: cx - R * 1.6, top: cy - R * 1.1, width: R * 3.2, height: R * 1.6, opacity: circ * 0.6 * pulsa, mixBlendMode: 'screen', background: `radial-gradient(ellipse at 50% 68%, ${cor} 0%, transparent 62%)` }} />
        <svg width={1920} height={M} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {[{ r: 1, s: 0.4 }, { r: 0.78, s: 2.6 }].map((e, i) => {
            const q = P(tc + i * 0.3, 1.1)
            return q > 0 ? [[18, cor, 0.45], [6, '#fff', 0.95]].map(([w, c, o]) => (
              <path key={`${i}${w}`} d={elipse(cx, cy, R * e.r, R * 0.085 * e.r, e.s)} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - q} fill="none" strokeLinecap="round" stroke={c as string} strokeWidth={w as number} opacity={(o as number) * pulsa} />
            )) : null
          })}
          {/* faixa de luz que sobe junto com a figura */}
          {surge > 0 && surge < 1 ? <ellipse cx={cx} cy={topo} rx={R * 1.05} ry={26} fill={cor} opacity={Math.sin(surge * Math.PI) * 0.45} /> : null}
          {circ > 0 ? Array.from({ length: 34 }, (_, i) => {
            const v = 0.22 + rnd(i) * 0.3
            const k = (T * v + rnd(i + 60)) % 1
            const x = cx + (rnd(i + 120) - 0.5) * R * 1.9 + Math.sin(T * 1.7 + i) * 22
            return <circle key={i} cx={x} cy={cy - k * 760} r={3 + rnd(i + 200) * 6} fill={i % 3 ? cor : '#fff'} opacity={circ * Math.sin(k * Math.PI) * 0.8} />
          }) : null}
        </svg>
      </div>
      {/* a sombra desce devagar e encobre a luz da janela */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1700, transform: `translateY(${(noite - 1) * 1700}px)`, background: 'linear-gradient(180deg, rgba(12,8,26,0.93) 0%, rgba(12,8,26,0.78) 45%, rgba(12,8,26,0) 100%)' }} />
      {noite > 0 ? <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: noite * 0.5 * pulsa, background: `radial-gradient(ellipse 38% 55% at 50% 62%, ${cor}, transparent 100%)` }} /> : null}
      {campos.nome ? <div style={{ position: 'absolute', left: 0, right: 0, top: 830, textAlign: 'center', fontSize: 118, lineHeight: 1.25, fontWeight: 700, color: '#fff', textShadow: contorno(7), opacity: nome * (1 - sai), transform: `translateY(${(1 - nome) * -70 + sai * 50}px)` }}>{campos.nome}</div> : null}
    </AbsoluteFill>
  )
}
