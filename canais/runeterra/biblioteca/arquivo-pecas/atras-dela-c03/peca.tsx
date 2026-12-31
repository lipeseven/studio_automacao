import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.3), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Atrás dela na encosta',
  descricao: 'Encosta desenhada: um círculo sobe na frente deixando pegadas, um quadro vem atrás aos saltos, e na palavra uma cúpula de luz se abre sobre o da frente e rebate as pedras que rolam. Para perseguir alguém para proteger.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    imagem: { tipo: 'imagem', rotulo: 'Quem vai atrás (quadro)', padrao: '' }, ...cam('', 'Quadro'),
    imagem2: { tipo: 'imagem', rotulo: 'Quem vai na frente (círculo)', padrao: '' }, ...cam('2', 'Círculo'),
    nome1: txt('Nome de quem vai na frente'), nome2: txt('Nome de quem vai atrás'),
    tempoParte: num('A da frente parte em (s)', 0.7),
    tempoSegue: num('A de trás aparece em (s)', 2),
    tempoProtege: num('A cúpula se abre em (s)', 3.4),
  },
}

const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const solo = (x: number) => 1040 - 0.3 * x + Math.sin(x / 130) * 12
const D = 230, W = 560, H = 430

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.2 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.3 })
  const tf = campos.tempoParte ?? 0.7, ts = campos.tempoSegue ?? 2, tp = campos.tempoProtege ?? 3.4
  const entra = p(0, 0.45, Easing.out(Easing.back(1.2)))
  // Passos: arranca, cansa, arranca de novo.
  const passos = (t: number, n: number) => { const k = Math.min(n - 1, Math.floor(t * n)); return (k + Easing.inOut(Easing.quad)(Math.min(1, (t * n - k) * 1.3))) / n }
  const uD = passos(p(tf, tp - tf, Easing.linear), 6), uL = passos(p(ts, Math.max(0.4, tp - ts), Easing.linear), 4)
  const xD = 430 + uD * 1010, xL = -420 + uL * 1290
  const yD = solo(xD) - D / 2 - Math.abs(Math.sin(uD * 6 * Math.PI)) * 34 + (1 - entra) * 900
  const yL = solo(xL) - H - Math.abs(Math.sin(uL * 4 * Math.PI)) * 46
  const cup = p(tp, 0.35, Easing.out(Easing.back(1.8)))
  const R = 215

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <path d={`M ${1000 - T * 14} 900 L ${1330 - T * 14} 420 L ${1420 - T * 14} 500 L ${1610 - T * 14} 190 L ${1760 - T * 14} 380 L ${2010 - T * 14} 260 L 2010 900 Z`} fill="#DDE3F0" stroke="#A9B4CC" strokeWidth={5} strokeLinejoin="round" />
        <path d={`M -20 1100 ${Array.from({ length: 50 }, (_, i) => `L ${i * 40 - 20} ${solo(i * 40 - 20)}`).join(' ')} L 1940 1100 Z`} fill="#B9A58C" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
        {Array.from({ length: 13 }, (_, i) => 440 + i * 80).filter((x) => x < xD - 60).map((x, i) => <ellipse key={x} cx={x} cy={solo(x) + 24 + (i % 2) * 15} rx={15} ry={8} fill={cor} opacity={0.55} />)}
        {[0, 1, 2, 3].map((i) => {
          const t = T - (tp - 0.3 + i * 0.3)
          if (t <= 0) return null
          const bate = (2010 - (xD + R)) / 950
          const q = Math.max(0, t - bate)
          const x = q > 0 ? xD + R + q * 520 : 2010 - t * 950
          const y = q > 0 ? solo(xD + R) - 45 - q * 1150 + 1500 * q * q : solo(x) - 45 - Math.abs(Math.sin(t * 13)) * 50
          return <path key={i} d="M -40 12 L -26 -30 L 14 -40 L 42 -8 L 28 32 L -14 38 Z" transform={`translate(${x} ${y}) rotate(${-t * 520}) scale(${0.8 + (i % 3) * 0.25})`} fill="#8C7A66" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
        })}
        {cup > 0 ? (
          <g transform={`translate(${xD} ${solo(xD) - 90}) scale(${cup}) rotate(-15)`}>
            <path d={`M ${-R} 60 A ${R} ${R} 0 1 1 ${R} 60 Z`} fill="rgba(255,205,80,0.3)" stroke="#E8A016" strokeWidth={15} strokeLinejoin="round" />
            <path d={`M ${-R + 40} 10 A ${R - 40} ${R - 40} 0 0 1 -40 ${-R + 65}`} fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" opacity={0.6 + 0.4 * Math.sin(T * 14)} />
          </g>
        ) : null}
      </svg>
      {campos.imagem2 ? (
        <div style={{ position: 'absolute', left: xD - D / 2, top: yD - D / 2, width: D, height: D, transform: `rotate(${Math.sin(T * 9) * 3}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#222' }}><Img src={staticFile(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a2.origem, transform: `scale(${a2.z})`, transformOrigin: a2.origem }} /></div>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '8px solid #111' }} />
          {campos.nome1 ? <div style={{ position: 'absolute', left: -150, right: -150, top: D - 36, textAlign: 'center', fontSize: 70, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(5) }}>{campos.nome1}</div> : null}
        </div>
      ) : null}
      {campos.imagem ? (
        <div style={{ position: 'absolute', left: xL - W / 2, top: yL, width: W, height: H, transform: `rotate(${-8 + Math.sin(uL * 8 * Math.PI) * 5}deg)`, transformOrigin: '50% 100%' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}><Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a1.origem, transform: `scale(${a1.z})`, transformOrigin: a1.origem }} /></div>
          <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
          {campos.nome2 ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 12, textAlign: 'center', fontSize: 80, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(6) }}>{campos.nome2}</div> : null}
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
