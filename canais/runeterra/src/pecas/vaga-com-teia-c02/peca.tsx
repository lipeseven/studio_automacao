import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Vaga com teia',
  descricao: 'Ao lado de uma data, um lugar vazio tracejado cheio de teia, com uma aranha pendurada; na palavra, a arte desce com peso, rasga a teia e levanta poeira. Para o que volta depois de muito tempo sumido.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: true },
    linha1: { tipo: 'texto', rotulo: 'Data: linha 1', padrao: '' }, tempoLinha1: num('Linha 1 entra em (s)', 0.3),
    linha2: { tipo: 'texto', rotulo: 'Data: linha 2', padrao: '' }, tempoLinha2: num('Linha 2 entra em (s)', 0.8),
    imagem: { tipo: 'imagem', rotulo: 'Arte que volta', padrao: '' }, tempoVolta: num('A arte volta em (s)', 2.6),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const L = 850, A = 180, W = 930, H = 800
const rnd = (i: number) => { const x = Math.sin(i * 57.3 + 4.1) * 43758.5453; return x - Math.floor(x) }

// Teia num canto: raios que abrem em leque e fios em barriga entre eles.
function Teia({ x, y, giro, r }: { x: number; y: number; giro: number; r: number }) {
  const ang = [0, 18, 38, 57, 74, 90].map((a, i) => ({ a: (a * Math.PI) / 180, r: r * (0.82 + rnd(i + r) * 0.3) }))
  let d = ang.map((p) => `M 0 0 L ${(Math.cos(p.a) * p.r).toFixed(1)} ${(Math.sin(p.a) * p.r).toFixed(1)}`).join(' ')
  for (const k of [0.25, 0.45, 0.66, 0.88]) {
    for (let i = 0; i < ang.length - 1; i++) {
      const p = ang[i], q = ang[i + 1], m = (p.a + q.a) / 2, rm = ((p.r + q.r) / 2) * k * 0.86
      d += ` M ${(Math.cos(p.a) * p.r * k).toFixed(1)} ${(Math.sin(p.a) * p.r * k).toFixed(1)} Q ${(Math.cos(m) * rm).toFixed(1)} ${(Math.sin(m) * rm).toFixed(1)} ${(Math.cos(q.a) * q.r * k).toFixed(1)} ${(Math.sin(q.a) * q.r * k).toFixed(1)}`
    }
  }
  return <path d={d} transform={`translate(${x} ${y}) rotate(${giro})`} fill="none" stroke="#8b8b93" strokeWidth={4} strokeLinecap="round" />
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const tv = campos.tempoVolta ?? 2.6
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.3 }, Math.round(tv * fps))
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const cai = P(tv, 0.5, Easing.in(Easing.quad))
  const bate = tv + 0.5, k = Math.max(0, T - bate)
  const quique = k > 0 ? -Math.abs(Math.sin(k * 11)) * Math.exp(-k * 6) * 34 : 0
  const y = (cai - 1) * 1050 + quique
  const linha = (t: string, t0: number, top: number) => {
    const p = P(t0, 0.45, Easing.out(Easing.back(1.3)))
    const tremor = k > 0 ? Math.sin(k * 40) * Math.exp(-k * 9) * 9 : 0
    return t ? <div style={{ position: 'absolute', left: 60, width: 760, top, textAlign: 'center', fontSize: 138, lineHeight: 1.25, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 110 + tremor}px)` }}>{t}</div> : null
  }
  const fio = 250 + Math.sin(T * 1.7) * 55 - P(tv, 0.25) * 420 // a aranha foge para cima quando a arte chega
  const balanco = Math.sin(T * 2.3) * 7

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {linha(campos.linha1, campos.tempoLinha1 ?? 0.3, 400)}
      {linha(campos.linha2, campos.tempoLinha2 ?? 0.8, 570)}
      {cai < 1 ? (
        <svg width={W} height={H} style={{ position: 'absolute', left: L, top: A, overflow: 'visible' }}>
          <rect x={4} y={4} width={W - 8} height={H - 8} rx={14} fill="none" stroke="#9a9a9a" strokeWidth={6} strokeDasharray="30 20" />
          <Teia x={6} y={6} giro={0} r={430} />
          <Teia x={W - 6} y={6} giro={90} r={300} />
          <Teia x={W - 6} y={H - 6} giro={180} r={380} />
          <g transform={`translate(${W * 0.56} 0) rotate(${balanco})`} stroke={cor} strokeLinecap="round" fill="none">
            <path d={`M 0 0 L 0 ${Math.max(0, fio)}`} stroke="#8b8b93" strokeWidth={4} />
            <g transform={`translate(0 ${fio + 30})`}>
              {[-1, 1].map((s) => [0, 1, 2, 3].map((i) => <path key={`${s}${i}`} d={`M ${s * 20} ${-8 + i * 7} Q ${s * (58 + i * 4)} ${-46 + i * 20 + Math.sin(T * 9 + i) * 5} ${s * (70 - i * 3)} ${-6 + i * 24 + Math.sin(T * 9 + i) * 7}`} strokeWidth={6} />))}
              <ellipse cx={0} cy={6} rx={32} ry={37} fill={cor} />
              <circle cx={-10} cy={18} r={7} fill="#fff" stroke="none" /><circle cx={10} cy={18} r={7} fill="#fff" stroke="none" />
            </g>
          </g>
        </svg>
      ) : null}
      {T >= tv ? (
        <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translateY(${y}px) rotate(${(1 - cai) * -3}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
            <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}
      {k > 0 && k < 2.2 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 26 }, (_, i) => {
            const lado = i % 2 ? 1 : -1, v = 1 - Math.exp(-k * 2.6)
            const x = L + W / 2 + lado * (W * (0.1 + rnd(i) * 0.38) + v * (40 + rnd(i + 30) * 150))
            return <circle key={i} cx={x} cy={A + H + 16 - v * rnd(i + 60) * 150} r={(14 + rnd(i + 90) * 30) * (0.4 + v)} fill="#b9b6bf" opacity={0.6 * Math.max(0, 1 - k / 2.2)} />
          })}
        </svg>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe }} /> : null}
    </AbsoluteFill>
  )
}
