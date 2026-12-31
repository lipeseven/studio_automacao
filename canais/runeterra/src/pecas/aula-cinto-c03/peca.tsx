import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Estrela, num, OURO, pag, Pagina, pousa, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { APOIO } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Lousa e cinto de troféus',
  descricao: 'O retrato pendurado numa lousa escolar com a aula escrita a giz; depois um cinto atravessa a página embaixo, joias em forma de estrela se encaixam nele uma a uma e perdem o brilho. Para quem esconde um segredo sombrio atrás de um trabalho comum.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), nome: txt('Nome no retrato'), tempoNome: num('Nome entra em (s)', 1), linha1: txt('Giz: linha 1'), tempo1: num('Linha 1 em (s)', 1.8), linha2: txt('Giz: linha 2'), tempo2: num('Linha 2 em (s)', 2.2),
    tempoCinto: num('O cinto atravessa a página em (s)', 4.2), tempoJoias: num('As joias se encaixam em (s)', 4.9), tempoApagam: num('As joias perdem o brilho em (s)', 5.9),
  },
}

const CORES = ['#F47FB2', '#6FD0F2', '#FFD84F', '#8FE08A', '#C59BF5']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJoias ?? 4.9, ta = campos.tempoApagam ?? 5.9
  const lousa = P(0, 0.55, quica), n = P(campos.tempoNome ?? 1, 0.35, quica), l1 = P(campos.tempo1 ?? 1.8, 0.35), l2 = P(campos.tempo2 ?? 2.2, 0.35), cinto = P(campos.tempoCinto ?? 4.2, 0.6, pousa)
  const bx = (1 - cinto) * -2000, dy = (1 - lousa) * -900
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(0 ${dy})`}>
          <rect x={235} y={150} width={1500} height={600} rx={14} fill="#A8703C" stroke="#111" strokeWidth={7} /><rect x={262} y={177} width={1446} height={546} fill="#24503F" stroke="#111" strokeWidth={5} />
          <path d="M 330 690 Q 600 640 900 700 M 1100 215 Q 1400 240 1640 205" stroke="#fff" strokeWidth={46} opacity={0.05} fill="none" strokeLinecap="round" />
          <rect x={1330} y={738} width={250} height={26} rx={8} fill="#8A5A2B" stroke="#111" strokeWidth={5} /><rect x={1370} y={722} width={66} height={17} rx={6} fill="#fff" stroke="#111" strokeWidth={4} />
          <Risca d="M 940 565 Q 1240 545 1600 570" q={P((campos.tempo2 ?? 2.2) + 0.3, 0.45, suave)} cor="#F3F1E6" w={9} />
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={310} y={212} w={540} h={475} filtro="brightness(1.45)" transform={`translateY(${dy}px) rotate(${-2 + Math.sin(T * 1.9) * 0.9}deg)`} origem="50% 0%" />
      <Texto x={580} y={640} tam={84} claro o={n} dy={(1 - n) * 40}>{campos.nome}</Texto>
      <Texto x={1275} y={345} tam={104} cor="#F3F1E6" o={l1} dy={(1 - l1) * 24} giro={-1.5}>{campos.linha1}</Texto>
      <Texto x={1275} y={480} tam={104} cor="#F3F1E6" o={l2} dy={(1 - l2) * 24} giro={-1.5}>{campos.linha2}</Texto>
      <Desenho>
        <g transform={`translate(${bx} ${Math.sin(T * 1.8) * 4})`}>
          <path d="M -60 842 Q 960 930 1980 842 V 962 Q 960 1050 -60 962 Z" fill={identidade.paleta.apoio ?? APOIO} stroke="#111" strokeWidth={8} /><path d="M -60 862 Q 960 950 1980 862 M -60 942 Q 960 1030 1980 942" fill="none" stroke="#8B7BB8" strokeWidth={5} strokeDasharray="22 16" />
          <rect x={885} y={868} width={150} height={156} rx={20} fill={OURO} stroke="#111" strokeWidth={9} /><rect x={922} y={905} width={76} height={82} rx={10} fill={APOIO} stroke="#111" strokeWidth={7} />
        </g>
        {[230, 480, 730, 1190, 1440, 1690].map((x, i) => {
          const q = P(tj + i * 0.13, 0.4, quica), y = 902 + 44 * (1 - ((x - 960) / 1020) ** 2), fosca = P(ta + i * 0.1, 0.3)
          return q > 0 ? <g key={x} transform={`translate(${x} ${y - (1 - q) * 330 + Math.sin(T * 1.8) * 4}) rotate(${(1 - q) * 160 + fosca * (i % 2 ? 9 : -9)}) scale(${1.32 * (0.5 + 0.5 * q) + Math.sin(T * 6 + i) * 0.05 * (1 - fosca)})`}><Estrela cor={CORES[i % 5]} /><g opacity={fosca}><Estrela cor="#77737F" /><path d="M -4 -30 L 8 -8 L -7 4 L 6 26" fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" /></g></g> : null
        })}
      </Desenho>
    </Pagina>
  )
}
