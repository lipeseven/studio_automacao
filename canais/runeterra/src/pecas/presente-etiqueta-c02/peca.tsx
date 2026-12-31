import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ACIDO, Desenho, Mancha, Pagina, Quadro, Texto, cam, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Presente com etiqueta de dois lados',
  descricao: 'Página branca: o quadro vem embrulhado como presente, com um nome gentil na etiqueta; ele treme, o laço arrebenta, uma mancha estoura por trás e a etiqueta vira, mostrando o nome verdadeiro.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    nomeGentil: txt('Nome gentil'), tempoGentil: num('Etiqueta entra em (s)', 1), tempoTreme: num('O presente treme em (s)', 3.4),
    nomeReal: txt('Nome verdadeiro'), tempoVira: num('A etiqueta vira em (s)', 4.5),
    corFita: { tipo: 'cor', rotulo: 'Cor da fita', padrao: '#F08BB4' }, corMancha: { tipo: 'cor', rotulo: 'Cor da mancha', padrao: ACIDO },
  },
}

const X = 560, Y = 225, W = 800, H = 520, CX = X + W / 2, CY = Y + H / 2

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const fita = campos.corFita ?? '#F08BB4', verde = campos.corMancha ?? ACIDO, tv = campos.tempoVira ?? 4.5, tt = campos.tempoTreme ?? 3.4
  const entra = P(0, 0.55, quica), et = P(campos.tempoGentil, 0.45, quica), nervo = P(tt, Math.max(0.3, tv - tt), suave) * (1 - P(tv, 0.2))
  const solto = P(tv, 0.8, solta), gira = P(tv, 0.45, suave), boom = P(tv, 0.45, quica)
  const treme = Math.sin(T * 55) * 9 * nervo + abalo(tv, 16)
  const queda = (1 - entra) * -1000, lado = Math.cos(gira * Math.PI)
  const faixa = (d: string, dx: number, dy: number, g: number) => <path d={d} fill={fita} stroke="#111" strokeWidth={7} strokeLinejoin="round" opacity={1 - solto} transform={`translate(${dx * solto} ${dy * solto}) rotate(${g * solto} ${CX} ${CY})`} />
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {boom > 0 ? (
        <Desenho>
          <Mancha x={CX} y={CY + 20} r={540 * boom} s={8} cor={verde} contorno={12} />
          {Array.from({ length: 10 }, (_, i) => { const g = (i / 10) * Math.PI * 2 + 0.3, d = (640 + rnd(i) * 200) * boom; return <Mancha key={i} x={CX + Math.cos(g) * d * 1.15} y={CY + 60 + Math.sin(g) * d * 0.6} r={(28 + rnd(i + 9) * 44) * boom} s={i * 7 + 2} cor={verde} /> })}
        </Desenho>
      ) : null}
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translate(${treme}px, ${queda}px) rotate(${treme * 0.12}deg) scale(${1 + nervo * 0.03 + boom * 0.04})`} />
      <Desenho>
        <g transform={`translate(${treme} ${queda})`}>
          {faixa(`M ${CX - 38} ${Y - 6} L ${CX + 38} ${Y - 6} L ${CX + 34} ${CY} L ${CX - 40} ${CY} Z`, -260, -620, -80)}
          {faixa(`M ${CX - 40} ${CY} L ${CX + 34} ${CY} L ${CX + 38} ${Y + H + 6} L ${CX - 36} ${Y + H + 6} Z`, 220, 620, 70)}
          {faixa(`M ${X - 6} ${CY - 36} L ${CX} ${CY - 40} L ${CX} ${CY + 34} L ${X - 6} ${CY + 38} Z`, -820, 60, 50)}
          {faixa(`M ${CX} ${CY - 40} L ${X + W + 6} ${CY - 36} L ${X + W + 6} ${CY + 38} L ${CX} ${CY + 34} Z`, 820, -40, -50)}
          <g transform={`translate(${CX} ${CY - 520 * solto}) rotate(${Math.sin(T * 3) * 3 + solto * 160}) scale(${1 + nervo * 0.12})`} opacity={1 - solto} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M -14 10 L -86 118 L -44 112 L -28 142 L 10 20 Z M 14 10 L 86 118 L 44 112 L 28 142 L -10 20 Z" fill={fita} />
            {[-1, 1].map((l) => <g key={l} transform={`scale(${l} 1)`}><path d="M 6 0 Q 60 -110 158 -74 Q 186 6 134 58 Q 60 62 6 0 Z" fill={fita} /><path d="M 30 -8 Q 72 -54 118 -42 Q 130 4 104 26 Q 66 24 30 -8 Z" fill="#111" opacity={0.18} stroke="none" /></g>)}
            <rect x={-30} y={-28} width={60} height={56} rx={15} fill={fita} />
          </g>
        </g>
      </Desenho>
      {et > 0 ? (
        <div style={{ position: 'absolute', left: 360, top: 805, width: 1200, height: 190, opacity: Math.min(1, et), transform: `translate(${treme * 0.6}px, ${(1 - et) * 260}px) rotate(${-2 + Math.sin(T * 1.9) * 0.7 + gira * 3.5}deg) scale(1, ${Math.max(0.02, Math.abs(lado))})` }}>
          <svg width={1200} height={190} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d="M 64 6 L 1192 0 L 1184 96 L 1196 186 L 62 190 L 4 98 Z" fill={lado < 0 ? '#1B0B2E' : '#FFF7E3'} stroke="#111" strokeWidth={9} strokeLinejoin="round" /><circle cx={66} cy={96} r={16} fill="#fff" stroke="#111" strokeWidth={7} /></svg>
          <Texto x={625} y={95} tam={lado < 0 ? 122 : 104} claro={lado < 0}>{lado < 0 ? campos.nomeReal : campos.nomeGentil}</Texto>
        </div>
      ) : null}
    </Pagina>
  )
}
