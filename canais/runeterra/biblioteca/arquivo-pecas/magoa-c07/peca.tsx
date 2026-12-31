import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cai, Coracao, Desenho, num, OURO, pag, Pagina, quica, Quadro, Risca, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Mágoa que puxa',
  descricao: 'Um coração pesado bate ao lado de outro, intacto, que vai embora; um fio à mão sai dele, prende o quadro do culpado e o entorta enquanto o coração racha. Para ressentimentos.',
  motor: 'remotion',
  campos: { ...pag, ...arte, palavra: txt('Palavra'), tempoPalavra: num('A palavra entra em (s)', 0.9), tempoOutro: num('O coração intacto passa em (s)', 1.5), tempoFio: num('O fio prende o quadro em (s)', 3), tempoRacha: num('O coração racha em (s)', 3.8) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFio ?? 3, tr = campos.tempoRacha ?? 3.8, to = campos.tempoOutro ?? 1.5
  const surge = P(0.1, 0.5, quica), pal = P(campos.tempoPalavra, 0.4, quica), outro = P(to, 0.4, quica), vai = P(to + 0.9, 0.7, cai), fio = P(tf, 0.4), puxa = P(tf + 0.35, 0.5, quica), racha = P(tr, 0.9)
  const bate = 1 + 0.05 * Math.max(0, Math.sin(T * 7)) * (1 - racha * 0.6), entra = P(0, 0.75)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={990} y={150} w={820} h={800} transform={`translate(${-puxa * 46 + abalo(tr, 9)}px, ${(1 - entra) * -1000}px) rotate(${-puxa * 4}deg)`} filtro={`saturate(${1 - racha * 0.45}) brightness(${1 - racha * 0.18})`} />
      <Desenho>
        {outro > 0 && vai < 1 ? <g transform={`translate(${240 - vai * 500} ${380 - vai * 120}) scale(${0.62 * outro * (1 + 0.04 * Math.sin(T * 8))})`}><Coracao cor={OURO} /></g> : null}
        <Risca d="M 640 560 Q 760 470 860 540 T 1010 430" q={fio} w={14} />
        <Risca d="M 1010 430 Q 1064 388 1070 446 Q 1040 486 1004 440" q={puxa} w={14} />
        <g transform={`translate(${520 + abalo(tr, 12)} ${560 + racha * 26}) rotate(${racha * -5}) scale(${1.35 * surge * bate})`}>
          <Coracao cor="#7A35BF" />
          <Risca d="M 4 -80 L -26 -40 L 20 -12 L -22 34 L 12 62 L -4 146" q={racha} cor="#111" w={15} />
          <Risca d="M 20 -12 L 74 -30 M -22 34 L -80 26" q={P(tr + 0.4, 0.5)} cor="#111" w={9} />
        </g>
      </Desenho>
      <Texto x={520} y={900} tam={120} o={pal} dy={(1 - pal) * 60}>{campos.palavra}</Texto>
    </Pagina>
  )
}
