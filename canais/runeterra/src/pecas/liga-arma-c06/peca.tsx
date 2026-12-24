import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Chama, Desenho, Espada, img, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Arma ligada à dona',
  descricao: 'As duas metades da espada fincadas na página são circuladas à mão e uma seta torta corre até o quadro de quem é a dona. Para reconhecimentos.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte da dona', padrao: '' }, ...cam(), tempoCirculo: num('A arma é circulada em (s)', 0.4), tempoSeta: num('A seta corre até a dona em (s)', 1.6), legenda: txt('Legenda sob o quadro'), tempoLegenda: num('Legenda entra em (s)', 2.2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const circ = P(campos.tempoCirculo, 0.6), seta = P(campos.tempoSeta, 0.5), leg = P(campos.tempoLegenda, 0.35, quica), quadro = P(0.05, 0.6, quica)
  const chegou = (campos.tempoSeta ?? 1.6) + 0.45
  const risco = (q: number) => ({ pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - q, fill: 'none', stroke: '#D62828', strokeWidth: 15, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={960} y={150} w={800} h={690} transform={`translate(${(1 - quadro) * 1000 + abalo(chegou, 10)}px, 0) scale(${1 + 0.03 * P(chegou, 0.4, quica)})`} />
      <Desenho>
        <path d="M 120 1010 Q 260 985 400 1004 Q 560 980 830 1012" stroke="#111" strokeWidth={10} fill="none" strokeLinecap="round" />
        {[-1, 1].map((m) => (
          <g key={m} transform={`translate(${470 + m * 135} ${560 + (1 - P(0, 0.35, quica)) * -40}) rotate(${180 - m * 13 + Math.sin(T * 3 + m) * 0.8})`}>
            {[-330, -220, -110].map((v, j) => <g key={v} transform={`translate(${-m * 20} ${v}) rotate(180)`}><Chama T={T} i={j + m} s={0.5} /></g>)}
            <Espada parte={m < 0 ? 'dir' : 'esq'} />
          </g>
        ))}
        <path d="M 640 330 C 460 268 210 420 196 680 C 184 930 420 1046 610 992 C 800 930 812 560 690 404 C 640 342 560 316 470 338" {...risco(circ)} opacity={circ > 0 ? 1 : 0} />
        <path d="M 800 560 C 900 470 1010 560 1130 480 C 1190 440 1250 410 1322 400 M 1262 352 L 1330 398 L 1276 462" {...risco(seta)} opacity={seta > 0 ? 1 : 0} />
      </Desenho>
      <Texto x={1360} y={925} tam={86} o={leg} dy={(1 - leg) * 50}>{campos.legenda}</Texto>
    </Pagina>
  )
}
