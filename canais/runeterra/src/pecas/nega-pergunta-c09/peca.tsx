import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, pag, Pagina, Quadro, quica, Risca, solta, Texto, txt, useArte, useCena } from './base'

export const meta: MetaDaPeca = {
  nome: 'Ofendido com a pergunta',
  descricao: 'O quadro do personagem rebate para fora da tela cada palavra que tentam colar nele; uma interrogação o cutuca, ele incha de raiva, solta fumaça e a sopra para longe. Para definição pela negação com ironia.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    palavra1: txt('Palavra negada 1'), tempoPalavra1: num('Palavra 1 entra em (s)', 1.88), tempoTapa1: num('Palavra 1 é rebatida em (s)', 2.48),
    palavra2: txt('Palavra negada 2'), tempoPalavra2: num('Palavra 2 entra em (s)', 2.94), tempoTapa2: num('Palavra 2 é rebatida em (s)', 3.54),
    tempoPergunta: num('A interrogação cutuca em (s)', 3.7), tempoOfende: num('Ele se ofende em (s)', 4.38), tempoSopra: num('Sopra a interrogação em (s)', 5.58),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo, golpe } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const t1 = campos.tempoTapa1 ?? 2.48, t2 = campos.tempoTapa2 ?? 3.54, tp = campos.tempoPergunta ?? 3.7, to = campos.tempoOfende ?? 4.38, ts = campos.tempoSopra ?? 5.58
  const g1 = golpe(t1), g2 = golpe(t2), raiva = P(to, 0.7, quica), sopro = golpe(ts, 0.2, 0.5)
  const e1 = P(campos.tempoPalavra1 ?? 1.88, 0.35, quica), e2 = P(campos.tempoPalavra2 ?? 2.94, 0.35, quica), v1 = P(t1, 0.8), v2 = P(t2, 0.8), sobe = P(tp, 0.4, quica), voa = P(ts, 0.85)
  const cutuca = sobe * (1 - raiva) * Math.max(0, Math.sin((T - tp) * 15)) * 34
  const treme = raiva * (1 - voa * 0.6) * Math.sin(T * 58) * 5
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {raiva > 0 ? [0, 1, 2, 3, 4, 5].map((i) => {
          const k = ((T - to) * 1.3 + i * 0.17) % 1, l = i % 2 ? 1 : -1
          return <circle key={i} cx={960 + l * (270 + k * 230)} cy={330 - k * 110 + Math.sin(i * 3) * 24} r={(24 + k * 62) * Math.min(1, raiva)} fill="#E4E7EF" stroke="#111" strokeWidth={6} opacity={(1 - k) * Math.min(1, raiva)} />
        }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} recorte x={690} y={170} w={540} h={800} origem="50% 85%"
        transform={`translate(${-g1 * 150 + g2 * 150 + treme + sopro * 60}px, ${Math.sin(T * 2.1) * 6 + abalo(t1, 6) + abalo(t2, 6)}px) rotate(${-g1 * 9 + g2 * 9 + Math.sin(T * 1.6) * 0.8 + sopro * 4}deg) scale(${1 + raiva * 0.07 + sopro * 0.05})`}
        dentro={<div style={{ position: 'absolute', inset: 0, background: '#D62828', mixBlendMode: 'multiply', opacity: Math.min(1, raiva) * (0.34 + Math.sin(T * 12) * 0.08) }} />} />
      <Texto x={350} y={520} tam={112} o={e1 * (1 - v1)} dy={(1 - e1) * 260 - v1 * 330} dx={-v1 * 560 + abalo(t1, 10)} giro={-v1 * 70}>{campos.palavra1}</Texto>
      <Texto x={1570} y={520} tam={104} o={e2 * (1 - v2)} dy={(1 - e2) * 260 - v2 * 330} dx={v2 * 560 + abalo(t2, 10)} giro={v2 * 70}>{campos.palavra2}</Texto>
      <Texto x={1500} y={600} tam={430} o={sobe * (1 - voa)} dy={(1 - sobe) * 620 - voa * 260} dx={-cutuca + raiva * 60 + voa * 640} giro={12 - cutuca * 0.3 + raiva * 8 + voa * 200}>?</Texto>
      <Desenho>
        {[0, 1, 2].map((i) => <Risca key={i} d={`M ${1240 + i * 20} ${330 + i * 95} Q ${1400 + i * 30} ${300 + i * 110} ${1660 + i * 40} ${340 + i * 120}`} q={P(ts + i * 0.05, 0.25, solta)} o={1 - P(ts + 0.35, 0.4)} w={14} />)}
      </Desenho>
    </Pagina>
  )
}
