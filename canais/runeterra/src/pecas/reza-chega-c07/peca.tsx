import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Desenho, num, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Reza distante',
  descricao: 'Arte em tela cheia no escuro, com poeira parada; de muito longe vem uma luz mínima, falhando, com ondas fracas, até tocar o rosto da personagem e clareá-lo um pouco. Para um chamado quase inaudível.',
  motor: 'remotion',
  campos: { ...arte, tempoChega: num('A luz parte em (s)', 3.04), palavra: txt('Palavra'), tempoPalavra: num('A palavra entra em (s)', 3.72), tempoFalha: num('A luz falha em (s)', 4.4), tempoToca: num('A luz toca o rosto em (s)', 6.2), rostoX: num('Rosto, X (0 a 1)', 0.58), rostoY: num('Rosto, Y (0 a 1)', 0.42) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoChega ?? 3.04, tf = campos.tempoFalha ?? 4.4, tt = campos.tempoToca ?? 6.2, rx = (campos.rostoX ?? 0.58) * 1920, ry = (campos.rostoY ?? 0.42) * 1080
  const surge = P(tc, 0.5), vem = P(tc, Math.max(1, tt - tc), suave), toca = P(tt, 0.6), escuro = P(0, 0.7), falha = T > tf && T < tt ? 0.55 + 0.45 * Math.abs(Math.sin(T * 7) * Math.sin(T * 3.1)) : 1, pal = P(campos.tempoPalavra, 0.6) - P(tt - 0.2, 0.8)
  const x = 70 + (rx - 70) * vem, y = 150 + (ry - 150) * vem + Math.sin(T * 2.2) * 26 * (1 - vem), r = 34 + vem * 60
  return (
    <Tela src={campos.imagem} a={a} filtro={`saturate(${1 - escuro * 0.55 + toca * 0.4}) brightness(${1 - escuro * 0.62 + toca * 0.3})`}>
      <Desenho>
        {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={rnd(i) * 1920 + Math.sin(T * 0.5 + i) * 34} cy={((rnd(i + 5) * 1080 + T * (12 + rnd(i) * 20)) % 1120) - 20} r={2 + rnd(i + 2) * 5} fill="#D9D2EE" opacity={0.28 * escuro} />)}
        {Array.from({ length: 26 }, (_, i) => { const t = i / 26; return t < vem ? <circle key={i} cx={70 + (rx - 70) * t} cy={150 + (ry - 150) * t} r={3 + t * 4} fill="#FFF1C4" opacity={0.4 * falha * (0.3 + t)} /> : null })}
        {surge > 0 && toca < 1 ? [0, 1, 2].map((i) => { const t = (T * 0.55 + i / 3) % 1; return <circle key={i} cx={x} cy={y} r={r * 0.5 + t * (90 + vem * 150)} fill="none" stroke="#FFF1C4" strokeWidth={5 * (1 - t)} opacity={0.6 * (1 - t) * surge * falha * (1 - toca)} /> }) : null}
      </Desenho>
      <Brilho x={x} y={y} r={r * 2.4 + toca * 380} o={surge * falha * (0.9 - toca * 0.35)} />
      <Texto x={x + 40} y={y + 120 + vem * 30} tam={64 + vem * 16} claro o={pal * falha * 0.92}>{campos.palavra}</Texto>
    </Tela>
  )
}
