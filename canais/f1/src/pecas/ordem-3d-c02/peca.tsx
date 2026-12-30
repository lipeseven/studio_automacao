import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'
import type { Camera3D } from '../../../../../motores/remotion/base/Cena3D'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const M = (rotulo: string) => ({ tipo: 'modelo' as const, rotulo })

export const meta: MetaDaPeca = {
  nome: 'Ordem de forças em estúdio',
  descricao: 'Três modelos 3D em diagonal, do primeiro ao terceiro: a câmera passa por um de cada vez, a etiqueta com a posição acende sobre ele, e no fim ela recua e mostra a fila inteira.',
  motor: 'remotion',
  campos: {
    modelo: M('Primeiro'), modelo2: M('Segundo'), modelo3: M('Terceiro'),
    nome1: T('Nome do primeiro'), nome2: T('Nome do segundo'), nome3: T('Nome do terceiro'),
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    destacado: N('Posição em destaque', 3),
    tempoNome1: N('Primeiro entra', 0.7), tempoNome2: N('Segundo entra', 2.1), tempoNome3: N('Terceiro entra', 3.8),
    tempoRecuo: N('Fila inteira', 5.4),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type V3 = [number, number, number]
const LUGAR: [number, number][] = [[-2.3, 2.6], [0, 0], [2.3, -2.6]] // lado e comprimento de cada carro
const CAIXA: V3 = [6.58, 1.24, 10.8] // conjunto dos três, com 5,6 de comprimento cada

// A mesma conta de câmera do Cena3D, para prender as etiquetas aos carros.
function naTela(cam: Camera3D, q: V3): [number, number] {
  const [ax, ay, az] = cam.alvo!
  const dist = ((CAIXA[2] / 2) * 1.16 * 60) / 18 / cam.aproximacao!
  const a = (cam.azimute * Math.PI) / 180
  const e = (cam.elevacao * Math.PI) / 180
  const r: V3 = [q[0] - ax * CAIXA[0], q[1] - ay * CAIXA[1], q[2] - az * CAIXA[2]]
  const frente = -r[0] * Math.sin(a) * Math.cos(e) - r[1] * Math.sin(e) - r[2] * Math.cos(a) * Math.cos(e)
  const direita = r[0] * Math.cos(a) - r[2] * Math.sin(a)
  const cima = -r[0] * Math.sin(a) * Math.sin(e) + r[1] * Math.cos(e) - r[2] * Math.cos(a) * Math.sin(e)
  const k = ((60 / 36) * 1920) / (frente + dist)
  return [960 + direita * k, 540 + cam.desvio![1] * 1080 - cima * k]
}

export function Peca({ campos: c, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const suave = Easing.inOut(Easing.cubic)
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const tempos = [c.tempoNome1 ?? 0.7, c.tempoNome2 ?? 2.1, c.tempoNome3 ?? 3.8]
  const passos = [p(tempos[1] - 0.5, 1.1, suave), p(tempos[2] - 0.5, 1.1, suave), p(c.tempoRecuo ?? 5.4, 1.1, suave)]
  const vai = (vs: number[]) => vs[0] + (vs[1] - vs[0]) * passos[0] + (vs[2] - vs[1]) * passos[1] + (vs[3] - vs[2]) * passos[2]
  const deriva = f / fps
  const camera: Camera3D = {
    azimute: vai([24, 18, 12, 6]) - deriva * 0.5,
    elevacao: vai([9, 10, 11, 17]),
    aproximacao: vai([2.05, 2.1, 2.15, 1.3]),
    lente: 60,
    alvo: [vai([-0.33, 0, 0.33, 0]), 0.6, vai([0.25, 0, -0.23, 0.02])],
    desvio: [0, 0.08],
  }
  const letra: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  const modelos = [c.modelo, c.modelo2, c.modelo3].map((arquivo: string, i) => ({ arquivo, x: LUGAR[i][0], z: LUGAR[i][1] }))
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.16), rgba(0,0,0,.4))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      <Cena3D modelos={modelos} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      {[0, 1, 2].map((i) => {
        const nome = String(c[`nome${i + 1}`] ?? '')
        const k = p(tempos[i], 0.5)
        if (!nome || k <= 0) return null
        const [x, y] = naTela(camera, [LUGAR[i][0], 1.45, LUGAR[i][1]])
        const meia = (nome.length * 29 + 150) / 2
        // Fora do quadro a etiqueta some aos poucos; dentro dele, respeita a margem.
        const vis = k * interpolate(x, [-260, 120, 1800, 2180], [0, 1, 1, 0], K)
        const cor = i + 1 === c.destacado ? destaque : texto
        return (
          <div key={i} style={{ position: 'absolute', left: Math.min(1850 - meia, Math.max(70 + meia, x)), top: Math.max(180, y), transform: 'translate(-50%, -100%)', opacity: vis }}>
            <div style={{ display: 'flex', alignItems: 'stretch', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - k) * 100}% 0 0)` }}>
              <div style={{ ...letra, background: cor, color: '#fff', fontSize: 66, padding: '8px 24px' }}>{i + 1}</div>
              <div style={{ ...letra, background: '#fff', color: texto, fontSize: 66, padding: '8px 26px' }}>{nome}</div>
            </div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
