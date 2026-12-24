import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, num, OURO, pag, Pagina, Pena, pousa, quica, Quadro, rnd, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Voo rumo ao cume',
  descricao: 'O quadro da personagem levanta voo soltando penas, sobe até perto do cume iluminado e para antes do lugar tracejado que a espera ao lado de outro nome. Para buscas que não se completam.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte de quem voa', padrao: '' }, ...cam(), tempoVoa: num('Ela levanta voo em (s)', 1), tempoLuz: num('O cume acende em (s)', 3), tempoLugar: num('O lugar tracejado surge em (s)', 4.6), nome: txt('Nome no cume'), tempoNome: num('Nome entra em (s)', 5.4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVoa ?? 1, fim = quadros / fps
  const entra = P(0, 0.45, quica), agacha = P(tv - 0.25, 0.25) * (1 - P(tv, 0.2)), voa = P(tv, Math.max(1.2, (campos.tempoLugar ?? 4.6) - tv), suave), tenta = P((campos.tempoLugar ?? 4.6) + 0.3, Math.max(0.6, fim - (campos.tempoLugar ?? 4.6) - 0.3), pousa)
  const luz = P(campos.tempoLuz, 0.8, pousa), lugar = P(campos.tempoLugar, 0.5), nome = P(campos.tempoNome, 0.5, pousa)
  const x = 170 + voa * 420 + tenta * 60, y = 440 + agacha * 46 - voa * 215 - Math.sin(voa * Math.PI) * 40 + Math.sin(T * 2.6) * 12 * voa
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(0 ${(1 - entra) * 700})`}>
          {luz > 0 ? <g opacity={luz} transform={`rotate(${T * 7} 1600 420)`}>{Array.from({ length: 14 }, (_, i) => <path key={i} d="M 0 -150 L -16 -262 L 16 -262 Z" transform={`translate(1600 420) rotate(${i * 25.7}) scale(${0.7 + 0.3 * luz + 0.05 * Math.sin(T * 6 + i)})`} fill={OURO} opacity={0.75} />)}</g> : null}
          <path d="M 700 1100 L 1010 900 L 1120 930 L 1300 720 L 1390 745 L 1600 420 L 1690 545 L 1760 575 L 1930 820 L 1930 1100 Z" fill="#8E93B8" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <path d="M 1475 612 L 1600 420 L 1690 545 L 1738 566 L 1690 610 L 1640 570 L 1580 640 L 1530 590 Z" fill="#fff" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
          <path d="M 1290 1100 Q 1380 930 1460 860 M 1660 1100 Q 1700 880 1760 800" stroke="#5E6390" strokeWidth={10} fill="none" strokeLinecap="round" />
          <circle cx={1600} cy={400} r={54 * luz} fill="#FFF6D8" stroke={OURO} strokeWidth={16} />
        </g>
        <rect x={1300} y={255} width={200} height={160} rx={16} fill="none" stroke="#777" strokeWidth={9} strokeDasharray="26 20" strokeDashoffset={-T * 30} opacity={lugar} strokeLinecap="round" />
        {Array.from({ length: 14 }, (_, i) => {
          const t0 = tv + i * 0.2, k = T - t0
          if (k <= 0 || k > 2.4) return null
          return <g key={i} transform={`translate(${280 + i * 30 + rnd(i) * 340 + Math.sin(k * 3 + i) * 40} ${800 - i * 18 + k * 95}) rotate(${Math.sin(k * 3 + i) * 50 + i * 40}) scale(${0.75 + rnd(i + 5) * 0.5})`} opacity={Math.min(1, k * 5) * Math.max(0, 1 - k / 2.4)}><Pena /></g>
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x} y={y} w={660} h={480} transform={`translateY(${(1 - entra) * 800}px) rotate(${-voa * 4 * (1 - tenta) - Math.sin(voa * Math.PI) * 5}deg)`} />
      <Texto x={1600} y={208} tam={84} o={nome} dy={(1 - nome) * -110}>{campos.nome}</Texto>
    </Pagina>
  )
}
