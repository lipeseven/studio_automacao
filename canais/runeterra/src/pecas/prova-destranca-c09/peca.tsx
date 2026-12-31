import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OURO, Pagina, Quadro, Texto, Traco, cai, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Prova destrancada',
  descricao: 'Página branca: o quadro escuro, acorrentado e com cadeado numerado, se agita; na palavra o cadeado abre, as correntes caem e a arte acende. Paga a promessa da peça Duas provas lacradas.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), numero: txt('Número no cadeado', '2'), fonte: txt('De onde vem a prova'), tempoFonte: num('A fonte se escreve em (s)', 0.2), tempoAgita: num('O quadro se agita em (s)', 0.9), tempoAbre: num('O cadeado abre em (s)', 2.36) },
}

const X = 480, Y = 200, W = 960, H = 660, CX = X + W / 2, CY = Y + H / 2
const CORR: [Pt, Pt][] = [[[X - 20, Y + 70], [X + W + 20, Y + H - 80]], [[X + W + 20, Y + 70], [X - 20, Y + H - 80]]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAbre ?? 2.36, entra = P(0, 0.42, quica), agita = P(campos.tempoAgita, Math.max(0.3, ta - (campos.tempoAgita ?? 0.9)), suave) * (1 - P(ta, 0.15)), abre = P(ta, 0.16, quica), cade = P(ta + 0.14, 0.7, cai), solto = P(ta + 0.08, 0.75, solta), luz = P(ta + 0.1, 0.45)
  const dx = Math.sin(T * 48) * 8 * agita + abalo(ta, 16), dy = (1 - entra) * -1000
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>{luz > 0 ? Array.from({ length: 18 }, (_, i) => { const g = (i / 18) * Math.PI * 2 + 0.1, q = P(ta + 0.1, 0.6), d = 0.9 + q * 0.2; return <path key={i} d={`M ${CX + Math.cos(g) * 640 * d} ${CY + Math.sin(g) * 450 * d} l ${Math.cos(g) * 70} ${Math.sin(g) * 56}`} stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={(1 - P(ta + 0.6, 0.6)) * (Math.cos(g) < -0.4 && Math.sin(g) < -0.3 ? 0 : 1)} /> }) : null}</Desenho>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translate(${dx}px, ${dy}px) rotate(${Math.sin(T * 1.6) * 0.6 + dx * 0.06}deg) scale(${1 + Math.sin(luz * Math.PI) * 0.05})`} filtro={`brightness(${mix(0.28, 1, luz)}) saturate(${mix(0.4, 1, luz)})`} />
      <Desenho>
        <g transform={`translate(${dx} ${dy})`}>
          {solto < 1 ? CORR.map(([de, ate], i) => (
            <g key={i} transform={`translate(${(i ? 1 : -1) * solto * 500} ${solto * solto * 1000}) rotate(${(i ? 1 : -1) * solto * 50} ${CX} ${CY})`}>
              <Traco de={de} ate={ate} q={1} s={i + 4} w={38} /><Traco de={de} ate={ate} q={1} s={i + 4} w={20} cor="#B9C0CC" />
              {Array.from({ length: 11 }, (_, k) => { const u = (k + 0.5) / 11; return <circle key={k} cx={mix(de[0], ate[0], u) + (rnd(k + i) - 0.5) * 6} cy={mix(de[1], ate[1], u)} r={10} fill="#fff" stroke="#111" strokeWidth={5} /> })}
            </g>
          )) : null}
          {cade < 1 ? <g transform={`translate(${CX} ${CY + cade * 900}) rotate(${cade * 40}) scale(1.35)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            <g transform={`translate(0 ${-abre * 34}) rotate(${abre * 26} 46 -30)`}><path d="M -46 -30 L -46 -72 Q -44 -124 0 -124 Q 44 -124 46 -72 L 46 -30" fill="none" strokeWidth={34} /><path d="M -46 -30 L -46 -72 Q -44 -124 0 -124 Q 44 -124 46 -72 L 46 -30" fill="none" stroke="#B9C0CC" strokeWidth={16} /></g>
            <path d="M -84 -40 L 84 -42 L 80 92 L -82 90 Z" fill={OURO} />
          </g> : null}
        </g>
      </Desenho>
      {cade < 1 ? <Texto x={CX + dx} y={CY + 34 + cade * 900 + dy} tam={140} giro={cade * 40}>{campos.numero}</Texto> : null}
      <Texto x={960} y={960} tam={84} o={P(campos.tempoFonte, 0.35, quica)}>{campos.fonte}</Texto>
    </Pagina>
  )
}
