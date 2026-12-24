import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Peça que cai e turbo menor',
  descricao: 'Um pedaço da foto da máquina se solta e cai, deixando um buraco tracejado; depois uma roda rola para a tela, encolhe e gira cada vez mais rápido ao lado de um medidor com dois ponteiros. Para explicar peça removida e a solução.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da máquina' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.14), focoX: num('Foco X', 0.45), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    pecaX: num('Peça: esquerda (0 a 1)', 0.372), pecaY: num('Peça: topo (0 a 1)', 0.375), pecaL: num('Peça: largura (0 a 1)', 0.2), pecaA: num('Peça: altura (0 a 1)', 0.265),
    rotuloPeca: txt('Rótulo da peça', 'peça elétrica'), tempoMarca: num('Contorno da peça em (s)', 1.86), tempoCai: num('A peça cai em (s)', 3.38),
    drama: txt('Palavra do problema', 'LARGAR VIROU DRAMA'), tempoDrama: num('Palavra do problema em (s)', 5.2),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da roda' },
    zoomDe2: num('Roda: zoom inicial', 1), zoomAte2: num('Roda: zoom final', 1), focoX2: num('Roda: foco X', 0.55), focoY2: num('Roda: foco Y', 0.6), focoXAte2: num('Roda: foco X final', -1), focoYAte2: num('Roda: foco Y final', -1),
    tempoRoda: num('Roda chega em (s)', 6.62), titulo: txt('Título da solução', 'TURBO MENOR'), tempoMenor: num('Roda encolhe em (s)', 8.16),
    tempoGiro: num('Giro acelera em (s)', 8.94), nota: txt('Anotação do medidor', 'acorda antes'),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A, fundo: F } = identidade.paleta
  const q = Math.round(c.tempoRoda * fps)
  const e1 = enquadre(cam(c), frame, q, { zoomAte: 1.14, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1, focoY: 0.6 }, q)
  const x = c.pecaX * 1920, y = c.pecaY * 1080, w = c.pecaL * 1920, h = c.pecaA * 1080
  const cai = Math.max(0, t - c.tempoCai)
  const marca = suave(t, c.tempoMarca, c.tempoMarca + 0.6)
  const tranco = t > c.tempoDrama ? Math.sin((t - c.tempoDrama) * 38) * 12 * Math.exp(-(t - c.tempoDrama) * 3) : 0
  const entra = freia(t, c.tempoRoda, 0.8)
  const D = 900 - 340 * bate(t, c.tempoMenor, 0.6)
  const g = Math.max(0, t - c.tempoGiro)
  const giro = (1 - entra) * 260 + t * 40 + 430 * g * g
  const rx = 620 + (1 - entra) * 1900
  const contorno = `M${x + 6} ${y + 4} Q${x + w / 2} ${y - 9} ${x + w - 4} ${y + 5} Q${x + w + 8} ${y + h / 2} ${x + w - 5} ${y + h - 4} Q${x + w / 2} ${y + h + 8} ${x + 5} ${y + h - 6} Q${x - 8} ${y + h / 2} ${x + 6} ${y + 4} Z`
  const agulha = (v: number, cor: string, l: number, tam: number) => <line x1={0} y1={0} x2={tam} y2={0} stroke={cor} strokeWidth={l} strokeLinecap="round" transform={`rotate(${-210 + v * 240})`} />
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#E9E9E9' }}>
      <div style={{ position: 'absolute', width: 1920, height: 1080, transform: `translateX(${tranco}px) rotate(${tranco * 0.05}deg) scale(${e1.z * 1.02})`, transformOrigin: e1.origem }}>
        <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 1920, height: 1080, objectFit: 'cover', objectPosition: e1.origem }} />
        <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, background: '#E4E4E4', opacity: r(cai, 0, 0.03) }} />
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          <path d={contorno} fill="none" stroke="#14161C" strokeWidth={15} strokeDasharray="30 18" opacity={marca} />
          <path d={contorno} fill="none" stroke={A} strokeWidth={8} strokeDasharray="30 18" opacity={marca} />
        </svg>
        <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', transform: `translate(${cai * 90}px, ${-260 * cai + 1150 * cai * cai}px) rotate(${cai * 65}deg)`, opacity: r(t, c.tempoCai - 0.02, c.tempoCai) * (1 - r(cai, 1.3, 1.5)), boxShadow: '0 20px 40px rgba(0,0,0,.4)' }}>
          <Img src={staticFile(c.imagem)} style={{ position: 'absolute', left: -x, top: -y, width: 1920, height: 1080, maxWidth: 'none', objectFit: 'cover', objectPosition: e1.origem }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 900, top: 150, transform: `translateX(-50%) rotate(-3deg) scale(${bate(t, c.tempoMarca + 0.2, 0.5)})`, fontSize: 92, fontWeight: 700, color: A, whiteSpace: 'nowrap', opacity: 1 - suave(t, c.tempoDrama - 0.5, c.tempoDrama - 0.1), ...borda(7) }}>{c.rotuloPeca}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 840, textAlign: 'center', transform: `rotate(-2deg) scale(${bate(t, c.tempoDrama, 0.6)})`, fontSize: 136, lineHeight: 1, fontWeight: 700, whiteSpace: 'nowrap', ...borda(10) }}>{c.drama}</div>

      <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 1960}px)`, background: `radial-gradient(circle at 32% 45%, #333947, ${F} 65%)` }}>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>{Array.from({ length: 14 }, (_, i) => <line key={i} x1={((i * 160 - t * 40) % 2240 + 2240) % 2240 - 160} x2={((i * 160 - t * 40) % 2240 + 2240) % 2240 - 160} y1={0} y2={1080} stroke="#fff" strokeWidth={2} opacity={0.06} />)}</svg>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: rx - D / 2, top: 580 - D / 2, width: D, height: D, borderRadius: '50%', overflow: 'hidden', transform: `rotate(${giro}deg)`, border: '12px solid #fff', boxSizing: 'border-box' }}>
        <Img src={staticFile(c.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e2.origem, transform: `scale(${e2.z})`, transformOrigin: e2.origem }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        <circle cx={620} cy={580} r={450} fill="none" stroke={A} strokeWidth={8} strokeDasharray="34 22" opacity={suave(t, c.tempoMenor, c.tempoMenor + 0.3)} transform={`rotate(${t * 4} 620 580)`} />
        <g transform={`translate(1480 660) scale(${bate(t, c.tempoMenor + 0.1, 0.6)})`}>
          <path d="M-277 160 A320 320 0 1 1 277 160" fill="none" stroke="#474d5b" strokeWidth={34} strokeLinecap="round" />
          <path d="M-277 160 A320 320 0 1 1 277 160" fill="none" stroke={V} strokeWidth={34} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - suave(g, 0, 0.75)} opacity={r(g, 0, 0.05)} />
          {agulha(suave(g, 0.1, 3.2), '#8e95a5', 12, 215)}
          {agulha(suave(g, 0, 0.75) + (g > 0.7 ? Math.sin(t * 40) * 0.008 : 0), '#fff', 18, 270)}
          <circle r={34} fill="#fff" />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 1420, top: 140, transform: `translateX(-50%) scale(${bate(t, c.tempoMenor - 0.3, 0.55)})`, fontSize: 118, fontWeight: 700, whiteSpace: 'nowrap', ...borda(8) }}>{c.titulo}</div>
      <div style={{ position: 'absolute', left: 1480, top: 880, transform: `translateX(-50%) rotate(-3deg) scale(${bate(t, c.tempoGiro + 0.3, 0.5)})`, fontSize: 84, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(6) }}>{c.nota}</div>
    </AbsoluteFill>
  )
}
