import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Casa, Desenho, Mae, Menina, Pagina, Pai, Quadro, cam, limita, mix, num, pag, quica, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Lar no desfiladeiro',
  descricao: 'Página branca: um casal espera, a filha pula entre os dois, a casa cai pronta atrás deles, a aldeia brota em volta e dois paredões sobem dos lados. Para mostrar uma vida em paz antes da perda.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoFilha: num('A filha aparece em (s)', 0.68), tempoCasa: num('A casa cai em (s)', 1.54), tempoAldeia: num('A aldeia brota em (s)', 2.08), tempoParedoes: num('Os paredões sobem em (s)', 2.72) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCasa ?? 1.54, filha = P(campos.tempoFilha, 0.45, quica), casa = P(tc, 0.42, quica), par = P(campos.tempoParedoes, 0.7, quica), entra = P(0, 0.45, quica)
  const aldeia = (i: number) => P((campos.tempoAldeia ?? 2.08) + i * 0.13, 0.4, quica), sus = abalo(tc + 0.2, 9)
  const pulo = Math.abs(Math.sin(T * 5)) * 26 * filha
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={460} y={150} w={1000} h={420} transform={`translateY(${(1 - entra) * -620}px)`} />
      <Desenho>
        <g transform={`translate(0 ${(1 - par) * 900})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -40 1140 L -40 250 L 90 236 L 150 262 L 236 250 L 262 420 L 330 440 L 344 640 L 412 672 L 440 1140 Z" fill="#C27A48" /><path d="M -40 420 L 250 408 M -40 610 L 330 596 M -40 800 L 416 790" fill="none" stroke="#8F5230" strokeWidth={8} />
          <path d="M 1960 1140 L 1960 270 L 1830 244 L 1760 276 L 1672 262 L 1650 430 L 1586 452 L 1570 650 L 1506 690 L 1480 1140 Z" fill="#C27A48" /><path d="M 1960 430 L 1660 420 M 1960 620 L 1580 606 M 1960 820 L 1500 806" fill="none" stroke="#8F5230" strokeWidth={8} />
        </g>
        <path d="M -40 930 Q 480 872 960 900 T 1980 920 L 1980 1140 L -40 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
        <Casa x={610} y={905} s={0.72} q={aldeia(0)} giro={-1} cor="#CB9358" /><Casa x={1330} y={905} s={0.78} q={aldeia(1)} giro={1} cor="#CB9358" />
        {casa > 0 ? <Casa x={960} y={mix(-60, 915, casa)} s={1.25} giro={sus * 0.25} /> : null}
        {casa >= 1 ? [0, 1, 2].map((i) => { const u = (T * 0.55 + i / 3) % 1; return <circle key={i} cx={1090 + Math.sin(u * 5 + i) * 16} cy={640 - u * 130} r={(12 + u * 22) * limita((T - tc) * 2)} fill="#fff" stroke="#111" strokeWidth={5} opacity={1 - u} /> }) : null}
        <Pai x={760 + filha * -10} y={1035 - Math.abs(sus)} s={1.4} giro={3 + Math.sin(T * 2.2) * 1.5} />
        <Mae x={1160 + filha * 10} y={1035 - Math.abs(sus)} s={1.36} giro={-3 + Math.sin(T * 2 + 1) * 1.5} />
        {filha > 0 ? <Menina x={960} y={1050 - pulo} s={0.95 * filha} pose="bracos" giro={Math.sin(T * 5) * 5} /> : null}
      </Desenho>
    </Pagina>
  )
}
