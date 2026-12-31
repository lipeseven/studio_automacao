import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { CenaIsca, Pagina, cam, num, pag, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Isca no anzol',
  descricao: 'Página branca: um sino de alarme dispara, o anzol sobe vazio e volta com o quadro da isca pendurado bem em cima de uma toca, onde olhos se abrem. Para quem é usado como isca.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoAlarme: num('O sino toca em (s)', 0.58), tempoIsca: num('A isca desce no anzol em (s)', 2.02), legenda: txt('Legenda'), tempoLegenda: num('Legenda e olhos em (s)', 2.72) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <CenaIsca src={campos.imagem} a={a} T={T} alarme={campos.tempoAlarme ?? 0.58} isca={campos.tempoIsca ?? 2.02} tl={campos.tempoLegenda ?? 2.72} legenda={campos.legenda} />
    </Pagina>
  )
}
