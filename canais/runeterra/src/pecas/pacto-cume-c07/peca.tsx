import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Chama, Desenho, Espada, mix, num, pag, Pagina, quica, Quadro, ROXO, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Acordo no cume',
  descricao: 'Um cume sobe ao lado do quadro e uma figura alada estende a mão a um condenado; depois uma espada corta o acordo e duas palavras passam a girar em volta do cume, cada vez mais rápido e em chamas. Para clemência contra castigo.',
  motor: 'remotion',
  campos: {
    ...pag, ...arte, tempoAcordo: num('A mão é estendida em (s)', 0.96), lugar: txt('Nome do lugar'), tempoLugar: num('O nome do lugar entra em (s)', 1.52),
    tempoPune: num('A espada cai em (s)', 4.02), palavra1: txt('Palavra do ciclo 1'), palavra2: txt('Palavra do ciclo 2'), tempoAlimenta: num('O ciclo acelera em (s)', 6.16),
  },
}

const CX = 520, CY = 610, RX = 325, RY = 290
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoAcordo ?? 0.96, tp = campos.tempoPune ?? 4.02, ta = campos.tempoAlimenta ?? 6.16
  const entra = P(0, 0.5, quica), sobe = P(0.15, 0.6, quica), chega = P(tc - 0.35, 0.7, suave), mao = P(tc + 0.25, 0.4, quica), nome = P(campos.tempoLugar, 0.45, quica) - P(tp - 0.5, 0.8, suave)
  const golpe = P(tp, 0.32, cai), corta = P(tp + 0.3, 0.6), gira = P(tp + 0.5, 0.8), fogo = P(ta, 1)
  const ang = Math.max(0, T - tp - 0.5) * 0.7 + Math.max(0, T - ta) ** 2 * 1.1, treme = abalo(tp + 0.3, 14)
  const pt = (t: number) => [CX + Math.cos(t) * RX, CY + Math.sin(t) * RY]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${treme} ${(1 - sobe) * 700})`}>
          <path d="M 130 1100 L 230 960 L 300 930 L 372 790 L 402 716 L 640 712 L 676 790 L 752 900 L 820 940 L 930 1100 Z" fill="#59607A" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
          <path d="M 402 716 L 640 712 L 666 772 L 604 750 L 560 806 L 500 756 L 440 792 L 380 772 Z" fill="#fff" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
          <Boneco x={598 + corta * 34} y={714 + corta * 8} s={0.95} pose="joelho" cor="#4B4038" giro={mix(Math.sin(T * 2.4) * 1.5, 24, corta)} />
          <Boneco x={mix(mix(430, 446, chega), 414, corta)} y={mix(330, 716, chega) + Math.sin(T * 3) * 8 * (1 - chega)} s={0.95 * Math.min(1, sobe * 1.2)} cor="#3A1758" asas={ROXO} abre={0.55 + Math.sin(T * 3) * 0.04 - corta * 0.2} giro={mao * 4 - corta * 10}>
            <path d={`M 20 -112 L ${20 + 70 * mao * (1 - corta)} ${-112 + 14 * mao}`} stroke="#3A1758" strokeWidth={15} strokeLinecap="round" />
          </Boneco>
          {golpe > 0 ? <g transform={`translate(526 ${mix(-420, 452, golpe)}) rotate(${180 + abalo(tp + 0.32, 4)}) scale(0.62)`}><Espada /></g> : null}
        </g>
        {gira > 0 ? [0, 1].map((i) => {
          const t0 = ang + i * Math.PI - 1.2 + 0.55, vao = (Math.PI - 1.1) * gira
          const d = Array.from({ length: 21 }, (_, j) => { const [x, y] = pt(t0 + (vao * j) / 20); return `${j ? 'L' : 'M'} ${(x + Math.sin(j * 1.7 + i * 2) * 4).toFixed(1)} ${(y + Math.cos(j * 1.3 + i) * 4).toFixed(1)}` }).join(' ')
          const [x, y] = pt(t0 + vao), [u, v] = pt(t0 + vao - 0.04)
          return (
            <g key={i}>
              {[0.12, 0.38, 0.64, 0.9].map((k, j) => { const [fx, fy] = pt(t0 + vao * k); return <Chama key={k} x={fx} y={fy + 10} s={fogo * (0.55 + 0.2 * (j % 2))} T={T} i={i * 4 + j} /> })}
              <path d={d} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M -42 -34 L 6 0 L -38 38" transform={`translate(${x} ${y}) rotate(${(Math.atan2(y - v, x - u) * 180) / Math.PI})`} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )
        }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1050} y={150} w={780} h={870} transform={`translate(${(1 - entra) * 1000 + treme * 0.5}px, ${Math.sin(T * 1.2) * 5}px) rotate(${corta * 1.5}deg)`} filtro={`sepia(${fogo * 0.4}) saturate(${1 + fogo * 0.5})`} />
      <Texto x={520} y={965} tam={86} claro o={nome} dy={(1 - Math.min(1, nome)) * 70}>{campos.lugar}</Texto>
      {[campos.palavra1, campos.palavra2].map((p, i) => { const [x, y] = pt(ang + i * Math.PI - 1.2); return <Texto key={i} x={x} y={y} tam={72} claro o={P(tp + 0.5 + i * 0.25, 0.35)}>{p}</Texto> })}
    </Pagina>
  )
}
