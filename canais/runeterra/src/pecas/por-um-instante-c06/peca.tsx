import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { C, cai, cam, Desenho, img, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Por um instante',
  descricao: 'Dois quadros disparam de baixo rumo a uma linha riscada à mão; um bate nela primeiro e o outro logo em seguida. Para quem chega antes por um triz.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Quem chega primeiro', padrao: '' }, ...cam('', 'Primeiro'), nome: txt('Nome do primeiro'), tempoChega: num('O primeiro bate na linha em (s)', 0.6), imagem2: { tipo: 'imagem' as const, rotulo: 'Quem chega depois', padrao: '' }, ...cam('2', 'Segundo'), nome2: txt('Nome do segundo'), tempoDepois: num('O segundo bate na linha em (s)', 1.1), nota: txt('Nota entre os dois'), tempoNota: num('Nota entra em (s)', 1.6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a1 = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const nota = P(campos.tempoNota, 0.35, quica)
  const linha = P(0, 0.3)
  // Dispara, bate na linha, é devolvido um pouco e assenta.
  const corre = (t: number, atraso: number) => {
    const sobe = P(Math.max(0, t - 0.55 - atraso), 0.55 + atraso, cai), k = T - t
    return (1 - sobe) * 980 + (k > 0 ? Math.sin(Math.min(1, k / 0.4) * Math.PI) * 42 : 0)
  }
  const t1 = campos.tempoChega ?? 0.6, t2 = campos.tempoDepois ?? 1.1
  const vibra = [t1, t2].reduce((s, t) => (T > t ? s + Math.sin((T - t) * 70) * 9 * Math.exp(-(T - t) * 8) : s), 0)
  const n1 = P(t1, 0.35, quica), n2 = P(t2, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a1} x={250} y={262} w={600} h={660} transform={`translateY(${corre(t1, 0)}px)`} />
      <Quadro src={campos.imagem2} a={a2} x={1070} y={262} w={600} h={660} transform={`translateY(${corre(t2, 0.12)}px)`} />
      <Desenho>
        <path d={caminhoDoTraco([232, 238 + vibra], [1700, 238 + vibra], 3, linha)} stroke="#111" strokeWidth={13} fill="none" strokeLinecap="round" />
        {[[550, t1], [1370, t2]].map(([x, t]) => { const k = T - t; return k > 0 && k < 0.5 ? <g key={x} opacity={1 - k / 0.5}>{[-3, -2, -1, 1, 2, 3].map((j) => <path key={j} d={`M ${x + j * 60} ${214 - k * 60} l ${j * 15} ${-34}`} stroke="#F2A71B" strokeWidth={12} strokeLinecap="round" />)}</g> : null })}
        {nota > 0 ? <path d={caminhoDoTraco([872, 640], [872 + 176 * nota, 640], 8, 1)} stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" /> : null}
        {nota > 0 ? <path d={`M 872 610 L 872 670 M ${872 + 176 * nota} 610 L ${872 + 176 * nota} 670`} stroke="#111" strokeWidth={9} strokeLinecap="round" /> : null}
      </Desenho>
      <Texto x={960} y={530} tam={58} o={nota} dy={(1 - nota) * 40}>{campos.nota}</Texto>
      <Texto x={550} y={985} tam={86} o={n1} dy={(1 - n1) * 50}>{campos.nome}</Texto>
      <Texto x={1370} y={985} tam={86} o={n2} dy={(1 - n2) * 50}>{campos.nome2}</Texto>
    </Pagina>
  )
}
