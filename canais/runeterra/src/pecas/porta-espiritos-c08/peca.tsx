import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, Desenho, Risca, Tela, cam, mix, num, quica, rnd, suave, useArte, useCena, type C } from '../alinhamento-c08/base'
import { Alma } from './alma'

export const meta: MetaDaPeca = {
  nome: 'Porta que devolve os mortos',
  descricao: 'Arte em tela cheia: uma porta de luz se desenha à mão no ar, abre as duas folhas e solta almas, que voam até as pessoas que as esperam ao pé da tela.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Arte em tela cheia'),
    portaX: num('Porta: X (0 a 1)', 0.64),
    tempoPorta: num('Porta se desenha em (s)', 1),
    tempoAbre: num('Porta se abre em (s)', 2.5),
    tempoAlmas: num('Almas saem em (s)', 3.2),
    quantidade: num('Quantidade de almas', 9),
  },
}

const GENTE = [250, 560, 900, 1560]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const px = (campos.portaX ?? 0.64) * 1920, topo = 150, base = 770, meia = 190
  const des = P(campos.tempoPorta ?? 1, 0.9, suave)
  const abre = P(campos.tempoAbre ?? 2.5, 0.9, suave)
  const ta = campos.tempoAlmas ?? 3.2
  const n = Math.max(1, Math.round(campos.quantidade ?? 9))
  const folha = mix(1, 0.16, abre)
  return (
    <Tela src={campos.imagem} a={a}>
      <Brilho x={px} y={460} r={760} o={abre * (0.8 + 0.08 * Math.sin(T * 4))} cor="255,196,226" />
      <Desenho>
        <defs>
          <linearGradient id="luz-da-porta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#FFD3EA" /></linearGradient>
        </defs>
        {/* vão de luz, que só existe com a porta aberta */}
        <rect x={px - meia} y={topo} width={meia * 2} height={base - topo} fill="url(#luz-da-porta)" opacity={abre} />
        {[-1, 1].map((l) => (
          <g key={l} transform={`translate(${px + l * meia} ${topo}) scale(${-l * folha} 1)`} opacity={des}>
            <path d={`M 0 0 L ${meia} ${abre * 46} L ${meia} ${base - topo - abre * 46} L 0 ${base - topo} Z`} fill="#FFF6FA" fillOpacity={0.86} stroke="#111" strokeWidth={8} strokeLinejoin="round" />
            <path d={`M 26 150 L ${meia - 22} 154 M 28 310 L ${meia - 20} 306 M 26 470 L ${meia - 22} 474 M ${meia / 2} 40 L ${meia / 2 + 3} ${base - topo - 44}`} stroke="#B4557F" strokeWidth={7} strokeLinecap="round" fill="none" />
          </g>
        ))}
        <Risca q={des} w={26} d={`M ${px - meia - 14} ${base + 8} L ${px - meia - 20} ${topo - 26} M ${px + meia + 16} ${base + 6} L ${px + meia + 20} ${topo - 28}`} />
        <Risca q={des} w={14} cor="#D9517F" d={`M ${px - meia - 14} ${base + 4} L ${px - meia - 20} ${topo - 26} M ${px + meia + 16} ${base + 2} L ${px + meia + 20} ${topo - 28}`} />
        <Risca q={des} w={44} d={`M ${px - meia - 100} ${topo - 62} Q ${px} ${topo - 20} ${px + meia + 104} ${topo - 66}`} />
        <Risca q={des} w={30} cor="#D9517F" d={`M ${px - meia - 100} ${topo - 62} Q ${px} ${topo - 20} ${px + meia + 104} ${topo - 66}`} />

        {GENTE.map((x, i) => {
          const e = P(ta - 0.35 + i * 0.09, 0.6, quica)
          return e > 0 ? <Boneco key={x} x={x} y={1110 + (1 - e) * 340 + Math.sin(T * 5 + i) * 5} s={1.35 - (i % 2) * 0.16} pose="bracos" linha="#fff" /> : null
        })}
        {Array.from({ length: n }, (_, i) => {
          const u = P(ta + i * 0.1, 0.95 + rnd(i) * 0.3, suave)
          if (u <= 0) return null
          const alvo = GENTE[i % GENTE.length] + (rnd(i + 9) - 0.5) * 170
          const ay = 770 - Math.floor(i / GENTE.length) * 120
          const x = mix(px, alvo, u) + Math.sin(u * Math.PI) * (rnd(i + 3) - 0.5) * 420
          const y = mix(470, ay, u) - Math.sin(u * Math.PI) * 150 + Math.sin(T * 3 + i) * 9
          return <Alma key={i} x={x} y={y} s={mix(0.3, 1.05, u)} o={Math.min(1, u * 6)} T={T} i={i} cor={i % 2 ? '#FFD9EC' : '#CFE9FF'} />
        })}
      </Desenho>
    </Tela>
  )
}
