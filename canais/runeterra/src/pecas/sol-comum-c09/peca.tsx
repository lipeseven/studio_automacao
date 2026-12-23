import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Sol, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Só mais um da fila',
  descricao: 'Sóis iguais caem do quadro e formam uma fila; um deles salta à frente com o nome dele e, no desdém, é empurrado de volta para o meio dos outros. Para o que parece único e é tratado como comum.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), nome: txt('Nome do escolhido'), tempoNome: num('Salta à frente em (s)', 1.2), tempoOlha: num('O quadro se debruça em (s)', 2.62), desdem: txt('Palavra do desdém'), tempoDesdem: num('Volta para a fila em (s)', 3.36) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNome ?? 1.2, tv = campos.tempoDesdem ?? 3.36
  const salta = P(tn, 0.45, quica), volta = P(tv, 0.32, cai), frente = salta * (1 - volta), olha = P(campos.tempoOlha ?? 2.62, 0.5, suave) * (1 - P(tv, 0.4, suave)), some = P(tv - 0.6, 0.65), d = P(tv, 0.4, quica)
  const sol = (i: number) => {
    const ordem = Math.abs(i - 4), q = P(ordem * 0.09, 0.55, cai), eh = i === 4, x = 160 + i * 200
    const empurra = i === 4 ? 0 : Math.sign(i - 4) * (frente * 46 + abalo(tv + 0.28, 26) * (1 / Math.max(1, ordem)))
    const y = mix(430, 800, q) - (q < 1 ? 0 : Math.abs(Math.sin(T * 2.6 + i)) * 12) + abalo(ordem * 0.09 + 0.55, 12)
    return <g key={i} opacity={Math.min(1, q * 4)} transform={`translate(${mix(960, x, q) + empurra} ${y - (eh ? frente * 34 : 0)}) scale(${(eh ? mix(0.72, 1.55, frente) : 0.72 - frente * 0.1) * mix(0.3, 1, q)})`}><Sol T={T + i} /></g>
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={470} y={150} w={980} h={500} origem="50% 0%" transform={`translateY(${olha * 26}px) rotate(${olha * 3.5 + Math.sin(T * 1.4) * 0.6 - d * 1.6}deg)`} />
      <Desenho>{[0, 1, 2, 3, 5, 6, 7, 8, 4].map(sol)}</Desenho>
      <Texto x={960} y={1010} tam={100} o={salta * (1 - some)} dy={(1 - salta) * 120} dx={some * 160}>{campos.nome}</Texto>
      <Texto x={960} y={975} tam={124} o={d} dy={(1 - d) * 160} giro={-2}>{campos.desdem}</Texto>
    </Pagina>
  )
}
