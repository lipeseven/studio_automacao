import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'
import type { Camera3D } from '../../../../../motores/remotion/base/Cena3D'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string, padrao = '') => ({ tipo: 'texto' as const, rotulo, padrao })
const C = (rotulo: string, padrao = '') => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Lista de vistoria com o carro 3D assentado no chão',
  descricao: 'O carro em estúdio com piso visível, sombra firme e escuro de contato sob cada pneu, a câmera em um só movimento e uma lista de conferência que ganha um visto por item no ritmo da fala.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    item1: T('Item 1'),
    item2: T('Item 2'),
    item3: T('Item 3'),
    item4: T('Item 4'),
    tempoItem1: N('Item 1 entra', 0.5),
    tempoItem2: N('Item 2 entra', 1.5),
    tempoItem3: N('Item 3 entra', 2.5),
    tempoItem4: N('Item 4 entra', 3.5),
    azimuteDe: N('Ângulo no começo', 20),
    azimuteAte: N('Ângulo no fim', 62),
    elevacaoDe: N('Altura da câmera no começo', 16),
    elevacaoAte: N('Altura da câmera no fim', 11),
    aproximacaoDe: N('Aproximação no começo', 1.25),
    aproximacaoAte: N('Aproximação no fim', 1.02),
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
    forcaSombra: N('Força da sombra', 0.85),
    forcaContato: N('Escuro sob os pneus', 0.7),
    alturaDoCarro: N('Ajuste de altura do carro', 0),
    corDoFundo: C('Cor da parede'),
    corDoPiso: C('Cor do piso'),
    corDaSombra: C('Cor do escuro de contato', '#1C1712'),
    corDoVisto: C('Cor do visto'),
    raioDoPiso: N('Profundidade do piso', 8),
    eixoDianteiro: N('Posição do eixo dianteiro', 1.51),
    eixoTraseiro: N('Posição do eixo traseiro', -2.06),
    ladoDianteiro: N('Afastamento dos pneus dianteiros', 0.84),
    ladoTraseiro: N('Afastamento dos pneus traseiros', 0.8),
    medidaAltura: N('Altura total do modelo', 1.24),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type Ponto = [number, number]
const COMPRIMENTO = 5.6 // o Cena3D põe todo modelo neste comprimento, com a frente em +Z

// A mesma conta de câmera do Cena3D, para pontos do chão (y = 0). `base` é a altura do ponto mais baixo do modelo, que o Cena3D segue.
function projetor(cam: Camera3D, altura: number, base: number) {
  const [, ay, az] = cam.alvo ?? [0, 0.42, 0]
  const lente = cam.lente ?? 60
  const dist = ((COMPRIMENTO / 2) * 1.16 * lente) / 18 / Math.max(0.05, cam.aproximacao ?? 1)
  const a = (cam.azimute * Math.PI) / 180
  const e = (Math.min(89.9, Math.max(-5, cam.elevacao)) * Math.PI) / 180
  const [dx, dy] = cam.desvio ?? [0, 0]
  return (x: number, z: number): Ponto => {
    const ry = -(base + ay * altura)
    const rz = z - az * COMPRIMENTO
    const recuo = x * Math.sin(a) + rz * Math.cos(a) // quanto o ponto está para o lado da câmera
    const frente = -recuo * Math.cos(e) - ry * Math.sin(e)
    const cima = ry * Math.cos(e) - recuo * Math.sin(e)
    const k = ((lente / 36) * 1920) / Math.max(0.1, frente + dist)
    return [960 + dx * 1920 + (x * Math.cos(a) - rz * Math.sin(a)) * k, 540 + dy * 1080 - cima * k]
  }
}

