import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Malha, Tela, Toca, cam, lugar, num, quica, suave, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Tocas que formam um desenho',
  descricao: 'Arte em tela cheia que vai sendo furada por tocas, aqui e ali, sem ordem aparente; depois uma linha à mão liga uma à outra e mostra a roda que elas formam, com um lugar faltando. Para padrões que só aparecem de longe. Emenda com a peça Portal que vira túnel.',
  motor: 'remotion',
  campos: { ...cam(), tempoTocas: num('As tocas começam a abrir em (s)', 2.14), tempoLiga: num('A linha começa a ligar em (s)', 4.1), tempoFecha: num('O desenho aparece inteiro em (s)', 5.5) },
}

export const ORDEM = [4, 9, 1, 7, 11, 3, 6, 10, 2, 8, 5]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTocas ?? 2.14, tl = campos.tempoLiga ?? 4.1, tf = campos.tempoFecha ?? 5.5
  const escuro = P(tl - 0.1, 0.8, suave), d = Math.max(0.3, tf - tl)
  const treme = ORDEM.reduce((s, _, i) => s + abalo(tt + i * 0.13, 4, 12), 0)
  return (
    <Tela src={campos.imagem} a={a} dx={treme}>
      <AbsoluteFill style={{ background: '#0B0514', opacity: escuro * 0.5 }} />
      <Desenho>
        <Malha fora={P(tl, d * 0.75, suave)} dentro={P(tl + d * 0.3, d * 0.7, suave)} />
        {ORDEM.map((n, i) => { const [x, y] = lugar(n); return <Toca key={n} x={x} y={y} r={74} s={n * 5} q={P(tt + i * 0.13, 0.35, quica) * (1 + 0.05 * Math.sin(T * 3 + n) * escuro)} achata={0.6} /> })}
      </Desenho>
    </Tela>
  )
}
