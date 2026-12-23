import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco } from '../alinhamento-c08/base'
import { C, cam, Desenho, mix, num, quica, Risca, rnd, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Invasores varridos',
  descricao: 'Cinemática em tela cheia com uma horda de machados que invade pelo pé da tela, trava ao ver o monstro e é varrida em dois golpes vermelhos. Para massacres e invasões que dão errado.',
  motor: 'remotion',
  campos: { ...cam(), videoInicio: num('Início no vídeo (s)', 0), quantos: num('Quantos invasores', 7), tempoInvadem: num('A horda entra em (s)', 0.3), tempoTravam: num('Eles travam em (s)', 3.2), tempoGolpe1: num('Primeiro golpe em (s)', 3.66), tempoGolpe2: num('Segundo golpe em (s)', 4.4) },
}

const Machado = () => <g transform="translate(42 -66) rotate(14)" strokeLinejoin="round" strokeLinecap="round"><path d="M 0 40 L 0 -128" stroke="#111" strokeWidth={17} /><path d="M 0 40 L 0 -128" stroke="#7A5230" strokeWidth={9} /><path d="M -4 -132 Q 52 -150 66 -92 Q 40 -96 -4 -78 Z M 4 -132 Q -44 -142 -54 -96 Q -30 -98 4 -80 Z" fill="#AEB6C6" stroke="#111" strokeWidth={6} /></g>

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ti = campos.tempoInvadem ?? 0.3, tt = campos.tempoTravam ?? 3.2, g1 = campos.tempoGolpe1 ?? 3.66, g2 = campos.tempoGolpe2 ?? 4.4, n = Math.max(2, Math.min(10, Math.round(campos.quantos ?? 7)))
  const corte = (t0: number, d: string, chave: string) => { const q = P(t0, 0.2, suave), o = 1 - P(t0 + 0.24, 0.42); return q > 0 && o > 0 ? <g key={chave}><Risca d={d} q={q} cor="#D62828" w={56} o={o} /><Risca d={d} q={q} cor="#fff" w={17} o={o} /></g> : null }
  return (
    <Tela src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} dx={abalo(g1 + 0.08, 24, 5) + abalo(g2 + 0.08, 28, 5)} dy={abalo(g1 + 0.1, 14, 5) + abalo(g2 + 0.1, 16, 5)}>
      <Desenho>
        <path d="M -40 1120 L -40 1030 Q 420 990 960 1022 T 1960 1008 L 1960 1120 Z" fill="#120C0C" opacity={P(0, 0.4)} />
        {Array.from({ length: n }, (_, i) => {
          const alvo = mix(230, 1650, i / (n - 1)) + (rnd(i) - 0.5) * 70, corre = P(ti + (n - 1 - i) * 0.09, 1.5, suave), segue = Math.max(0, Math.min(T, tt) - ti - 1.5) * 42
          const ida = i % 2 ? g2 : g1, xg = i % 2 ? 1 - alvo / 1920 : alvo / 1920, k = Math.max(0, T - ida - 0.03 - xg * 0.18), lado = i % 2 ? -1 : 1
          const trava = P(tt, 0.3, quica), marcha = T < tt ? 1 : 0, tam = 1.3 + rnd(i + 7) * 0.4
          return <Boneco key={i} x={mix(-320 - i * 60, alvo - 60, corre) + segue - trava * 34 + lado * k * 1250} y={1050 + rnd(i + 3) * 26 - marcha * Math.abs(Math.sin(T * 12 + i)) * 18 - k * 1250 + k * k * 1500} s={tam} giro={mix(9, -13, trava) + lado * k * 540} passo={marcha ? Math.sin(T * 12 + i) * 30 : 0} cor="#2A1A16" linha="#FF9A5A"><Machado /></Boneco>
        })}
        {corte(g1, 'M -120 930 Q 760 560 2040 860', 'a')}{corte(g2, 'M 2040 620 Q 1100 1060 -120 800', 'b')}
      </Desenho>
    </Tela>
  )
}
