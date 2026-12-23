import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Desenho, mix, naTela, num, rnd, suave, Tela, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Continua tentando',
  descricao: 'Tela cheia: uma luz sai da mão da personagem até alguém, que vira as costas e vai embora; a luz se apaga, e ela manda outra, e outra, cada vez mais. Para quem insiste em ajudar.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.695), maoX: num('Mão X', 0.355), maoY: num('Mão Y', 0.475), tempoOferece: num('A primeira luz sai em (s)', 0.84), tempoRecusa: num('A pessoa vai embora em (s)', 2.2), tempoApaga: num('A luz se apaga em (s)', 2.78), temposTenta: { tipo: 'texto', rotulo: 'Novas luzes saem em (s, separados por espaço)', padrao: '3.42 3.9 4.32' } },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [mx, my] = naTela(a, campos.proporcao ?? 1.695)(campos.maoX ?? 0.355, campos.maoY ?? 0.475)
  const tr = campos.tempoRecusa ?? 2.2, vai = P(campos.tempoOferece, 1.1, suave), vira = P(tr, 0.4, suave), embora = P(tr + 0.2, 1.7, suave), apaga = P(campos.tempoApaga, 0.6, suave), chega = P(0.1, 0.8, suave)
  const novas = String(campos.temposTenta ?? '').trim().split(/\s+/).map(Number).filter(Number.isFinite), quente = novas.reduce((s, t) => s + P(t, 0.8), 0) / Math.max(1, novas.length)
  const bx = 215 - embora * 420, andando = embora > 0 && embora < 1
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 - 0.14 * apaga * (1 - quente) + 0.08 * quente}) saturate(${1 - 0.3 * apaga * (1 - quente)})`}>
      <Brilho x={mx} y={my} r={90 + quente * 150 + 10 * Math.sin(T * 6)} o={0.45 + 0.35 * quente} cor="255,226,130" />
      <Desenho><Boneco x={bx - (1 - chega) * 420} y={1062 - (andando ? Math.abs(Math.sin(T * 7)) * 9 : 0)} s={mix(1.9, -1.9, vira)} sy={1.9} cor="#231C38" linha="#F4E6FF" passo={andando || chega < 1 ? Math.sin(T * 8) * 22 : 0} giro={-embora * 6 + (1 - embora) * 3} /></Desenho>
      {vai > 0 ? <Brilho x={mix(mx, 330, vai)} y={mix(my, 780, vai) - Math.sin(vai * Math.PI) * 120 + Math.sin(T * 4) * 8 + apaga * 90} r={105 * (1 - apaga * 0.7)} o={1 - apaga} cor="255,226,130" /> : null}
      {novas.map((t, i) => Array.from({ length: 1 + i * 3 }, (_, j) => {
        const q = P(t + j * 0.05, 1.5, suave), g = 2.5 + rnd(i * 9 + j) * 1.5, L = 420 + rnd(i * 5 + j + 20) * 560
        return q > 0 ? <Brilho key={`${i}-${j}`} x={mx + Math.cos(g) * L * q + Math.sin(T * 3 + j) * 12} y={my + Math.sin(g) * L * q * 0.7 - Math.sin(q * Math.PI) * 90} r={70 + rnd(j + i) * 60} o={Math.min(1, q * 5)} cor="255,226,130" /> : null
      }))}
    </Tela>
  )
}
