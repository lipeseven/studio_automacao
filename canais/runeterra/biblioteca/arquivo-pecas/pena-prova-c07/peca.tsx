import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Cidade, Desenho, mix, num, Pena, quica, suave, Tela, TOPOS, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Pena que vira prova',
  descricao: 'Uma pena luminosa desce do céu até o punho do personagem em tela cheia; depois ele a ergue, ela cresce e acende uma a uma as janelas da cidade. Para provas mostradas a todo mundo.',
  motor: 'remotion',
  campos: { ...arte, tempoDesce: num('A pena desce em (s)', 0.36), tempoErgue: num('A pena sobe em (s)', 2.52), tempoCidade: num('A cidade acende em (s)', 3.3), maoX: num('Mão, X (0 a 1)', 0.2), maoY: num('Mão, Y (0 a 1)', 0.76) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDesce ?? 0.36, te = campos.tempoErgue ?? 2.52, tc = campos.tempoCidade ?? 3.3, mx = (campos.maoX ?? 0.2) * 1920, my = (campos.maoY ?? 0.76) * 1080
  const desce = P(td, 1.5, suave), ergue = P(te, 0.8, quica), sobe = P(te + 0.1, 0.7, quica), luz = P(tc, 0.9)
  const x = mix(mx + 420 * (1 - desce) + Math.sin(T * 2.4) * 90 * (1 - desce), 1340, ergue), y = mix(-140 + desce * (my + 60), 330, ergue) + Math.sin(T * 2) * 8
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 - ergue * 0.28})`}>
      <Desenho>
        {luz > 0 ? Array.from({ length: 12 }, (_, i) => { const an = i * 0.5236 + T * 0.22, r = 1500 * luz; return <path key={i} d={`M ${x} ${y} L ${x + Math.cos(an) * r} ${y + Math.sin(an) * r} L ${x + Math.cos(an + 0.16) * r} ${y + Math.sin(an + 0.16) * r} Z`} fill="rgba(255,226,140,0.2)" /> }) : null}
        <Cidade sobe={sobe} alt={0.6} cor="#141826" acesa={(i) => P(tc + ((i * 5) % 11) * 0.09, 0.3)} />
      </Desenho>
      {TOPOS.map(([tx, h], i) => <Brilho key={i} x={tx} y={1090 - h * 0.36} r={130} o={P(tc + ((i * 5) % 11) * 0.09, 0.3) * 0.45} />)}
      <Brilho x={x} y={y} r={230 + ergue * 160 + luz * 90 + Math.sin(T * 6) * 14} o={P(td, 0.4) * 0.85} />
      <Desenho><g transform={`translate(${x} ${y}) rotate(${Math.sin(T * 2.4) * 34 * (1 - desce) + 14 - ergue * 6}) scale(${1.2 + ergue * 1.5})`}><Pena cor="#FFF1C4" /></g></Desenho>
    </Tela>
  )
}
