import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cam, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Fio que não se encontra',
  descricao: 'Página branca: dois quadros encostados, que formam uma arte só, se afastam; de cada um sai um fio à mão que procura o outro, quase encosta e não fecha, com uma interrogação no vão.',
  motor: 'remotion',
  campos: {
    ...pag,
    ...cam('', 'Quadro da esquerda'),
    ...cam('2', 'Quadro da direita'),
    largura: num('Largura de cada quadro (px)', 700),
    altura: num('Altura dos quadros (px)', 740),
    nome1: txt('Nome da esquerda'), nome2: txt('Nome da direita'), tempoNomes: num('Nomes entram em (s)', 0.6),
    tempoSepara: num('Quadros se afastam em (s)', 0.5),
    tempoFios: num('Fios se procuram em (s)', 1.4),
    tempoInterroga: num('Interrogação em (s)', 3),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a1 = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const w = campos.largura ?? 700, h = campos.altura ?? 740, y = 180
  const ti = campos.tempoInterroga ?? 3
  const sep = P(campos.tempoSepara, 1.1, suave), n = P(campos.tempoNomes, 0.4, quica)
  const vai = P(campos.tempoFios, 1.2, suave), cede = P(ti, 0.6, solta), q = P(ti, 0.45, quica)
  const entra = P(0, 0.4, solta)
  const x1 = mix(960 - w, 90, sep), x2 = mix(960, 1830 - w, sep)
  const b1 = x1 + w, b2 = x2, yf = y + h * 0.62
  // A ponta de cada fio chega perto do meio, treme e cai um pouco quando a pergunta fica no ar.
  const treme = Math.sin(T * 8) * 6 * vai
  const p1 = mix(b1, 960 - 26, vai) - cede * 34, p2 = mix(b2, 960 + 26, vai) + cede * 34
  const queda = cede * 120
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {vai > 0 ? [[b1, p1, 1], [b2, p2, -1]].map(([de, ate, l]) => (
          <g key={l} fill="none" strokeLinecap="round">
            <path d={`M ${de - l * 6} ${yf} C ${mix(de, ate, 0.35)} ${yf + 74} ${mix(de, ate, 0.7)} ${yf - 58 + queda * 0.6} ${ate} ${yf + treme * l + queda}`} stroke="#111" strokeWidth={12} />
            <circle cx={ate} cy={yf + treme * l + queda} r={10} fill="#111" />
          </g>
        )) : null}
      </Desenho>
      <Texto x={960} y={y + h * 0.3} tam={300} o={q} esc={mix(0.4, 1, q)} giro={Math.sin(T * 2.6) * 5}>{q > 0 ? '?' : ''}</Texto>
      <Quadro src={campos.imagem} a={a1} x={x1} y={y} w={w} h={h} o={entra} />
      <Quadro src={campos.imagem2} a={a2} x={x2} y={y} w={w} h={h} o={entra} />
      <Texto x={x1 + w / 2} y={y + h + 66} tam={84} o={n} dy={(1 - n) * 40}>{campos.nome1}</Texto>
      <Texto x={x2 + w / 2} y={y + h + 66} tam={84} o={n} dy={(1 - n) * 40}>{campos.nome2}</Texto>
    </Pagina>
  )
}
