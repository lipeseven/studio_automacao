import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Coroa, Desenho, Estrela, mix, num, pag, Pagina, pousa, Quadro, quica, Risca, Sol, solta, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Coroa de presente',
  descricao: 'O quadro desce diante de um povo que sobe pelo pé da tela e pula de braços erguidos; o nome é gritado e uma coroa sai do meio da multidão e pousa em cima do quadro. Para adoração e presentes.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoPovo: num('O povo chega em (s)', 0.48), tempoAdora: num('Adoração em (s)', 2.2), nome: txt('Nome dado'), tempoNome: num('Nome entra em (s)', 4.16), tempoCoroa: num('A coroa sobe em (s)', 4.84), tempoPousa: num('A coroa pousa em (s)', 5.7) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCoroa ?? 4.84, tp = Math.max(tc + 0.3, campos.tempoPousa ?? 5.7), ta = campos.tempoAdora ?? 2.2
  const desce = P(0, 0.9, pousa), festa = P(ta, 0.5), nome = P(campos.tempoNome ?? 4.16, 0.45, quica), sobe = P(tc, (tp - tc) * 0.68, solta), pouso = P(tc + (tp - tc) * 0.68, (tp - tc) * 0.32, cai)
  const bate = abalo(tp, 10), flutua = Math.sin(T * 1.5) * 7
  const pessoa = (i: number, fundo: boolean) => {
    const q = P((campos.tempoPovo ?? 0.48) - 0.3 + (i % 5) * 0.09, 0.45, quica), pulo = Math.abs(Math.sin(T * (5 + rndp(i)) + i * 1.7)) * (10 + festa * 46)
    return <Boneco key={i} x={(fundo ? 170 : 80) + i * (fundo ? 176 : 196)} y={mix(1400, fundo ? 1045 : 1105, q) - pulo} s={(fundo ? 0.95 : 1.2) + (i % 3) * 0.06} pose="bracos" cor={fundo ? '#5B5F86' : ['#1B1F4B', '#14121C', '#33263F'][i % 3]} giro={Math.sin(T * 4 + i) * 4 * festa} />
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const g = (i / 7) * Math.PI, r = 460 + Math.sin(T * 6 + i) * 24; return <Risca key={i} d={`M ${960 - Math.cos(g) * r} ${600 - Math.sin(g) * r * 0.72} L ${960 - Math.cos(g) * (r + 110)} ${600 - Math.sin(g) * (r + 110) * 0.72}`} q={P(ta + 0.06 * i, 0.3)} cor="#FFC23D" w={16} /> })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={610} y={310} w={700} h={450} origem="50% 100%" transform={`translateY(${(desce - 1) * 700 + flutua + bate}px) rotate(${Math.sin(T * 1.2) * 0.9}deg) scaleY(${1 - Math.abs(bate) * 0.003})`} />
      <Desenho>
        {nome > 0 ? <g transform={`translate(330 ${mix(900, 520, nome)}) scale(${1.35 + Math.sin(T * 5) * 0.03})`}><Sol T={T * 2} /></g> : null}
        {Array.from({ length: 10 }, (_, i) => pessoa(i, true))}{Array.from({ length: 10 }, (_, i) => pessoa(i, false))}
        {sobe > 0 ? <g transform={`translate(960 ${mix(mix(1000, 262, sobe), 322, pouso) + pouso * (flutua + bate)}) rotate(${(1 - sobe) * -24 + Math.sin(T * 1.2) * 0.9 * pouso}) scale(${mix(0.8, 1.35, sobe)})`}><Coroa /></g> : null}
        {[0, 1, 2, 3].map((i) => { const k = P(tp + i * 0.06, 0.6); return k > 0 && k < 1 ? <g key={i} opacity={1 - k * k} transform={`translate(${960 + [-1, 1, -1.5, 1.5][i] * (150 + k * 130)} ${[230, 230, 300, 300][i] - k * 50}) scale(0.8) rotate(${k * 120})`}><Estrela /></g> : null })}
      </Desenho>
      <Texto x={1600} y={520} tam={230} o={nome} esc={0.4 + nome * 0.6} giro={5 + Math.sin(T * 5) * 1.2}>{campos.nome}</Texto>
    </Pagina>
  )
}
const rndp = (i: number) => (i * 0.37) % 1.4
