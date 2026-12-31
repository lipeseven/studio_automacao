import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Filhote } from '../ninhada-abriga-c05/base'
import { Brilho, Desenho, Tela, cam, limita, mix, naTela, num, solta, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Feras que hesitam',
  descricao: 'Arte em tela cheia: feras do Vazio avançam pelos dois lados do pé da tela, freiam quando a lâmina da arte acende e recuam encolhidas. Para inimigos que reconhecem uma arma.',
  motor: 'remotion',
  campos: { ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778), tempoAvanca: num('As feras avançam em (s)', 0.44), tempoFreia: num('As feras freiam em (s)', 1.58), tempoLamina: num('A lâmina acende em (s)', 2.26), tempoHesita: num('As feras recuam em (s)', 2.94), pontaX: num('Ponta da lâmina: X na arte (0 a 1)', 0.04), pontaY: num('Ponta da lâmina: Y na arte (0 a 1)', 0.5), caboX: num('Cabo da lâmina: X na arte (0 a 1)', 0.41), caboY: num('Cabo da lâmina: Y na arte (0 a 1)', 0.35) },
}

const FERAS = [[140, 1070, 2.2], [470, 1090, 2.7], [830, 1100, 2], [1800, 1070, 2.3], [1480, 1092, 2.8], [1130, 1104, 1.9]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), onde = naTela(a, campos.proporcaoArte || 1.7778)
  const ta = campos.tempoAvanca ?? 0.44, tf = campos.tempoFreia ?? 1.58, th = campos.tempoHesita ?? 2.94, acende = P(campos.tempoLamina, 0.35, solta)
  const p0 = onde(campos.pontaX ?? 0.04, campos.pontaY ?? 0.5), p1 = onde(campos.caboX ?? 0.41, campos.caboY ?? 0.35), pulsa = acende * (0.75 + 0.25 * Math.sin(T * 14))
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 - acende * 0.18})`}>
      {acende > 0 ? [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => <Brilho key={u} x={mix(p0[0], p1[0], u)} y={mix(p0[1], p1[1], u)} r={150 + 40 * pulsa} o={pulsa * 0.6} cor="214,120,255" />) : null}
      <Desenho>
        {acende > 0 ? <path d={`M ${p0[0]} ${p0[1]} L ${mix(p0[0], p1[0], acende)} ${mix(p0[1], p1[1], acende)}`} stroke="#FBE6FF" strokeWidth={8} strokeLinecap="round" opacity={pulsa * 0.8} /> : null}
        <g style={{ filter: 'drop-shadow(0 0 9px #C98BFF)' }}>
          {FERAS.map(([x, y, s], i) => {
            const k = i < 3 ? 1 : -1, vem = P(ta - 0.2 + (i % 3) * 0.12, Math.max(0.4, tf - ta + 0.1), solta), foge = P(th + (i % 3) * 0.05, 0.6, suave), medo = foge * Math.sin(T * 50 + i) * 4
            const freia = Math.sin(limita((T - tf) / 0.35) * Math.PI) * 26
            return vem > 0 ? <Filhote key={i} x={mix(x - k * 1000, x, vem) + k * freia - k * foge * 210 + medo} y={y + foge * 26} s={s} q={1 - foge * 0.2} vira={k} T={Math.min(T, th)} i={i} corre={1 - limita((T - tf) / 0.2)} /> : null
          })}
        </g>
      </Desenho>
    </Tela>
  )
}
