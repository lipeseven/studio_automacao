import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Pagina, Quadro, Risca, Texto, cam, mix, num, pag, quebra, quica, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Patrulha chega ao posto',
  descricao: 'Página branca: lanceiros entram marchando em fila até uma torre de vigia que se ergue do chão; a fronteira é riscada ao lado e a arte do lugar vizinho desce do outro lado dela, com a bandeira.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), quantos: num('Quantos lanceiros', 6), grupo: txt('Nome do grupo (use | para quebrar)'), tempoGrupo: num('Nome do grupo em (s)', 0.28), tempoChegam: num('Eles chegam em (s)', 2),
    lugar: txt('Nome do posto'), tempoLugar: num('A torre se ergue em (s)', 2.3), vizinho: txt('Nome do outro lado (use | para quebrar)'), tempoFronteira: num('A fronteira é riscada em (s)', 3.28), tempoVizinho: num('Nome do outro lado em (s)', 3.92),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const n = Math.max(1, Math.round(campos.quantos ?? 6)), fim = campos.tempoChegam ?? 2, tl = campos.tempoLugar ?? 2.3
  const entra = P(0, 0.55, quica), torre = P(tl, 0.45, quica), grupo = P(campos.tempoGrupo, 0.35, quica), lugar = P(tl + 0.1, 0.35, quica), viz = P(campos.tempoVizinho, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1170} y={165} w={690} h={500} transform={`translate(0, ${(1 - entra) * -800}px) rotate(${(1 - entra) * 5}deg)`} />
      <Desenho>
        <Risca d="M 40 962 Q 480 950 900 964 T 1880 960" q={P(0, 0.6)} w={11} />
        <g transform={`translate(${880 + abalo(tl, 5)} 962) scale(${mix(1.25, 1, torre)} ${torre})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" opacity={torre > 0 ? 1 : 0}>
          <path d="M -86 0 L -58 -270 L 58 -270 L 86 0 Z" fill="#A97B4C" /><path d="M -78 -76 L 70 -170 M 78 -76 L -70 -170" fill="none" />
          <path d="M -104 -270 L 104 -270 L 104 -360 L -104 -360 Z" fill="#C79A66" /><path d="M -54 -270 L -54 -360 M 0 -270 L 0 -360 M 54 -270 L 54 -360" />
          <path d="M -92 -360 L -92 -430 M 92 -360 L 92 -430" /><path d="M -132 -428 L 0 -500 L 132 -428 Z" fill="#7B3E2B" />
        </g>
        {Array.from({ length: n }, (_, i) => {
          const q = P(i * 0.09, Math.max(0.4, fim - 0.2), solta), x = mix(-760 + (n - 1 - i) * 105, 90 + (n - 1 - i) * 118, q), anda = q < 0.985
          return <Boneco key={i} x={x} y={960 - (anda ? Math.abs(Math.sin(T * 9 + i)) * 9 : 0)} s={1.12} cor={i === 0 ? '#5A2E2E' : '#2B2D42'} passo={anda ? Math.sin(T * 9 + i) * 26 : 0} giro={anda ? 3 : 0}><path d="M 42 6 L 42 -262" stroke="#111" strokeWidth={14} strokeLinecap="round" /><path d="M 42 6 L 42 -262" stroke="#9A6B3E" strokeWidth={6} strokeLinecap="round" /><path d="M 42 -318 L 58 -262 L 26 -262 Z" fill="#D5DBE4" stroke="#111" strokeWidth={6} strokeLinejoin="round" /></Boneco>
        })}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M ${1096 + (i % 2) * 5} ${400 + i * 86} l ${i % 3 - 1} ${54 * P((campos.tempoFronteira ?? 3.28) + i * 0.05, 0.12)}`} stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={P((campos.tempoFronteira ?? 3.28) + i * 0.05, 0.05)} />)}
        <g transform={`translate(1790 960) scale(1 ${P((campos.tempoFronteira ?? 3.28) + 0.3, 0.4, quica)})`} stroke="#111" strokeWidth={9} strokeLinejoin="round"><path d="M 0 0 L 0 -226" strokeWidth={13} strokeLinecap="round" /><path d={`M 0 -222 Q -50 ${-236 + Math.sin(T * 5) * 9} -116 -214 L ${-94 + Math.sin(T * 5) * 7} -166 L -116 -118 Q -50 ${-140 + Math.sin(T * 5 + 1) * 9} 0 -126 Z`} fill="#A3161F" /></g>
      </Desenho>
      <Texto x={370} y={450} tam={78} o={grupo} dx={(1 - grupo) * -260}>{quebra(campos.grupo)}</Texto>
      <Texto x={880} y={mix(500, 372, P(tl, 0.35, suave))} tam={62} o={lugar} esc={mix(1.4, 1, lugar)}>{quebra(campos.lugar)}</Texto>
      <Texto x={1420} y={800} tam={84} o={viz} esc={mix(1.5, 1, viz)}>{quebra(campos.vizinho)}</Texto>
    </Pagina>
  )
}