const traco = (ps: Ponto[]) => `M ${ps.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ')} Z`

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const letra = escuro ? '#F4F1EA' : texto
  const parede = c.corDoFundo || (escuro ? texto : fundo)
  const piso = c.corDoPiso || (escuro ? '#2B2D30' : '#CFC9BE')
  const corSombra = c.corDaSombra || '#1C1712'
  const altura = c.alturaDoCarro ?? 0
  const camera = entre(
    { azimute: c.azimuteDe ?? 20, elevacao: c.elevacaoDe ?? 16, aproximacao: c.aproximacaoDe ?? 1.25, alvo: [0, 0.4, 0.05], desvio: [0.17, 0.05] },
    { azimute: c.azimuteAte ?? 62, elevacao: c.elevacaoAte ?? 11, aproximacao: c.aproximacaoAte ?? 1.02, alvo: [0, 0.4, 0], desvio: [0.17, 0.1] },
    f / Math.max(1, quadros - 1),
  )
  const px = projetor(camera, c.medidaAltura ?? 1.24, altura)

  // Elipse deitada no chão, já em perspectiva.
  const elipse = (x: number, z: number, meiaL: number, meioC: number) =>
    traco(Array.from({ length: 48 }, (_, i) => px(x + Math.cos((i / 24) * Math.PI) * meiaL, z + Math.sin((i / 24) * Math.PI) * meioC)))
  // Camadas concêntricas: a borda se desfaz no próprio plano do chão, sem escorregar com a câmera.
  const mancha = (id: string, x: number, z: number, meiaL: number, meioC: number, forca: number) => {
    const camadas = 16
    const cada = 1 - Math.pow(1 - Math.min(0.95, Math.max(0, forca)), 1 / camadas)
    return Array.from({ length: camadas }, (_, i) => {
      const r = 1 - (i / camadas) * 0.8
      return <path key={`${id}${i}`} d={elipse(x, z, meiaL * r, meioC * r)} fill={corSombra} fillOpacity={cada} />
    })
  }

  // O piso é um disco em volta do carro: a emenda com a parede vale para qualquer ângulo da câmera.
  const az = (camera.azimute * Math.PI) / 180
  const raio = Math.max(3.5, c.raioDoPiso ?? 8)
  const arco = Array.from({ length: 61 }, (_, i) => {
    const g = ((i - 30) / 30) * (Math.PI / 2)
    const lado = Math.sin(g) * raio
    const fundoDoArco = Math.cos(g) * raio
    return px(lado * Math.cos(az) - fundoDoArco * Math.sin(az), -lado * Math.sin(az) - fundoDoArco * Math.cos(az))
  })
  const emenda = arco[30][1]
  const chao = traco([[-3000, 1500], [-3000, arco[0][1]], ...arco, [5000, arco[60][1]], [5000, 1500]])

  const contato = c.forcaContato ?? 0.7
  const zF = c.eixoDianteiro ?? 1.51
  const zT = c.eixoTraseiro ?? -2.06
  const xF = c.ladoDianteiro ?? 0.84
  const xT = c.ladoTraseiro ?? 0.8
  const itens = [1, 2, 3, 4].map((n) => ({ t: c[`item${n}`], em: c[`tempoItem${n}`] ?? n })).filter((i) => i.t)
  const regiao = { filterUnits: 'userSpaceOnUse' as const, x: -300, y: -300, width: 2520, height: 1680 }
  return (
    <AbsoluteFill style={{ background: parede, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 60% 42%, rgba(255,255,255,.16), rgba(0,0,0,.45))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,.12) 58%)' }} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="lv-emenda" {...regiao}><feGaussianBlur stdDeviation={16} /></filter>
          <filter id="lv-luz" {...regiao}><feGaussianBlur stdDeviation={70} /></filter>
          <filter id="lv-contato" {...regiao}><feGaussianBlur stdDeviation={3} /></filter>
          <linearGradient id="lv-perto" gradientUnits="userSpaceOnUse" x1={0} y1={emenda} x2={0} y2={1080}>
            <stop offset={0} stopColor={corSombra} stopOpacity={0.1} />
            <stop offset={0.4} stopColor={corSombra} stopOpacity={0} />
            <stop offset={1} stopColor={corSombra} stopOpacity={0.14} />
          </linearGradient>
        </defs>
        <g filter="url(#lv-emenda)">
          <path d={chao} fill={piso} />
          <path d={chao} fill="url(#lv-perto)" />
        </g>
        <path d={elipse(0, 0, 3, 4)} fill="#fff" fillOpacity={escuro ? 0.14 : 0.5} filter="url(#lv-luz)" />
        <g filter="url(#lv-contato)">
          {mancha('assoalho', 0, (zF + zT) / 2, 1.05, 2.5, contato * 0.5)}
          {mancha('de', xF, zF, 0.27, 0.4, contato)}
          {mancha('dd', -xF, zF, 0.27, 0.4, contato)}
          {mancha('te', xT, zT, 0.32, 0.4, contato)}
          {mancha('td', -xT, zT, 0.32, 0.4, contato)}
        </g>
      </svg>
      <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar, y: altura }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} sombra={Math.min(1, Math.max(0, c.forcaSombra ?? 0.85))} />
      {itens.map((it, i) => {
        const k = p(it.em, 0.45)
        const visto = p(it.em + 0.3, 0.35)
        return (
          <div key={i} style={{ position: 'absolute', left: 90, top: 150 + i * 122, display: 'flex', alignItems: 'center', gap: 26, opacity: k, transform: `translateX(${(1 - k) * -60}px)`, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 74, lineHeight: 1.2, color: letra, whiteSpace: 'nowrap' }}>
            <svg width={70} height={70} viewBox="0 0 70 70">
              <rect x={4} y={4} width={62} height={62} fill="none" stroke={letra} strokeWidth={5} />
              <path d="M 16 36 L 30 51 L 56 18" fill="none" stroke={c.corDoVisto || destaque} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - visto} opacity={visto > 0 ? 1 : 0} />
            </svg>
            <span>{it.t}</span>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
