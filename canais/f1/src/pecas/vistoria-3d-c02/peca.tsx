import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'
import type { Camera3D } from '../../../../../motores/remotion/base/Cena3D'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string, padrao = '') => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Vistoria do modelo por pontos',
  descricao: 'Plano sequência em volta do modelo 3D: a câmera passa por vários pontos de vista e, em cada um, uma chamada presa ao modelo diz o que foi encontrado ali.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    temposCamera: T('Instantes da câmera', '0 1.5 3 4'),
    pontosCamera: T('Pontos de vista', '120,14,2,0.5,-0.2; 85,9,1.8,0.35,0; 40,9,1.3,0.4,0.05; 30,9,1.25,0.4,0'),
    item1: T('Chamada 1'), lugar1: T('Lugar da chamada 1', '0,0.9,-1'),
    item2: T('Chamada 2'), lugar2: T('Lugar da chamada 2', '0.7,0.4,0.5'),
    item3: T('Chamada 3'), lugar3: T('Lugar da chamada 3', '0,0.5,2'),
    tempoItem1: N('Chamada 1 entra', 0.2), tempoItem2: N('Chamada 2 entra', 1.5), tempoItem3: N('Chamada 3 entra', 3),
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type V3 = [number, number, number]
const nums = (s: unknown, sep: RegExp) => String(s ?? '').split(sep).map((x) => Number(x.trim())).filter(Number.isFinite)

// Curva única por todos os pontos (cúbica monótona): a câmera não para nem passa do ponto no caminho.
function curva(ts: number[], vs: number[], t: number) {
  const n = ts.length
  if (n < 2 || t <= ts[0]) return vs[0]
  if (t >= ts[n - 1]) return vs[n - 1]
  const h = ts.slice(1).map((x, i) => Math.max(0.001, x - ts[i]))
  const d = h.map((x, i) => (vs[i + 1] - vs[i]) / x)
  const m = vs.map((_, i) => (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i] + h[i - 1])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])))
  let i = 0
  while (t > ts[i + 1]) i++
  const u = (t - ts[i]) / h[i]
  return (2 * u ** 3 - 3 * u ** 2 + 1) * vs[i] + (u ** 3 - 2 * u ** 2 + u) * h[i] * m[i] + (3 * u ** 2 - 2 * u ** 3) * vs[i + 1] + (u ** 3 - u ** 2) * h[i] * m[i + 1]
}

// A mesma conta de câmera do Cena3D, para prender as chamadas ao carro (5,6 de comprimento).
const CARRO: V3 = [1.985, 1.235, 5.6]
function naTela(cam: Camera3D, q: V3): [number, number] {
  const [ax, ay, az] = cam.alvo ?? [0, 0.42, 0]
  const lente = cam.lente ?? 60
  const dist = ((CARRO[2] / 2) * 1.16 * lente) / 18 / (cam.aproximacao ?? 1)
  const a = (cam.azimute * Math.PI) / 180
  const e = (cam.elevacao * Math.PI) / 180
  const r: V3 = [q[0] - ax * CARRO[0], q[1] - ay * CARRO[1], q[2] - az * CARRO[2]]
  const frente = -r[0] * Math.sin(a) * Math.cos(e) - r[1] * Math.sin(e) - r[2] * Math.cos(a) * Math.cos(e)
  const direita = r[0] * Math.cos(a) - r[2] * Math.sin(a)
  const cima = -r[0] * Math.sin(a) * Math.sin(e) + r[1] * Math.cos(e) - r[2] * Math.cos(a) * Math.sin(e)
  const k = ((lente / 36) * 1920) / (frente + dist)
  const [dx, dy] = cam.desvio ?? [0, 0]
  return [960 + dx * 1920 + direita * k, 540 + dy * 1080 - cima * k]
}

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const t = f / fps
  const p = (de: number, d: number) => interpolate(f, [de * fps, (de + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const pontos = String(c.pontosCamera ?? '').split(';').map((s) => nums(s, /,/)).filter((v) => v.length === 5)
  const ts = nums(c.temposCamera, /\s+/).slice(0, pontos.length)
  const v = (i: number) => curva(ts, pontos.slice(0, ts.length).map((q) => q[i]), t)
  const camera: Camera3D = { azimute: v(0), elevacao: v(1), aproximacao: v(2), alvo: [0, v(3), v(4)], desvio: [0, 0.1] }
  const itens = [1, 2, 3].filter((n) => c[`item${n}`])
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.16), rgba(0,0,0,.4))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      {itens.map((n, i) => {
        const lugar = nums(c[`lugar${n}`], /,/)
        const [x, y] = naTela(camera, (lugar.length === 3 ? lugar : [0, 0.8, 0]) as V3)
        const entra = p(c[`tempoItem${n}`] ?? 0, 0.45)
        const proximo = itens[i + 1]
        const vis = entra * (proximo ? 1 - p((c[`tempoItem${proximo}`] ?? 99) - 0.2, 0.3) : 1)
        if (vis <= 0) return null
        const meia = (String(c[`item${n}`]).length * 38 + 72) / 2
        const tx = Math.min(1850 - meia, Math.max(70 + meia, x))
        const base = Math.max(200, Math.min(y - 130, 330))
        return (
          <div key={n} style={{ position: 'absolute', inset: 0, opacity: vis }}>
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
              <line x1={x} y1={y} x2={x + (tx - x) * entra} y2={y + (base - y) * entra} stroke={escuro ? fundo : texto} strokeWidth={5} />
              <circle cx={x} cy={y} r={14 * entra} fill={destaque} stroke="#fff" strokeWidth={5} />
            </svg>
            <div style={{ position: 'absolute', left: tx, top: base, transform: 'translate(-50%, -100%)' }}>
              <div style={{ clipPath: `inset(0 ${(1 - entra) * 100}% 0 0)`, background: destaque, color: '#fff', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 80, lineHeight: 1.2, padding: '10px 36px', whiteSpace: 'nowrap' }}>{c[`item${n}`]}</div>
            </div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
