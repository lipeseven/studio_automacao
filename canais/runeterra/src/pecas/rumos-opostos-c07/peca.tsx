import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Desenho, num, OURO, quica, Risca, ROXO, suave, Tela, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Rumos opostos',
  descricao: 'Arte de dupla em tela cheia: a câmera corre de um lado ao outro e duas setas à mão partem do mesmo ponto para lados contrários. Para conclusões opostas.',
  motor: 'remotion',
  campos: { ...arte, palavra: txt('Palavra'), tempoSetas: num('As setas partem em (s)', 1.2) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSetas ?? 1.2, q = P(ts, 0.45, suave), ponta = P(ts + 0.35, 0.2), pal = P(ts, 0.4, quica)
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {([[-1, OURO], [1, ROXO]] as [number, string][]).map(([k, cor]) => (
          <g key={k} transform={`translate(${960 + k * Math.sin(T * 5) * 6 * ponta} 0) scale(${k} 1)`}>
            {[34, 18].map((w, i) => <g key={w}><Risca d="M 24 900 Q 300 850 560 902 T 800 880" q={q} cor={i ? cor : '#111'} w={w} /><Risca d="M 716 806 Q 780 850 808 880 Q 772 922 726 958" q={ponta} cor={i ? cor : '#111'} w={w} /></g>)}
          </g>
        ))}
      </Desenho>
      <Texto x={960} y={760} tam={120} claro o={pal} dy={(1 - pal) * 80}>{campos.palavra}</Texto>
    </Tela>
  )
}
