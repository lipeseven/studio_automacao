import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, Midia, num, quica, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Panela de pressão',
  descricao: 'Reação em tela cheia que treme cada vez mais, solta vapor pelos lados e, na palavra, salta para a câmera com riscos de explosão. Para reações de raiva quando o roteiro é irônico.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Reação', padrao: '' }, ...cam(), tempoVapor: num('O vapor começa em (s)', 0.4), tempoExplode: num('A raiva explode em (s)', 1.4) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVapor ?? 0.4, te = campos.tempoExplode ?? 1.4, sobe = P(tv, te - tv, (t) => t * t), boom = P(te, 0.28, quica)
  const treme = (sobe * 9 + boom * 10) * Math.sin(T * 75)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#5A1414' }}>
      <AbsoluteFill style={{ transform: `translate(${treme}px, ${treme * 0.6}px) scale(${1.03 + sobe * 0.05 + boom * 0.32})`, transformOrigin: `${(campos.focoX ?? 0.5) * 100}% ${(campos.focoY ?? 0.4) * 100}%` }}><Midia src={campos.imagem} a={a} filtro={`saturate(${1 + boom * 0.5})`} /></AbsoluteFill>
      <Desenho>
        {[-1, 1].map((m) => Array.from({ length: 6 }, (_, i) => {
          const k = ((T - tv) * 1.7 + i / 6) % 1
          return T > tv + i * 0.1 ? <circle key={`${m}${i}`} cx={960 + m * (470 + k * 520)} cy={520 - k * 210 + Math.sin(i * 3) * 40} r={(34 + k * 96) * (0.7 + sobe * 0.5)} fill="#fff" stroke="#111" strokeWidth={7} opacity={0.92 * (1 - k)} /> : null
        }))}
        {boom > 0 ? Array.from({ length: 22 }, (_, i) => { const g = i * 0.2856, r = 780 + Math.sin(T * 40 + i * 2) * 50; return <path key={i} d={`M ${960 + Math.cos(g) * r} ${540 + Math.sin(g) * r * 0.62} L ${960 + Math.cos(g - 0.035) * 1500} ${540 + Math.sin(g - 0.035) * 1200} L ${960 + Math.cos(g + 0.035) * 1500} ${540 + Math.sin(g + 0.035) * 1200} Z`} fill="#fff" stroke="#111" strokeWidth={5} opacity={Math.min(1, boom)} /> }) : null}
      </Desenho>
    </AbsoluteFill>
  )
}
