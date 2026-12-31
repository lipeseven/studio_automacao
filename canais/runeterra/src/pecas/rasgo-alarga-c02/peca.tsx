import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Midia, Pagina, Quadro, Rasgo, Texto, cai, cam, mix, num, pag, quica, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Rasgo que se alarga e toma a tela',
  descricao: 'Página branca com um rasgo já aberto: algo força a passagem a cada empurrão, a abertura se alarga entre dois nomes e, na saída, a arte de dentro rompe o papel e toma a tela.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Arte dentro do rasgo'), ...cam('2', 'Quadro que sai'),
    rasgoX: num('Centro X do rasgo no começo (px)', 1430), rasgoY: num('Centro Y do rasgo (px)', 620),
    temposEmpurra: txt('Empurrões por dentro (s, separados por espaço)', '0.8 1.6 2.4'),
    tempoAlarga: num('O rasgo se alarga em (s)', 3.4),
    ladoFora: txt('Nome do lado de fora'), tempoFora: num('Nome de fora em (s)', 4.7), ladoDentro: txt('Nome do lado de dentro'), tempoDentro: num('Nome de dentro em (s)', 5.1),
    tempoRompe: num('A arte toma a tela em (s)', 6),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.62), b = useArte(campos, frame, quadros, '2')
  const es = tempos(campos.temposEmpurra), tr = campos.tempoRompe ?? 6
  const sai = P(0, 0.6, cai), alarga = P(campos.tempoAlarga, 1, suave), rompe = P(tr, 0.55, cai)
  const forca = es.reduce((s, t) => s + P(t, 0.3, quica) * 26, 0), treme = es.reduce((s, t) => s + abalo(t, 9), 0)
  const hw = mix(mix(110 + forca, 430, alarga) + Math.sin(T * 5) * 4, 2900, rompe), hh = mix(mix(330, 465, alarga), 2900, rompe)
  const f = P(campos.tempoFora, 0.35, quica), d = P(campos.tempoDentro, 0.35, quica), some = P(tr, 0.6, suave)
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        {campos.imagem2 && sai < 1 ? <Quadro src={campos.imagem2} a={b} x={170} y={165} w={960} h={780} transform={`translateX(${26 - sai * 1400}px) rotate(${1.5 - sai * 7}deg)`} /> : null}
        <Texto x={385} y={600} tam={112} o={f * (1 - some)} dx={(1 - f) * -160}>{campos.ladoFora}</Texto>
      </Pagina>
      {rompe < 1 ? (
        <Rasgo cx={mix(campos.rasgoX ?? 1430, 1290, alarga) + treme} cy={campos.rasgoY ?? 620} hw={hw} hh={hh} s={3}><Midia src={campos.imagem} a={a} /></Rasgo>
      ) : <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}><Midia src={campos.imagem} a={a} /></AbsoluteFill>}
      <Texto x={1290} y={885} tam={128} claro o={d * (1 - some)} dy={(1 - d) * 80}>{campos.ladoDentro}</Texto>
    </AbsoluteFill>
  )
}
