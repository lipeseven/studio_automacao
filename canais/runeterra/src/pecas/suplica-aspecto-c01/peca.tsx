import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, X } from '../alinhamento-c08/base'
import { C, cai, cam, Coroa, Desenho, mix, num, pag, Pagina, pousa, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Asose } from './base'

export const meta: MetaDaPeca = {
  nome: 'Coroa que ela imagina',
  descricao: 'Uma guerreira desenhada suplica diante do quadro do personagem; uma coroa dourada desce sobre ele com a palavra do que ela acredita, um amigo caído é apontado, e na negação a coroa escorrega e cai e a palavra leva um X. Para fé em quem não é o que parece.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), nome: txt('Nome de quem suplica'), tempoNome: num('Nome entra em (s)', 1.3), tempoJura: num('Ela jura em (s)', 1.96),
    palavra: txt('O que ela acredita que ele é'), tempoPalavra: num('A coroa e a palavra chegam em (s)', 3.12), tempoImplora: num('Ela se curva em (s)', 4.12),
    amigo: txt('Rótulo do amigo caído'), tempoAmigo: num('O amigo aparece em (s)', 4.76), tempoEscorrega: num('A coroa escorrega em (s)', 6.06), tempoNega: num('A coroa cai e o X é feito em (s)', 6.5),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJura ?? 1.96, tp = campos.tempoPalavra ?? 3.12, ta = campos.tempoAmigo ?? 4.76, te = campos.tempoEscorrega ?? 6.06, tn = campos.tempoNega ?? 6.5
  const chega = P(0, 0.5, quica), anda = P(0.35, 0.9, suave), nome = P(campos.tempoNome ?? 1.3, 0.4, quica), jura = P(tj, 0.35, quica), coroa = P(tp - 0.35, 0.8, pousa), palavra = P(tp, 0.45, quica)
  const curva = P(campos.tempoImplora ?? 4.12, 0.5, quica), amigo = P(ta, 0.5, quica), escorrega = P(te, 0.35, suave), queda = P(tn - 0.2, 0.45, cai)
  const ax = mix(-220, 610, anda) + curva * 40, puxa = Math.sin(T * 9) * 3 * curva
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><Traco de={[80, 1012]} ate={[900, 1008]} q={P(0.1, 0.6)} s={6} w={9} /></Desenho>
      <Quadro src={campos.imagem} a={a} x={960} y={190} w={720} h={640} transform={`translate(${abalo(tn, 8)}px, ${(1 - chega) * 960 + Math.sin(T * 1.6) * 5}px) rotate(${-jura * 1.2 + escorrega * 1.6}deg)`} />
      <Desenho>
        {amigo > 0 ? <g opacity={Math.min(1, amigo * 2)}>
          <Boneco x={mix(-260, 90, amigo)} y={992} s={1.35} giro={88} cor="#5A3A2A" />
          <path d={`M ${mix(-120, 210, amigo)} 965 Q ${mix(-60, 280, amigo)} 930 ${mix(-40, 318, amigo)} ${872 + Math.sin(T * 5) * 10}`} stroke="#5A3A2A" strokeWidth={22} fill="none" strokeLinecap="round" />
        </g> : null}
        <Asose x={ax} y={1006 - (anda < 1 ? Math.abs(Math.sin(T * 12)) * 16 : 0)} s={2.35} sy={2.35 * (1 - curva * 0.16)} giro={jura * 5 + curva * 9 + puxa} passo={anda > 0 && anda < 1 ? Math.sin(T * 12) * 30 : 0} />
        {jura > 0 ? <path d={`M ${ax + 56} ${790 + curva * 60} Q ${ax + 120} ${720 + curva * 70} ${ax + 60 + jura * 140} ${690 + curva * 70 + puxa * 3}`} stroke="#4A2C1C" strokeWidth={32} fill="none" strokeLinecap="round" /> : null}
        {coroa > 0 ? <g transform={`translate(${1320 + escorrega * 150 + queda * 190} ${mix(-160, 202, coroa) + escorrega * 14 + queda * 780 + Math.sin(T * 3) * 4 * (1 - escorrega)}) rotate(${escorrega * 24 + queda * 130}) scale(0.92)`}><Coroa /></g> : null}
      </Desenho>
      <Texto x={420} y={430} tam={118} o={nome * (1 - curva * 0)} dy={(1 - nome) * 90}>{campos.nome}</Texto>
      <Texto x={200} y={840} tam={64} o={P(ta + 0.45, 0.35)} dy={(1 - P(ta + 0.45, 0.35, quica)) * 40}>{campos.amigo}</Texto>
      <Texto x={1320} y={920} tam={124} o={palavra} dy={(1 - palavra) * -110} giro={escorrega * 3}>{campos.palavra}</Texto>
      <Desenho>
        <g transform="translate(1320 920) scale(1.9 0.62) translate(-1320 -920)"><X x={1320} y={920} r={112} q={P(tn, 0.26)} /></g>
      </Desenho>
    </Pagina>
  )
}
