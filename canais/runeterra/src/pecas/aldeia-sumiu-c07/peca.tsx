import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, CASA, Desenho, PORTA, Tela, cam, limita, mix, num, quica, rnd, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Aldeia que sumiu',
  descricao: 'Arte de paisagem vazia em tela cheia: o contorno tracejado das casas que existiam ali aparece por um instante, se desfaz em areia e só sobra entulho. Para lugares que foram apagados.',
  motor: 'remotion',
  campos: { ...cam(), tempoLembra: num('O contorno das casas aparece em (s)', 0.36), tempoDesfaz: num('As casas viram areia em (s)', 1.42), tempoEntulho: num('O entulho cai em (s)', 2.18) },
}

const CASAS = [[610, 905, 0.9], [960, 925, 1.45], [1330, 905, 0.95]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDesfaz ?? 1.42, te = campos.tempoEntulho ?? 2.18, some = P(td, 0.9, suave)
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {CASAS.map(([x, y, s], i) => {
          const q = P((campos.tempoLembra ?? 0.36) + i * 0.1, 0.4)
          return q > 0 && some < 1 ? (
            <g key={x} transform={`translate(${x} ${y}) scale(${s} ${s * (1 - some * 0.75)}) skewX(${some * (i - 1 || 0.5) * 18})`} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={q * (1 - some)}>
              {[CASA, PORTA].map((d) => <g key={d}><path d={d} stroke="#111" strokeWidth={17 / s} strokeDasharray="26 24" /><path d={d} stroke="#fff" strokeWidth={9 / s} strokeDasharray="26 24" /></g>)}
            </g>
          ) : null
        })}
        {some > 0 ? Array.from({ length: 90 }, (_, i) => {
          const [x, y, s] = CASAS[i % 3], u = limita((T - td - rnd(i) * 0.5) / 0.75), px = x + (rnd(i + 200) - 0.5) * 310 * s, py = y - rnd(i + 400) * 220 * s
          return u > 0 && u < 1 ? <circle key={i} cx={px + u * 70} cy={mix(py, y + 14, u * u)} r={5 + rnd(i + 9) * 8} fill={AREIA} stroke="#7A5526" strokeWidth={2} opacity={1 - u * u * u} /> : null
        }) : null}
        {Array.from({ length: 9 }, (_, i) => {
          const q = P(te + i * 0.035, 0.32, quica), x = 560 + i * 98 + rnd(i) * 50, y = 925 + rnd(i + 5) * 60
          return q > 0 ? <path key={i} transform={`translate(${x} ${mix(y - 330, y, q)}) rotate(${rnd(i + 2) * 70 - 35}) scale(${0.8 + rnd(i + 7) * 0.7})`} d="M -44 -20 L 30 -26 L 46 8 L 18 24 L -40 18 Z" fill="#B47F48" stroke="#111" strokeWidth={6} strokeLinejoin="round" opacity={limita(q * 3)} /> : null
        })}
      </Desenho>
    </Tela>
  )
}
