import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, Texto, Traco, cam, limita, mix, num, pag, quica, rabisco, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Régua de altura',
  descricao: 'Página branca: o quadro do personagem encolhe até o tamanho de criança ao lado de uma régua de parede, que marca a idade; na travessura ele pula, esbarra na régua e a parede ganha rabiscos de giz. Para voltar à infância de alguém.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), escalaMenor: num('Tamanho depois de encolher (0 a 1)', 0.52), tempoEncolhe: num('Encolhe em (s)', 2.52),
    marca: txt('Texto da marca'), tempoMarca: num('A marca aparece em (s)', 2.7), tempoApronta: num('Apronta em (s)', 4.06),
  },
}

const PE = 970, RX = 1130

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const ta = campos.tempoApronta ?? 4.06, menor = campos.escalaMenor ?? 0.52
  const encolhe = P(campos.tempoEncolhe, 0.6, quica), s = mix(1, menor, encolhe), topo = PE - 740 * menor
  const m = P(campos.tempoMarca, 0.35, quica), risco = P(campos.tempoMarca, 0.35)
  // Dois pulinhos na direção da régua; o segundo esbarra nela.
  const u = limita((T - ta) / 0.62), pulo = u > 0 && u < 1 ? Math.abs(Math.sin(u * Math.PI * 2)) * 105 : 0, vai = P(ta, 0.62, suave)
  const bate = P(ta + 0.5, 0.5, quica), ginga = Math.sin(T * 2.2) * 1.3 + (u >= 1 ? Math.sin((T - ta - 0.62) * 9) * 4 : 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={`M 60 ${PE + 6} Q 700 ${PE - 6} 1160 ${PE + 5} T 1860 ${PE}`} fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" />
        <g fill="none">
          <Risca d="M 1500 330 a 70 70 0 1 1 -2 -4 M 1500 330 m -70 -112 l 2 -48 M 1530 290 l 52 -26 M 1530 370 l 50 24 M 1330 330 l -46 6 M 1360 240 l -34 -34" q={P(ta + 0.1, 0.5, (t) => t)} cor="#E8A92C" w={13} />
          <Risca d="M 1660 330 q 60 -60 100 0 q 20 90 -70 90 q -110 -20 -80 -120 q 60 -110 180 -50 q 60 60 30 150" q={P(ta + 0.3, 0.5, (t) => t)} cor="#C04DFF" w={13} />
          <Risca d={rabisco(1390, 880, 390, 4)} q={P(ta + 0.5, 0.5, (t) => t)} cor="#3E9BC9" w={13} />
        </g>
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${RX}px ${PE}px`, transform: `rotate(${bate * 9}deg)` }}>
        <Desenho>
          <path d={`M ${RX - 32} ${PE} L ${RX - 28} 190 L ${RX + 34} 186 L ${RX + 32} ${PE} Z`} fill="#F1D9AE" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M ${RX - 30} ${PE - 68 * (i + 1)} l ${i % 2 ? 44 : 26} ${i % 3 - 1}`} stroke="#111" strokeWidth={7} strokeLinecap="round" />)}
          <Traco de={[RX - 90, topo]} ate={[RX + 110, topo - 4]} q={risco} s={4} w={13} />
        </Desenho>
        <Texto x={RX + 300} y={topo} tam={112} o={m} dx={(1 - m) * 70}>{campos.marca}</Texto>
      </div>
      <Quadro src={campos.imagem} a={a} x={390 + vai * 235} y={PE - 740} w={520} h={740} origem="50% 100%" transform={`translate(0, ${-pulo}px) rotate(${ginga}deg) scale(${s * (1 + pulo * 0.0004)}, ${s * (1 - Math.sin(encolhe * Math.PI) * 0.05)})`} />
    </Pagina>
  )
}
