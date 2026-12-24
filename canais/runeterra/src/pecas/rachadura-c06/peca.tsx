import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, Midia, num, quica, rnd, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Primeira rachadura',
  descricao: 'Uma rachadura desce pela tela cheia, a arte se parte em duas e as metades se afastam mais a cada golpe. Para o primeiro sinal de ruptura.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoRacha: num('A rachadura desce em (s)', 0.6), tempoGolpe: num('Segundo golpe em (s)', 1.5), palavra: txt('Nome do lugar'), tempoPalavra: num('Nome entra em (s)', 2), palavraX: num('Nome: X (0 a 1)', 0.27), palavraY: num('Nome: Y (0 a 1)', 0.84) },
}

const LINHA: [number, number][] = [[1130, -40], [1070, 130], [1150, 250], [1010, 400], [1080, 540], [930, 690], [1000, 830], [880, 960], [910, 1120]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRacha ?? 0.6, tg = campos.tempoGolpe ?? 1.5
  const racha = P(tr, 0.45), abre = P(tr + 0.4, 0.35, quica) * 16 + P(tg, 0.4, quica) * 34 + Math.max(0, T - tg) * 3, pal = P(campos.tempoPalavra, 0.4, quica)
  const pts = LINHA.map(([x, y]) => `${x}px ${y}px`)
  const treme = abalo(tr + 0.4, 13) + abalo(tg, 20)
  const d = LINHA.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ')
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.apoio ?? '#1B1F4B' }}>
      {[-1, 1].map((m) => (
        <AbsoluteFill key={m} style={{ clipPath: m < 0 ? `polygon(-100px -40px, ${pts.join(', ')}, -100px 1120px)` : `polygon(2020px -40px, ${pts.join(', ')}, 2020px 1120px)`, transform: `translate(${m * abre + treme}px, ${m * abre * 0.45}px) rotate(${m * abre * 0.018}deg) scale(1.03)` }}><Midia src={campos.imagem} a={a} /></AbsoluteFill>
      ))}
      <Desenho>
        {abre < 4 ? [{ c: '#111', w: 22 }, { c: '#fff', w: 8 }].map((k) => <path key={k.w} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - racha} stroke={k.c} strokeWidth={k.w} fill="none" strokeLinejoin="round" opacity={racha > 0 ? 1 : 0} />) : null}
        {[tr + 0.4, tg].map((t) => Array.from({ length: 16 }, (_, i) => {
          const k = T - t
          if (k <= 0 || k > 1.2) return null
          const [x, y] = LINHA[1 + (i % 7)], m = i % 2 ? 1 : -1
          return <path key={`${t}-${i}`} d="M -16 10 L 0 -18 L 18 8 Z" transform={`translate(${x + m * (90 + rnd(i) * 260) * k} ${y - 140 * k + 640 * k * k}) rotate(${k * 380 * m}) scale(${0.7 + rnd(i + 9) * 1.1})`} fill="#8C8C96" stroke="#111" strokeWidth={5} />
        }))}
      </Desenho>
      <Texto x={(campos.palavraX ?? 0.27) * 1920} y={(campos.palavraY ?? 0.84) * 1080} tam={170} o={pal} dy={(1 - pal) * 110} claro>{campos.palavra}</Texto>
    </AbsoluteFill>
  )
}
