import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Midia, Pagina, Texto, cam, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Página comida a mordidas',
  descricao: 'A arte ocupa um lado da página e avança a mordidas sobre o branco: cada palavra dita é devorada logo depois, e na última a página inteira é engolida.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    palavra1: txt('Palavra 1'), tempo1: num('Palavra 1 entra em (s)', 0.8), tempoMorde1: num('Palavra 1 é devorada em (s)', 1.3),
    palavra2: txt('Palavra 2'), tempo2: num('Palavra 2 entra em (s)', 2), tempoMorde2: num('Palavra 2 é devorada em (s)', 2.5),
    lugar: txt('Lugar'), tempoLugar: num('Lugar entra em (s)', 3.4),
    palavra3: txt('Palavra 3 (linhas com |)'), tempo3: num('Palavra 3 entra em (s)', 5.2), tempoMorde3: num('A página é engolida em (s)', 6),
  },
}

// Cada mordida é uma fileira de dentadas (x, y, raio) que avança da direita para a esquerda.
const MORDIDA1 = [[1290, 380, 175], [1120, 330, 165], [960, 410, 175], [810, 365, 160]]
const MORDIDA2 = [[1290, 665, 175], [1110, 700, 178], [930, 645, 180], [750, 695, 178], [600, 655, 160]]

export function Peca({ campos, quadros, fps, identidade, cena }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const t1 = campos.tempoMorde1 ?? 1.3, t2 = campos.tempoMorde2 ?? 2.5, t3 = campos.tempoMorde3 ?? 6
  const engole = P(t3, 0.8, suave), entra = P(0, 0.45, quica)
  const borda = mix(mix(2150, 1400, entra), -330, engole)
  const bolas = [
    ...Array.from({ length: 10 }, (_, i) => [borda + rnd(i) * 26, -30 + i * 126, 96 + rnd(i + 9) * 24]),
    ...MORDIDA1.map(([x, y, r], i) => [x, y, r * P(t1 + i * 0.08, 0.2, quica)]),
    ...MORDIDA2.map(([x, y, r], i) => [x, y, r * P(t2 + i * 0.08, 0.2, quica)]),
  ].filter((b) => b[2] > 0.5)
  const formas = (extra: number) => <>{bolas.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + extra} />)}<rect x={borda - extra} y={-60} width={2600} height={1240} /></>
  const id = `mordida-${cena.id}`
  const n1 = P(campos.tempo1, 0.35, quica), n2 = P(campos.tempo2, 0.35, quica), n3 = P(campos.tempo3, 0.4, quica), nl = P(campos.tempoLugar, 0.35, quica)
  const treme = abalo(t1, 10) + abalo(t2, 13) + abalo(t3, 16)
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Texto x={1000} y={375} tam={132} o={n1} dy={(1 - n1) * 110} giro={-3}>{campos.palavra1}</Texto>
        <Texto x={840} y={670} tam={142} o={n2} dy={(1 - n2) * 110} giro={2}>{campos.palavra2}</Texto>
        <Texto x={560} y={985} tam={66} o={nl} dy={(1 - nl) * 60}>{campos.lugar}</Texto>
        <Texto x={235} y={610} tam={90} o={n3} esc={0.7 + 0.3 * n3}>{String(campos.palavra3 ?? '').split('|').join('\n')}</Texto>
      </Pagina>
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${treme * (1 - engole)}px)` }}>
        <Desenho>
          <defs><clipPath id={id} clipPathUnits="userSpaceOnUse">{formas(0)}</clipPath></defs>
          <g fill="#111">{formas(9)}</g>
        </Desenho>
        <div style={{ position: 'absolute', inset: 0, clipPath: engole >= 1 ? undefined : `url(#${id})` }}><Midia src={campos.imagem} a={a} /></div>
      </div>
    </AbsoluteFill>
  )
}
