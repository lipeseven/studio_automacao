import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cam, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from './base'

export const meta: MetaDaPeca = {
  nome: 'Conto que ergue o quadro',
  descricao: 'Página branca: um quadro tracejado vazio murcha e é empurrado para fora pelo quadro do personagem; um livro sobe por baixo e ergue o quadro, que ganha tamanho; no fim, um balão de fala abre só com reticências. Para quem deve a fama a uma boa história.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    vazio: txt('Nome no quadro vazio'), legendaVazio: txt('Legenda do quadro vazio'), tempoMurcha: num('O quadro vazio murcha em (s)', 4.4),
    tempoEmpurra: num('O personagem empurra em (s)', 5.5), livro1: txt('Página esquerda do livro'), livro2: txt('Página direita do livro'),
    tempoLivro: num('O livro ergue o quadro em (s)', 6.92), tempoBalao: num('Balão mudo em (s)', 8.6),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEmpurra ?? 5.5, tl = campos.tempoLivro ?? 6.92, tb = campos.tempoBalao ?? 8.6
  const recua = P(te - 0.28, 0.28, suave) * (1 - P(te, 0.12)), vai = P(te, 0.55, quica), sai = P(te + 0.1, 0.6, suave)
  const murcha = P(campos.tempoMurcha, 0.6, quica), leg = P(campos.tempoMurcha, 0.35, quica)
  const livro = P(tl, 0.55, quica), balao = P(tb, 0.4, quica)
  const x = mix(1010, 590, vai) + recua * 50, y = mix(300, 200, livro)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {sai < 1 ? (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '480px 760px', transform: `translate(${-1100 * sai}px, 0) rotate(${murcha * -5 - sai * 12}deg) scale(1, ${1 - murcha * 0.12})` }}>
          <Desenho><rect x={170} y={300} width={620} height={440} rx={12} fill="none" stroke="#8A8A8A" strokeWidth={7} strokeDasharray="30 20" strokeDashoffset={-T * 26} /></Desenho>
          <Texto x={480} y={520} tam={98}>{campos.vazio}</Texto>
          <Texto x={480} y={835} tam={76} o={leg} dy={(1 - leg) * 40}>{campos.legendaVazio}</Texto>
        </div>
      ) : null}
      <Desenho>
        <g transform={`translate(960 ${mix(1420, 930, livro)}) rotate(${Math.sin(T * 1.6) * 0.8})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -500 -112 L -508 62 Q -230 14 0 84 Q 230 14 508 62 L 500 -112 Z" fill="#5B2A86" />
          <path d="M 0 60 Q -210 -10 -478 28 L -472 -136 Q -210 -178 0 -98 Z" fill="#FFF7E3" /><path d="M 0 60 Q 210 -10 478 28 L 472 -136 Q 210 -178 0 -98 Z" fill="#FFF7E3" />
        </g>
      </Desenho>
      <Texto x={730} y={mix(1360, 872, livro)} tam={86} giro={-1}>{campos.livro1}</Texto>
      <Texto x={1190} y={mix(1360, 872, livro)} tam={86} giro={1}>{campos.livro2}</Texto>
      <Quadro src={campos.imagem} a={a} x={x} y={y} w={740} h={500} transform={`translate(${abalo(te + 0.12, 12)}px, ${Math.sin(T * 1.6) * 4 * livro}px) rotate(${recua * 3 - Math.sin(vai * Math.PI) * 3}deg) scale(${mix(1, 1.1, livro)})`} />
      {balao > 0 ? (
        <Desenho>
          <g transform={`translate(1600 330) scale(${balao}) rotate(${Math.sin(T * 2.2) * 2})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            <path d="M -170 -20 Q -176 -122 -10 -124 Q 172 -122 170 -14 Q 168 88 10 90 L -70 86 L -196 164 L -132 58 Q -168 34 -170 -20 Z" fill="#fff" />
            {[-80, 0, 80].map((dx, i) => { const q = P(tb + 0.2 + i * 0.2, 0.25, quica); return <circle key={dx} cx={dx} cy={-18 - Math.max(0, Math.sin(T * 5 - i * 0.8)) * 14} r={21 * q} fill="#111" stroke="none" /> })}
          </g>
        </Desenho>
      ) : null}
    </Pagina>
  )
}
