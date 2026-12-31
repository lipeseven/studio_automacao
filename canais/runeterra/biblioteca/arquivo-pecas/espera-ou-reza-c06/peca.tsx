import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cai, cam, Cidade, Desenho, img, Midia, num, OURO, quica, ROXO, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Uns esperam, outros rezam',
  descricao: 'Sobre a tela cheia, um número cai, a cidade sobe no lugar dele e o povo se divide: de um lado braços erguidos na luz, do outro gente de joelhos na sombra, com a tela disputada entre os dois. Para finais em aberto.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), numero: txt('Número'), tempoNumero: num('Número entra em (s)', 2), tempoCidade: num('A cidade sobe em (s)', 3.9), lugar: txt('Nome do lugar'), tempoLugar: num('Nome do lugar entra em (s)', 4), lado1: txt('Lado que espera'), tempoLado1: num('Quem espera ergue os braços em (s)', 5.3), lado2: txt('Lado que teme'), tempoLado2: num('Quem teme se ajoelha em (s)', 7.1) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCidade ?? 3.9, t1 = campos.tempoLado1 ?? 5.3, t2 = campos.tempoLado2 ?? 7.1
  const n = P(campos.tempoNumero, 0.4, quica), nCai = P(tc - 0.35, 0.6, cai), cid = P(tc, 0.7, quica), lug = P(campos.tempoLugar, 0.4, quica) * (1 - P(t1 - 0.3, 0.7, suave)), l1 = P(t1, 0.5, quica), l2 = P(t2, 0.5, quica)
  // Fronteira entre luz e sombra: avança para quem fala e termina tremendo no meio.
  const divisa = 1920 - 960 * l2 + Math.sin(T * 2.2) * 34 * l2
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} />
      <AbsoluteFill style={{ opacity: l1 * 0.62, mixBlendMode: 'screen', background: `linear-gradient(90deg, rgba(255,196,80,0.9) 0px, rgba(255,196,80,0.35) ${divisa - 160}px, rgba(255,196,80,0) ${divisa}px)` }} />
      <AbsoluteFill style={{ opacity: l2 * 0.85, background: `linear-gradient(90deg, rgba(16,8,36,0) ${divisa - 120}px, rgba(16,8,36,0.8) ${divisa + 160}px)` }} />
      <Desenho>
        {cid > 0 ? <g transform="translate(0 40)"><Cidade sobe={cid} cor="#26284A" /></g> : null}
      </Desenho>
      <Brilho x={260} y={820} r={420} o={l1 * 0.5} />
      <Desenho>
        {[80, 215, 350, 485, 620].map((x, i) => { const s = P(t1 - 0.25 + i * 0.07, 0.45, quica); return s > 0 ? <Boneco key={x} x={x} y={1090 + (1 - s) * 420 - Math.abs(Math.sin(T * 5 + i)) * 20 * l1} s={1.25} cor="#5A3608" pose={l1 > 0.4 ? 'bracos' : 'pe'}><circle cy={-172} r={26} fill="none" stroke={OURO} strokeWidth={5} /></Boneco> : null })}
        {[1300, 1440, 1580, 1720, 1850].map((x, i) => { const s = P(t2 - 0.25 + i * 0.07, 0.45, quica); return s > 0 ? <g key={x} transform={`translate(${x} ${1085 + (1 - s) * 420}) scale(-1 1)`}><Boneco x={0} y={0} s={1.3} cor="#160B2C" pose="joelho" giro={Math.sin(T * 1.8 + i) * 4}><circle cx={14} cy={-128} r={25} fill="none" stroke={ROXO} strokeWidth={5} /></Boneco></g> : null })}
      </Desenho>
      <Texto x={960} y={830 + nCai * 700} tam={330} o={n} dy={(1 - n) * -260} giro={nCai * 24} claro>{campos.numero}</Texto>
      <Texto x={960} y={600} tam={170} o={lug} dy={(1 - P(campos.tempoLugar, 0.4, quica)) * 110} claro>{campos.lugar}</Texto>
      <Texto x={380} y={700} tam={92} o={l1} dy={(1 - l1) * 70} claro>{campos.lado1}</Texto>
      <Texto x={1540} y={760} tam={92} o={l2} dy={(1 - l2) * 70} claro>{campos.lado2}</Texto>
    </AbsoluteFill>
  )
}
