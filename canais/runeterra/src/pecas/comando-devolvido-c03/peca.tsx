import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Coroa, Desenho, mix, num, pag, Pagina, Pt, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { noArco, numeros, partes } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Coroa devolvida',
  descricao: 'Dois quadros se encontram; os nomes do time saltam de trás do primeiro, que oferece uma coroa ao segundo. O segundo rebate a coroa e ela volta para a cabeça de quem ofereceu. Para cargo recusado.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem oferece'), nome: txt('Nome de quem oferece'), ...cam('2', 'Quem recusa'), nome2: txt('Nome de quem recusa'),
    tempoJunta: num('Os quadros se encontram em (s)', 1.5), tempoNome: num('Nome de quem oferece entra em (s)', 2.2), time: txt('Time de quem oferece (até 4, separados por |)'), temposTime: txt('Cada nome entra em (s, separados por espaço)', '3 3.5 4 4.5'),
    palavra: txt('Palavra na coroa'), tempoOferece: num('A coroa vai em (s)', 5.5), tempoRecusa: num('A coroa é rebatida em (s)', 7),
  },
}

const COL = [205, 400, 610, 825]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo, golpe } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tj = campos.tempoJunta ?? 1.5, to = campos.tempoOferece ?? 5.5, tr = campos.tempoRecusa ?? 7, ts = numeros(campos.temposTime)
  const chega = P(0, 0.55, quica), junta = P(tj - 0.1, 0.45, quica), bate = golpe(tr, 0.22, 0.45)
  const vai = P(to, 0.75, suave), volta = P(tr, 0.6, suave), nasce = P(to - 0.4, 0.4, quica)
  const L: Pt = [500, 620], R: Pt = [1420, 620]
  const [cx, cy] = volta > 0 ? noArco(R, L, volta, 90) : noArco(L, R, vai, 90)
  const n1 = P(campos.tempoNome ?? 2.2, 0.35, quica), n2 = P(to + 0.35, 0.35, quica), pancada = abalo(tr + 0.58, 16, 6)
  const xe = mix(120, 200, junta) - (1 - chega) * 900, xd = mix(1200, 1120, junta) + (1 - chega) * 900 - bate * 90
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {partes(campos.time).slice(0, 4).map((n, i) => { const e = P(ts[i] ?? 3 + i / 2, 0.42, quica); return <Texto key={i} x={mix(500, COL[i], e)} y={mix(700, 955, e)} tam={74} o={e} giro={(1 - e) * 20 + Math.sin(T * 3 + i * 1.4) * 1.6} esc={0.4 + 0.6 * e}>{n}</Texto> })}
      <Quadro src={campos.imagem} a={a} x={xe} y={225} w={600} h={530} transform={`translateY(${Math.abs(pancada)}px) rotate(${-1.5 + pancada * 0.3 + Math.sin(T * 1.8) * 0.6}deg)`} />
      <Quadro src={campos.imagem2} a={b} x={xd} y={225} w={600} h={530} transform={`rotate(${1.5 - bate * 13 + Math.sin(T * 1.6 + 1) * 0.6}deg)`} origem="50% 100%" />
      <Texto x={500} y={825} tam={84} o={n1} dy={(1 - n1) * 50}>{campos.nome}</Texto>
      <Texto x={1420} y={825} tam={84} o={n2} dy={(1 - n2) * 50}>{campos.nome2}</Texto>
      {nasce > 0 ? <>
        <Desenho><g transform={`translate(${cx} ${cy + pancada}) rotate(${volta * -360 + Math.sin(T * 5) * 3}) scale(${nasce * 1.15})`}><Coroa /></g></Desenho>
        <Texto x={cx} y={cy + 85 + pancada} tam={82} claro o={nasce}>{campos.palavra}</Texto>
      </> : null}
    </Pagina>
  )
}
