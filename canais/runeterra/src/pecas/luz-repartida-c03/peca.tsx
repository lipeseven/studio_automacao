import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, naTela, num, Pt, quica, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Centelha, noArco } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Luz que se reparte',
  descricao: 'Arte de grupo em tela cheia, no escuro: uma estrela acende no alto, se parte em pedaços de luz e cada pedaço voa até uma pessoa da arte, que se ilumina; no fim todas brilham juntas. Para poder entregue a escolhidos.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcao: num('Largura ÷ altura da arte', 1.778),
    nome: txt('Nome da fonte da luz'), estrelaX: num('Estrela, X na tela (0 a 1)', 0.36), estrelaY: num('Estrela, Y na tela (0 a 1)', 0.14),
    pontos: txt('Pessoas que recebem a luz (x,y na arte de 0 a 1, separadas por ;)'),
    tempoNasce: num('A estrela acende em (s)', 0.3), tempoReparte: num('A luz se reparte em (s)', 1.2), tempoTodas: num('Todas brilham em (s)', 4), tempoSome: num('O nome some devagar em (s)', 3),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const onde = naTela(a, campos.proporcao ?? 1.778)
  const alvos = String(campos.pontos ?? '').split(';').map((s) => s.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)).map(([u, v]) => onde(u, v))
  const E: Pt = [(campos.estrelaX ?? 0.36) * 1920, (campos.estrelaY ?? 0.14) * 1080]
  const tr = campos.tempoReparte ?? 1.2, tt = campos.tempoTodas ?? 4
  const nasce = P(campos.tempoNasce ?? 0.3, 0.55, quica), acesas = alvos.map((_, i) => P(tr + 0.95 + i * 0.16, 0.4)), media = acesas.reduce((s, x) => s + x, 0) / Math.max(1, acesas.length), todas = P(tt, 0.5), onda = P(tt, 1.1)
  const nome = P((campos.tempoNasce ?? 0.3) + 0.15, 0.35, quica) * (1 - P(campos.tempoSome ?? 3, 0.8, suave))
  const gasta = 1 - P(tr, 1.6, suave) * 0.45
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${(0.32 + nasce * 0.13 + media * 0.45 + todas * 0.15).toFixed(3)}) saturate(${(0.5 + media * 0.55).toFixed(3)})`}>
      {alvos.map(([x, y], i) => <Brilho key={i} x={x} y={y} r={190 + todas * 70 + Math.sin(T * 4 + i) * 12} o={acesas[i] * (0.62 - todas * 0.22)} cor="255,190,240" />)}
      <Brilho x={E[0]} y={E[1]} r={330 * nasce * gasta + Math.sin(T * 5) * 16} o={nasce * 0.9} />
      <Desenho>
        {onda > 0 && onda < 1 ? <circle cx={960} cy={480} r={onda * 1250} fill="none" stroke="#FFE9A8" strokeWidth={26 * (1 - onda)} opacity={1 - onda} /> : null}
        {alvos.map((alvo, i) => [0, 1, 2, 3].map((k) => {
          const q = P(tr + i * 0.16 + k * 0.05, 0.95, suave)
          if (q <= 0 || q >= 1) return null
          const [x, y] = noArco(E, alvo, q, 120 + (i % 3) * 60)
          return <g key={`${i}${k}`} transform={`translate(${x} ${y}) rotate(${T * 200}) scale(${0.62 - k * 0.13})`} opacity={1 - k * 0.22}><Centelha cor={k ? '#FFE28A' : '#fff'} borda="#FFC23D" w={4} /></g>
        }))}
        {nasce > 0 ? <g transform={`translate(${E[0]} ${E[1]}) rotate(${Math.sin(T * 1.5) * 8}) scale(${nasce * gasta * (1.7 + Math.sin(T * 6) * 0.06)})`}><Centelha borda="#FFC23D" /></g> : null}
      </Desenho>
      <Texto x={E[0]} y={E[1] + 165} tam={84} claro o={nome} dy={(1 - nome) * 30}>{campos.nome}</Texto>
    </Tela>
  )
}
