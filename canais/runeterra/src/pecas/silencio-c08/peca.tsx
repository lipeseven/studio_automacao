import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, Onda, suave, Tela, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Dor que vira silêncio',
  descricao: 'Arte em tela cheia com uma onda de som: na dor ela explode e a tela treme; quando a pessoa se desliga, a cor vai embora, a onda vira linha reta e a palavra aparece embaixo. Para choque e emudecimento.',
  motor: 'remotion',
  campos: { ...cam(), tempoDor: num('A dor explode em (s)', 0.48), tempoDesliga: num('Desliga em (s)', 1.68), palavra: txt('Palavra final', 'silêncio'), tempoPalavra: num('Palavra entra em (s)', 3.6) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const dor = P(campos.tempoDor, 0.25), des = P(campos.tempoDesliga, 1.3, suave), viva = dor * (1 - des), pal = P(campos.tempoPalavra, 0.45), pulso = Math.max(0, Math.sin(T * 13))
  return (
    <Tela src={campos.imagem} a={a} dx={Math.sin(T * 57) * 9 * viva} dy={Math.sin(T * 71) * 7 * viva} filtro={`saturate(${1 + viva * 0.5 - des * 0.92}) contrast(${1 + viva * 0.2}) brightness(${1 - des * 0.42})`}>
      <AbsoluteFill style={{ opacity: viva * (0.55 + pulso * 0.45), background: 'radial-gradient(ellipse at 45% 35%, rgba(120,20,190,0) 28%, rgba(110,10,180,0.85) 100%)' }} />
      <AbsoluteFill style={{ opacity: des, background: 'radial-gradient(ellipse at 45% 35%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.75) 100%)' }} />
      <Desenho><Onda y={830} T={T} forca={(u) => (16 + 190 * dor) * (1 - des) * Math.pow(Math.sin(u * Math.PI), 0.7)} /></Desenho>
      <Texto x={960} y={945} tam={124} claro o={pal} dy={(1 - pal) * 26}>{campos.palavra}</Texto>
    </Tela>
  )
}
