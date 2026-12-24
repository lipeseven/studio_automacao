import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Do quarto ao primeiro',
  descricao: 'Sob a foto, uma faixa de pista vista de cima mostra o carro em destaque costurando os outros até a ponta, enquanto a posição gira de quarto para primeiro. Para ultrapassagens numa largada.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    zoomDe: num('Zoom inicial', 1.55), zoomAte: num('Zoom final', 1.2), focoX: num('Foco X', 0.2), focoY: num('Foco Y', 0.6), focoXAte: num('Foco X final', 0.62), focoYAte: num('Foco Y final', 0.95),
    lugar: txt('Lugar', 'AUSTRÁLIA'), tempoLugar: num('Lugar em (s)', 0.44),
    nome: txt('Piloto', 'LECLERC'), tempoNome: num('Piloto em (s)', 1.34),
    tempoArranca: num('Começa a ultrapassar em (s)', 2.68), tempoChega: num('Chega à ponta em (s)', 3.84),
    marco: txt('Marco final', 'CURVA 1'), tempoMarco: num('Marco final em (s)', 4.2),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

const Carro = ({ x, y, cor, g = 0 }: any) => (
  <g transform={`translate(${x} ${y}) rotate(${g})`}>
    <ellipse cx={0} cy={12} rx={128} ry={44} fill="rgba(0,0,0,.4)" />
    {[[-78, -46], [-78, 24], [62, -44], [62, 24]].map(([a, b], i) => <rect key={i} x={a} y={b} width={46} height={22} rx={7} fill="#08090b" />)}
    <rect x={-124} y={-38} width={18} height={76} rx={4} fill="#111" />
    <path d="M-110 -14 L-60 -26 L10 -22 L40 -9 L112 -7 L112 7 L40 9 L10 22 L-60 26 L-110 14 Z" fill={cor} stroke="#fff" strokeWidth={3} />
    <rect x={104} y={-42} width={18} height={84} rx={5} fill={cor} stroke="#fff" strokeWidth={2} />
    <ellipse cx={-4} cy={0} rx={18} ry={11} fill="#111" />
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.2, focoY: 0.8 })
  const p = suave(t, c.tempoArranca, c.tempoChega + 0.15)
  const sobe = (1 - bate(t, 0.1, 0.7)) * 420
  const pista = t * 700 + 1500 * p
  const onda = Math.sin(p * Math.PI * 3)
  const yv = 158 + onda * 62
  const outros = [[1330, 96], [1050, 218], [760, 96]]
  const marco = 2100 - 560 * bate(t, c.tempoMarco, 0.6)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,22,28,.55), rgba(20,22,28,0) 35%)' }} />
      <svg width={1920} height={360} viewBox="0 0 1920 360" style={{ position: 'absolute', top: 740, transform: `translateY(${sobe}px)`, overflow: 'visible' }}>
        <rect y={0} width={1920} height={360} fill="#2A2D35" />
        {Array.from({ length: 26 }, (_, i) => <rect key={i} x={(((i * 80 - pista) % 2080) + 2080) % 2080 - 90} y={-10} width={81} height={24} fill={i % 2 ? '#fff' : V} />)}
        {Array.from({ length: 11 }, (_, i) => <rect key={i} x={(((i * 200 - pista) % 2200) + 2200) % 2200 - 140} y={154} width={90} height={8} fill="#fff" opacity={0.45} />)}
        <rect x={marco} y={14} width={26} height={330} fill={A} />
        {outros.map(([x, y], i) => <Carro key={i} x={x - p * (150 + i * 40) + Math.sin(t * 2 + i) * 8} y={y} cor={['#6d7484', '#8a90a0', '#565c6b'][i]} />)}
        <Carro x={430 + 1010 * p + Math.sin(t * 9) * 3} y={yv} cor={V} g={Math.cos(p * Math.PI * 3) * 9 * (p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0)} />
      </svg>
      <div style={{ position: 'absolute', left: 90, top: 70, transform: `rotate(-2deg) scale(${bate(t, c.tempoLugar, 0.5)})`, transformOrigin: '0 50%', fontSize: 84, fontWeight: 700, ...borda(6) }}>{c.lugar}</div>
      <div style={{ position: 'absolute', left: 90, top: 180, transform: `scale(${bate(t, c.tempoNome, 0.5)})`, transformOrigin: '0 50%', fontSize: 130, lineHeight: 1.1, fontWeight: 700, ...borda(9) }}>{c.nome}</div>
      <div style={{ position: 'absolute', right: 90, top: 60, width: 400, height: 300, overflow: 'hidden', transform: `scale(${bate(t, c.tempoArranca - 0.15, 0.5) * (1 + 0.14 * Math.sin(Math.PI * r(t, c.tempoChega, c.tempoChega + 0.35)))})` }}>
        <div style={{ transform: `translateY(${-900 * p}px)` }}>{[4, 3, 2, 1].map((n) => <div key={n} style={{ height: 300, lineHeight: '300px', textAlign: 'center', fontSize: 250, fontWeight: 700, color: n === 1 ? V : '#fff', ...borda(13) }}>{n}º</div>)}</div>
      </div>
      <div style={{ position: 'absolute', left: marco - 40, top: 640, transform: `translateX(-50%) scale(${bate(t, c.tempoMarco, 0.5)})`, fontSize: 82, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(6) }}>{c.marco}</div>
    </AbsoluteFill>
  )
}
