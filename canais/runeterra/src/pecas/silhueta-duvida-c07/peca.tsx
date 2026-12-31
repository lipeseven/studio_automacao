import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Tela, Texto, cam, limita, mix, num, quica, rnd, solta, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Silhueta em dúvida',
  descricao: 'Paisagem em tela cheia: a silhueta de uma criança se desfaz em poeira na palavra e volta a se formar, sem se decidir, enquanto uma interrogação enorme cresce ao lado. Para perguntas sobre quem pode ou não ter sobrevivido.',
  motor: 'remotion',
  campos: { ...cam(), tempoDesfaz: num('A silhueta se desfaz em (s)', 0.88), tempoVolta: num('Ela volta em (s)', 1.2), tempoPergunta: num('Interrogação em (s)', 1.6), silhuetaX: num('Silhueta: X na tela (px)', 700) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const x = campos.silhuetaX ?? 700, y = 985, td = campos.tempoDesfaz ?? 0.88, tv = Math.max(td + 0.3, campos.tempoVolta ?? 1.2), surge = P(0, 0.4)
  const some = P(td, 0.3, solta) * (1 - P(tv, 0.6, suave) * 0.75) + (T > tv + 0.6 ? Math.sin((T - tv - 0.6) * 5) * 0.12 : 0), perg = P(campos.tempoPergunta, 0.45, quica)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${mix(1.15, 0.85, some)})`}>
      <Desenho>
        <ellipse cx={x} cy={y + 4} rx={150} ry={18} fill="#000" opacity={0.45 * surge * (1 - some)} />
        <Boneco x={x} y={y} s={2.3} cor="#0B0514" linha="#E3C7FF" o={surge * limita(1 - some * 0.92)} giro={Math.sin(T * 1.6) * 1.5}><circle cx={30} cy={-200} r={14} fill="#0B0514" stroke="#E3C7FF" strokeWidth={4} /></Boneco>
        {some > 0.01 ? Array.from({ length: 90 }, (_, i) => {
          const h = rnd(i + 100), larg = h > 0.72 ? 50 : 66, px = x + (rnd(i) - 0.5) * 2 * larg, py = y - h * 450, k = some * (0.5 + rnd(i + 7))
          return <circle key={i} cx={px + k * (90 + rnd(i + 20) * 190)} cy={py - k * (30 + rnd(i + 30) * 130) + Math.sin(T * 3 + i) * 5} r={5 + rnd(i + 40) * 9} fill={i % 3 ? '#0B0514' : '#7B3FC4'} stroke="#E3C7FF" strokeWidth={2.5} opacity={limita(some * 2.4)} />
        }) : null}
      </Desenho>
      <Texto x={1330} y={530} tam={620} claro o={perg * 2} esc={0.5 + 0.5 * perg} giro={7 + Math.sin(T * 2.2) * 3}>{'?'}</Texto>
    </Tela>
  )
}
