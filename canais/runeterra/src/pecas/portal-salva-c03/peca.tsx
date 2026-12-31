import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, Estrela, mix, num, pag, Pagina, Quadro, quica, Risca, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Coracao } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Portais que salvam',
  descricao: 'O quadro entorta na palavra; ao lado, uma estrela apagada jaz no chão e outras começam a cair, mas um portal se abre embaixo de cada uma e a devolve ao alto. Para quem evita que a tragédia se repita.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoTorto: num('O quadro entorta em (s)', 1.6), tempoCaem: num('As estrelas começam a cair em (s)', 2.6), nome: txt('Nome da estrela apagada'), tempoNome: num('A apagada é circulada em (s)', 4.5) },
}

const COLUNAS = [860, 1070, 1280, 1490]

const Portal = ({ x, y, q, T }: { x: number; y: number; q: number; T: number }) => q > 0 ? (
  <g transform={`translate(${x} ${y}) scale(${q} ${q * 0.36})`}>
    <circle r={98} fill="#3A1B6B" stroke="#111" strokeWidth={30} /><circle r={98} fill="none" stroke="#C66BF0" strokeWidth={17} strokeDasharray="120 34" transform={`rotate(${T * 260})`} /><circle r={58} fill="none" stroke="#F0A8FF" strokeWidth={9} strokeDasharray="70 40" transform={`rotate(${T * -340})`} />
  </g>
) : null

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTorto ?? 1.6, tc = campos.tempoCaem ?? 2.6, tn = campos.tempoNome ?? 4.5
  const chega = P(0, 0.5, quica), torto = P(tt, 0.55, quica), marca = P(tn, 0.45), nome = P(tn + 0.1, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={215} w={510} h={750} origem="0% 100%" transform={`translateY(${(1 - chega) * 950}px) rotate(${torto * 6 + abalo(tt + 0.2, 1.5, 5)}deg)`} />
      <Desenho>
        <Risca d="M 780 965 Q 1200 948 1860 966" q={P(0.1, 0.6)} w={10} />
        <g transform={`translate(1730 ${905 - Math.abs(abalo(0.5, 12, 5))}) rotate(24) scale(${1.45 * P(0.25, 0.4, quica)})`}><Estrela cor="#8E8A98" /><path d="M -16 -8 l 10 10 m 0 -10 l -10 10 M 7 -8 l 10 10 m 0 -10 l -10 10" stroke="#111" strokeWidth={4} strokeLinecap="round" /></g>
        <Risca d="M 1640 900 Q 1650 800 1740 806 Q 1836 818 1822 912 Q 1800 992 1712 984 Q 1630 966 1652 868" q={marca} w={10} />
        {COLUNAS.map((x, i) => {
          const t0 = tc + i * 0.36, desce = P(t0, 0.5, cai), entra = P(t0 + 0.46, 0.12), sai = P(t0 + 0.62, 0.55, quica)
          const baixo = P(t0 + 0.12, 0.28, quica) * (1 - P(t0 + 0.75, 0.3)), alto = P(t0 + 0.42, 0.25, quica) * (1 - P(t0 + 1.15, 0.3))
          const y = mix(-80, 800, desce)
          return (
            <g key={x}>
              <Portal x={x} y={825} q={baixo} T={T} /><Portal x={x} y={520} q={alto} T={T} />
              {desce > 0 && entra < 1 ? <g transform={`translate(${x} ${y}) rotate(${desce * 260}) scale(${1.35 * (1 - entra)})`}><Estrela /></g> : null}
              {sai > 0 ? <g transform={`translate(${x} ${mix(520, 355 + (i % 2) * 70, sai) + Math.sin(T * 3 + i) * 9}) rotate(${(1 - sai) * 200 + Math.sin(T * 2.4 + i) * 8}) scale(${1.45 * sai})`}><Estrela /></g> : null}
              {sai >= 1 ? <g transform={`translate(${x + 62} ${300 + (i % 2) * 70}) scale(${0.42 * P(t0 + 1.17, 0.3, quica)})`}><Coracao /></g> : null}
            </g>
          )
        })}
      </Desenho>
      <Texto x={1735} y={745} tam={82} o={nome} dy={(1 - nome) * 30}>{campos.nome}</Texto>
    </Pagina>
  )
}
