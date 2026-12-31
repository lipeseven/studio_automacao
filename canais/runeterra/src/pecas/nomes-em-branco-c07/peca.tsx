import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Mae, Menina, Pagina, Quadro, cai, cam, limita, mix, num, pag, quica, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Nomes em branco',
  descricao: 'Página branca: uma lista em que todo rosto tem nome embaixo, ao lado de dois círculos cujo nome ficou em branco; um lápis vem escrever, hesita, quebra a ponta e cai. Para nomes que a história nunca diz.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Lista com nomes'), tempoLapis: num('O lápis tenta escrever em (s)', 0.78), tempoQuebra: num('A ponta quebra em (s)', 1.62) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLapis ?? 0.78, tq = campos.tempoQuebra ?? 1.62, entra = P(0, 0.4, quica), vem = P(tl - 0.25, 0.3, quica), cair = P(tq, 0.5, cai), quebra = T > tq
  const lx = mix(1330, 1400, limita((T - tl) / Math.max(0.2, tq - tl))) + (quebra ? 0 : Math.sin(T * 42) * 5), ly = 770 + (quebra ? 0 : Math.cos(T * 37) * 5)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={90} y={290} w={980} h={547} transform={`translateX(${(1 - entra) * -1150}px) rotate(-1.5deg)`} />
      <Desenho>
        <defs>{[1330, 1680].map((x) => <clipPath key={x} id={`nb-${x}-c07`}><circle cx={x} cy={500} r={148} /></clipPath>)}</defs>
        <g transform={`translate(${(1 - entra) * 900} 0)`}>
          {[1330, 1680].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={500} r={148} fill={i ? '#CFE6F2' : '#F3DFC0'} />
              <g clipPath={`url(#nb-${x}-c07)`}>{i ? <Menina x={x} y={860} s={2.1} giro={Math.sin(T * 3) * 2} /> : <Mae x={x} y={860} s={2.1} giro={Math.sin(T * 2.4) * 2} />}</g>
              <circle cx={x} cy={500} r={148} fill="none" stroke="#111" strokeWidth={13} />
              <path d={`M ${x - 145} 706 L ${x + 145} 702 L ${x + 143} 804 L ${x - 146} 800 Z`} fill="#fff" stroke="#111" strokeWidth={7} strokeDasharray="22 17" strokeDashoffset={-T * 36} strokeLinecap="round" />
            </g>
          ))}
        </g>
        {vem > 0 ? (
          <g transform={`translate(${lx + cair * 60} ${mix(ly - 700, ly, vem) + cair * 620}) rotate(${32 + cair * 130})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M -26 -60 L 26 -60 L 26 -300 L -26 -300 Z" fill="#F2A71B" /><path d="M -26 -300 L 26 -300 L 26 -346 L -26 -346 Z" fill="#E58AA0" /><path d={quebra ? 'M -26 -60 L 26 -60 L 14 -30 L 4 -40 L -8 -26 Z' : 'M -26 -60 L 26 -60 L 0 0 Z'} fill="#F4DDB8" />{quebra ? null : <path d="M -8 -18 L 8 -18 L 0 0 Z" fill="#111" />}
          </g>
        ) : null}
        {quebra ? <path transform={`translate(${1400 - (T - tq) * 260} ${760 - Math.sin(limita((T - tq) / 0.5) * Math.PI) * 120 + (T - tq) * 420}) rotate(${(T - tq) * 900})`} d="M -10 -14 L 10 -14 L 0 14 Z" fill="#111" stroke="#111" strokeWidth={5} /> : null}
      </Desenho>
    </Pagina>
  )
}
