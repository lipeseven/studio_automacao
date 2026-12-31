import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, pag, Pagina, Quadro, quica, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Xis que caem do grupo',
  descricao: 'Arte de grupo num quadro largo: cada integrante leva um X à mão, um por vez; na virada, o quadro dá um pulo e todos os X despencam. Para um grupo de fracassados que recomeça junto.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    pontos: txt('Rostos na arte (x,y de 0 a 1, separados por ;)'),
    temposXis: txt('Instante de cada X (s, separados por espaço)'),
    tamanhoXis: num('Tamanho do X (px)', 62),
    tempoCaem: num('Os X caem em (s)', 3.74),
  },
}

const L = 200, A = 140, W = 1520, H = 855

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [fx, fy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const pontos = String(campos.pontos ?? '').split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite))
  const tempos = String(campos.temposXis ?? '').split(/\s+/).filter(Boolean).map(Number)
  const tc = campos.tempoCaem ?? 3.74, r = campos.tamanhoXis ?? 62
  const d = Math.max(0, T - tc)
  const pulo = d > 0 ? Math.abs(Math.sin(d * 7)) * Math.exp(-d * 3.6) * 60 : 0
  // Cada X que bate dá um tranco curto no quadro.
  const tranco = tempos.reduce((s, t) => (T > t + 0.2 ? s + Math.exp(-(T - t - 0.2) * 12) * Math.sin((T - t) * 60) * 5 : s), 0)
  const giro = d > 0 ? Math.sin(d * 9) * Math.exp(-d * 4) * 1.6 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${tranco}px, ${-pulo}px) rotate(${giro}deg)` }}>
        <Quadro src={campos.imagem} a={a} x={L} y={A} w={W} h={H} />
      </div>
      <Desenho>
        {pontos.map(([u, v], i) => {
          const t = tempos[i] ?? 1.4 + i * 0.2
          const x = L + fx * W + (u - fx) * W * a.z, y = A + fy * H + (v - fy) * H * a.z
          const c = Math.max(0, d - i * 0.05)
          const q1 = P(t, 0.13), q2 = P(t + 0.12, 0.13), e = P(t, 0.3, quica)
          return (
            <g key={i} transform={`translate(${x + tranco + c * (i % 2 ? 130 : -130)} ${y - c * 520 + c * c * 2300}) rotate(${c * (i % 2 ? 210 : -170)}) scale(${0.8 + 0.2 * e})`}>
              {[{ w: 32, k: '#fff' }, { w: 19, k: identidade.paleta.destaque ?? '#E3172D' }].map((k) => (
                <g key={k.w}>
                  <Traco de={[-r, -r * 0.9]} ate={[r, r]} q={q1} s={i * 3 + 2} cor={k.k} w={k.w} />
                  <Traco de={[r * 0.95, -r]} ate={[-r, r * 0.9]} q={q2} s={i * 5 + 4} cor={k.k} w={k.w} />
                </g>
              ))}
            </g>
          )
        })}
      </Desenho>
    </Pagina>
  )
}
