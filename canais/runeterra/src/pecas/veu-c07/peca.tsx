import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Desenho, num, OURO, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Véu de santa e assombração',
  descricao: 'Um véu translúcido desce sobre o rosto da arte em tela cheia; uma metade acende com auréola e a outra escurece com névoa e olhos que piscam, uma palavra para cada. Para figuras de duas leituras.',
  motor: 'remotion',
  campos: { ...arte, tempoVeu: num('O véu desce em (s)', 0.6), nome: txt('Nome'), tempoNome: num('O nome entra em (s)', 1.04), lado1: txt('Palavra do lado claro'), tempoLado1: num('Lado claro em (s)', 3.92), lado2: txt('Palavra do lado escuro'), tempoLado2: num('Lado escuro em (s)', 4.92), rostoX: num('Rosto, X (0 a 1)', 0.6), rostoY: num('Rosto, Y (0 a 1)', 0.45) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const veu = P(campos.tempoVeu, 1.3, suave), nome = P(campos.tempoNome, 0.5, quica), l1 = P(campos.tempoLado1, 0.5), l2 = P(campos.tempoLado2, 0.5), x = (campos.rostoX ?? 0.6) * 1920, y = (campos.rostoY ?? 0.45) * 1080
  const cima = y - 330, barra = cima + veu * 800, o = (i: number) => Math.sin(T * 2.2 + i) * 26
  return (
    <Tela src={campos.imagem} a={a}
      preso={<Desenho>
        {veu > 0 ? <g opacity={0.92}>
          <path d={`M ${x - 150} ${cima + 90} Q ${x} ${cima - 60} ${x + 150} ${cima + 90} Q ${x + 260 + o(1)} ${(cima + barra) / 2} ${x + 330 + o(2)} ${barra} Q ${x + 200} ${barra + 40 + o(3)} ${x + 90} ${barra - 10} Q ${x} ${barra + 50 + o(4)} ${x - 100} ${barra} Q ${x - 210} ${barra + 44 + o(5)} ${x - 330 + o(6)} ${barra - 6} Q ${x - 250 + o(7)} ${(cima + barra) / 2} ${x - 150} ${cima + 90} Z`} fill="rgba(60,30,96,0.5)" stroke="#C9A6F0" strokeWidth={5} />
          {[-200, -90, 30, 140, 230].map((d, i) => <path key={d} d={`M ${x + d * 0.4} ${cima + 50} Q ${x + d * 0.8 + o(i)} ${(cima + barra) / 2} ${x + d * 1.25 + o(i + 2)} ${barra - 10}`} stroke="rgba(214,186,250,0.55)" strokeWidth={6} fill="none" />)}
        </g> : null}
        {l1 > 0 ? <ellipse cx={x} cy={cima - 6 + Math.sin(T * 3) * 6} rx={170 * l1} ry={40 * l1} fill="none" stroke="#111" strokeWidth={30} /> : null}
        {l1 > 0 ? <ellipse cx={x} cy={cima - 6 + Math.sin(T * 3) * 6} rx={170 * l1} ry={40 * l1} fill="none" stroke={OURO} strokeWidth={18} /> : null}
      </Desenho>}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '62%', opacity: l1 * 0.55, background: 'linear-gradient(90deg, rgba(255,205,90,0.95), rgba(255,205,90,0))', mixBlendMode: 'screen' }} />
      <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '46%', opacity: l2 * 0.88, background: 'linear-gradient(270deg, rgba(6,2,14,1), rgba(6,2,14,0))' }} />
      <Brilho x={300} y={300} r={520} o={l1 * 0.5} />
      <Desenho>
        {l2 > 0 ? Array.from({ length: 6 }, (_, i) => { const px = 1540 + rnd(i) * 320, py = 130 + i * 105, ab = Math.max(0.08, Math.min(1, Math.sin(T * 2 + i * 1.7) * 3 + 1.6)) * P((campos.tempoLado2 ?? 4.92) + i * 0.07, 0.25); return <g key={i} transform={`translate(${px} ${py}) scale(1 ${ab})`}>{[-26, 26].map((d) => <path key={d} d={`M ${d - 19} 0 Q ${d} -20 ${d + 19} 0 Q ${d} 14 ${d - 19} 0 Z`} fill="#D79BFF" />)}</g> }) : null}
      </Desenho>
      <Texto x={960} y={945} tam={128} claro o={nome} dy={(1 - nome) * 70}>{campos.nome}</Texto>
      <Texto x={390} y={760} tam={110} claro o={l1} dy={(1 - l1) * -60}>{campos.lado1}</Texto>
      <Texto x={1500} y={790} tam={104} claro o={l2} dx={Math.sin(T * 1.6) * 6 + (1 - l2) * 80}>{campos.lado2}</Texto>
    </Tela>
  )
}
