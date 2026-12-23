import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, Menina, mix, Monte, naTela, num, Pt, quica, rota, suave, Tela, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Escada para o céu',
  descricao: 'Tela cheia: a menina sobe a montanha em silhueta e, do cume, degraus de luz se acendem um a um até a criatura celeste, e ela segue por eles. Para sonhos e lendas.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 2), alvoX: num('Fim da escada X', 0.5), alvoY: num('Fim da escada Y', 0.42), tempoSobe: num('Ela sobe a montanha em (s)', 0.1), tempoCeu: num('Os degraus acendem em (s)', 1.2), tempoLenda: num('O céu responde em (s)', 2.72) },
}

const TRILHA: Pt[] = [[40, 1040], [150, 958], [212, 978], [312, 760], [352, 788], [434, 552]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [ax, ay] = naTela(a, campos.proporcao ?? 2)(campos.alvoX ?? 0.5, campos.alvoY ?? 0.42), tc = campos.tempoCeu ?? 1.2, N = 9
  const sobe = P(campos.tempoSobe, tc - (campos.tempoSobe ?? 0.1), (t) => t), anda = P(tc + 0.12, quadros / fps - tc - 0.2, (t) => t), lenda = P(campos.tempoLenda, 0.8, suave)
  const degrau = (i: number): Pt => { const t = (i + 1) / N; return [mix(434, ax, t), mix(552, ay, t) + Math.sin(t * Math.PI) * 60] }
  const caminho: Pt[] = [[434, 552], ...Array.from({ length: N }, (_, i) => degrau(i))]
  const [x, y] = anda > 0 ? rota(caminho, anda * 0.94) : rota(TRILHA, sobe)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 + 0.18 * lenda})`}>
      <Brilho x={ax} y={ay} r={300 + lenda * 420} o={0.25 + 0.45 * lenda + 0.06 * Math.sin(T * 5)} cor="255,200,90" />
      <Desenho>
        <g transform={`translate(434 ${1150 + (1 - P(0, 0.45, quica)) * 400})`}><Monte cor="#1B1420" neve="#FFE9B8" /></g>
        {Array.from({ length: N }, (_, i) => {
          const q = P(tc + i * 0.15, 0.3, quica), [dx, dy] = degrau(i), k = 1 - (i / N) * 0.45
          return q > 0 ? <g key={i} transform={`translate(${dx} ${dy + (1 - q) * 60 + Math.sin(T * 3 + i) * 3}) scale(${k * q})`}><ellipse rx={74} ry={22} fill="#FFC23D" opacity={0.45} /><path d="M -52 -7 L 50 -10 L 56 7 L -46 11 Z" fill="#FFF3C9" stroke="#8A5A1E" strokeWidth={4} strokeLinejoin="round" /></g> : null
        })}
        <Menina x={x} y={y - Math.abs(Math.sin((anda > 0 ? anda * N * 0.94 : T * 3.4) * Math.PI)) * 22} s={mix(0.8, 0.44, anda)} linha="#FFF3C9" passo={Math.sin(T * 14) * 22} giro={6} />
      </Desenho>
    </Tela>
  )
}
