import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Corrente, Desenho, img, num, OURO, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Conversa lacrada',
  descricao: 'Um balão com fala ilegível sobe, a resposta fica em reticências, e correntes com cadeado trancam o quadro até outro capítulo. Para prometer uma cena que vem depois.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoOuve: num('O balão ilegível sobe em (s)', 0.9), tempoNada: num('As reticências aparecem em (s)', 2), tempoTranca: num('As correntes trancam em (s)', 3.4), legenda: txt('Onde continua'), tempoLegenda: num('Legenda entra em (s)', 4.1) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTranca ?? 3.4
  const entra = P(0, 0.5, quica), ouve = P(campos.tempoOuve, 0.45, quica), nada = P(campos.tempoNada, 0.45, quica), c1 = P(tt, 0.4), c2 = P(tt + 0.15, 0.4), cad = P(tt + 0.45, 0.28, cai), fecha = P(tt + 0.75, 0.14), leg = P(campos.tempoLegenda, 0.4, quica)
  const bate = tt + 0.72
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={430} y={150} w={1060} h={700} transform={`translate(${abalo(bate, 12)}px, ${(1 - entra) * 1000}px)`} filtro={`brightness(${1.25 - c2 * 0.45})`} />
      <Desenho>
        <g transform={`translate(330 ${690 + (1 - ouve) * 420 + Math.sin(T * 2.4) * 7}) rotate(-3) scale(${0.4 + 0.6 * ouve})`} opacity={Math.min(1, ouve)}>
          <path d="M -190 -120 Q -200 -170 -130 -172 L 140 -176 Q 200 -172 198 -110 L 194 60 Q 190 112 130 110 L -20 112 L -84 190 L -88 112 L -140 110 Q -196 108 -194 50 Z" fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
          {[-104, -36, 32].map((y, i) => <path key={y} d={`M -140 ${y} ${Array.from({ length: 9 - i * 2 }, (_, j) => `q 15 ${j % 2 ? 40 : -40} 30 0`).join(' ')}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P((campos.tempoOuve ?? 0.9) + 0.2 + i * 0.22, 0.35)} opacity={P((campos.tempoOuve ?? 0.9) + 0.2 + i * 0.22, 0.1)} stroke="#111" strokeWidth={12} fill="none" strokeLinecap="round" />)}
        </g>
        <g transform={`translate(1580 ${430 - (1 - nada) * 420 + Math.sin(T * 2.4 + 1) * 7}) rotate(3) scale(${0.4 + 0.6 * nada})`} opacity={Math.min(1, nada)}>
          <path d="M -170 -92 Q -170 -130 -120 -130 L 130 -134 Q 176 -130 174 -84 L 172 40 Q 170 86 124 84 L 70 84 L 60 158 L 0 86 L -126 84 Q -172 84 -172 38 Z" fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <circle key={i} cx={-78 + i * 78} cy={-24 - Math.max(0, Math.sin(T * 5 - i * 0.8)) * 20} r={19} fill="#111" />)}
        </g>
        <Corrente de={[395, 215]} ate={[1525, 800]} q={c1} arco={18 * (1 - fecha)} cor="#8D93A6" />
        <Corrente de={[1525, 215]} ate={[395, 800]} q={c2} arco={18 * (1 - fecha)} cor="#8D93A6" />
        {cad > 0 ? <g transform={`translate(${960 + abalo(bate, 8)} ${520 - (1 - cad) * 900}) scale(1.35)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -46 -10 L -46 -64 Q -44 -118 0 -118 Q 44 -118 46 -64 L 46 -10" fill="none" stroke="#111" strokeWidth={34} transform={`translate(0 ${-(1 - fecha) * 26})`} /><path d="M -46 -10 L -46 -64 Q -44 -118 0 -118 Q 44 -118 46 -64 L 46 -10" fill="none" stroke="#B9BFCC" strokeWidth={17} transform={`translate(0 ${-(1 - fecha) * 26})`} />
          <rect x={-78} y={-24} width={156} height={126} rx={20} fill={OURO} /><circle cy={28} r={17} fill="#111" /><path d="M -8 30 L -14 70 L 14 70 L 8 30 Z" fill="#111" />
        </g> : null}
      </Desenho>
      <Texto x={960} y={945} tam={98} o={leg} dy={(1 - leg) * 60}>{campos.legenda}</Texto>
    </Pagina>
  )
}
