import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre, type Camera3D } from '../../../../../motores/remotion/base/Cena3D'

const chamadas = Object.fromEntries([1, 2].flatMap((n) => [
  [`chamada${n}`, { tipo: 'texto', rotulo: `Chamada ${n}`, padrao: '' }],
  [`tempoChamada${n}`, { tipo: 'numero', rotulo: `Chamada ${n} entra`, padrao: n * 2 }],
  [`lado${n}`, { tipo: 'numero', rotulo: `Chamada ${n}: ponto no lado`, padrao: 0.3 }],
  [`altura${n}`, { tipo: 'numero', rotulo: `Chamada ${n}: ponto na altura`, padrao: 0.8 }],
  [`comprimento${n}`, { tipo: 'numero', rotulo: `Chamada ${n}: ponto no comprimento`, padrao: 0 }],
])) as MetaDaPeca['campos']

export const meta: MetaDaPeca = {
  nome: 'Percurso no carro 3D com chamadas',
  descricao: 'Plano sequência em um carro 3D: a câmera passa por três pontos de vista e até duas chamadas ficam presas a partes do carro enquanto ela anda.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    ...chamadas,
    tempoVira: { tipo: 'numero', rotulo: 'Câmera sai do ponto do meio', padrao: 3 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 40 },
    azimuteMeio: { tipo: 'numero', rotulo: 'Ângulo no meio', padrao: 70 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 120 },
    elevacaoDe: { tipo: 'numero', rotulo: 'Altura da câmera no começo', padrao: 8 },
    elevacaoMeio: { tipo: 'numero', rotulo: 'Altura da câmera no meio', padrao: 10 },
    elevacaoAte: { tipo: 'numero', rotulo: 'Altura da câmera no fim', padrao: 20 },
    aproximacaoDe: { tipo: 'numero', rotulo: 'Aproximação no começo', padrao: 1.1 },
    aproximacaoMeio: { tipo: 'numero', rotulo: 'Aproximação no meio', padrao: 1.7 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação no fim', padrao: 2.2 },
    alvoDe: { tipo: 'numero', rotulo: 'Ponto olhado no começo', padrao: 0 },
    alvoMeio: { tipo: 'numero', rotulo: 'Ponto olhado no meio', padrao: 0.1 },
    alvoAte: { tipo: 'numero', rotulo: 'Ponto olhado no fim', padrao: -0.2 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type V3 = [number, number, number]

// A mesma conta de câmera do Cena3D, para prender a chamada a um ponto do carro (F1 com 5,6 de comprimento).
const CARRO: V3 = [1.985, 1.235, 5.6]
function projetor(cam: Camera3D) {
  const [ax, ay, az] = cam.alvo ?? [0, 0.42, 0]
  const alvo: V3 = [ax * CARRO[0], ay * CARRO[1], az * CARRO[2]]
  const lente = cam.lente ?? 60
  const dist = ((Math.max(CARRO[0], CARRO[2], (CARRO[1] * 1.12 * 1920) / 1080) / 2) * 1.16 * lente) / 18 / (cam.aproximacao ?? 1)
  const a = (cam.azimute * Math.PI) / 180
  const e = (cam.elevacao * Math.PI) / 180
  const fr: V3 = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)]
  const dir: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const cima: V3 = [dir[1] * fr[2] - dir[2] * fr[1], dir[2] * fr[0] - dir[0] * fr[2], dir[0] * fr[1] - dir[1] * fr[0]]
  const esc = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const [dx, dy] = cam.desvio ?? [0, 0]
  return (p: V3): [number, number] => {
    const r: V3 = [p[0] - alvo[0], p[1] - alvo[1], p[2] - alvo[2]]
    const k = ((lente / 36) * 1920) / (esc(r, fr) + dist)
    return [960 + dx * 1920 + esc(r, dir) * k, 540 + dy * 1080 - esc(r, cima) * k]
  }
}

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const ponto = (q: 'De' | 'Meio' | 'Ate', alt: number): Camera3D => ({ azimute: c[`azimute${q}`], elevacao: c[`elevacao${q}`], aproximacao: c[`aproximacao${q}`], alvo: [0, alt, c[`alvo${q}`]], desvio: [0, 0.12] })
  const vira = Math.min(quadros - 2, Math.max(1, (c.tempoVira ?? 3) * fps))
  const camera = f <= vira ? entre(ponto('De', 0.42), ponto('Meio', 0.5), f / vira) : entre(ponto('Meio', 0.5), ponto('Ate', 0.55), (f - vira) / Math.max(1, quadros - 1 - vira))
  const px = projetor(camera)
  const chamada = (n: 1 | 2) => {
    const t = c[`chamada${n}`]
    if (!t) return null
    const em = c[`tempoChamada${n}`] ?? n * 2
    const fica = n === 1 && c.chamada2 ? 1 - p((c.tempoChamada2 ?? 4) - 0.15, 0.4) : 1 // a primeira se recolhe quando a segunda entra
    const fio = p(em, 0.4) * fica
    const tarja = p(em + 0.15, 0.45) * fica
    if (fio <= 0) return null
    const [x, y] = px([c[`lado${n}`] ?? 0.3, c[`altura${n}`] ?? 0.8, c[`comprimento${n}`] ?? 0])
    const meia = (String(t).length * 38 + 64) / 2
    const tx = Math.min(1850 - meia, Math.max(70 + meia, x))
    const ty = Math.max(190, y - 230)
    return (
      <React.Fragment key={n}>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <path d={`M ${x} ${y} L ${x + (tx - x) * fio} ${y + (ty - y) * fio}`} stroke={escuro ? '#F4F1EA' : texto} strokeWidth={5} />
          <circle cx={x} cy={y} r={13 * fio} fill={destaque} stroke="#fff" strokeWidth={5} />
        </svg>
        <div style={{ position: 'absolute', left: tx, top: ty, transform: 'translate(-50%, -100%)', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 76, lineHeight: 1.2, padding: '10px 32px', background: n === 1 && c.chamada2 ? texto : destaque, color: '#fff', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - tarja) * 50}% 0 ${(1 - tarja) * 50}%)` }}>{t}</div>
      </React.Fragment>
    )
  }
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.17), rgba(0,0,0,.45))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      {chamada(1)}
      {chamada(2)}
    </AbsoluteFill>
  )
}
