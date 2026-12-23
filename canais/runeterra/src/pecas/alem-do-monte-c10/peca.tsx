import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, mix, Monte, naTela, num, pousa, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Além do monte',
  descricao: 'Arte em tela cheia com riscos de luz caindo do céu; uma palavra desce, a montanha sobe em primeiro plano e uma luz vai do personagem até o cume. Para dizer que alguém veio de cima.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.4), palavra: txt('Palavra', 'celestial'), tempoPalavra: num('Palavra desce em (s)', 1), tempoMonte: num('A montanha sobe em (s)', 1.96), tempoLuz: num('A luz desce em (s)', 2.48), lugar: txt('Nome da montanha', 'Monte Targon'), tempoLugar: num('Nome da montanha em (s)', 2.92), luzX: num('Origem da luz X', 0.59), luzY: num('Origem da luz Y', 0.04) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [lx, ly] = naTela(a, campos.proporcao ?? 1.4)(campos.luzX ?? 0.59, campos.luzY ?? 0.04)
  const pal = P(campos.tempoPalavra, 0.7, pousa), monte = P(campos.tempoMonte, 0.7, quica), luz = P(campos.tempoLuz, 0.65, suave), nome = P(campos.tempoLugar, 0.4, quica), chega = P((campos.tempoLuz ?? 2.48) + 0.6, 0.4)
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        <defs><linearGradient id="riscoCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#E9D5FF" /></linearGradient></defs>
        {Array.from({ length: 16 }, (_, i) => {
          const v = 420 + rnd(i) * 620, h = 160 + rnd(i + 40) * 260
          return <rect key={i} x={rnd(i + 9) * 1920} y={((rnd(i + 20) * 1700 + T * v) % 1700) - 450} width={3 + rnd(i + 3) * 5} height={h} fill="url(#riscoCeu)" opacity={0.3 + rnd(i + 5) * 0.4} />
        })}
      </Desenho>
      <Texto x={430} y={250} tam={138} claro o={pal} dy={(1 - pal) * -260 + Math.sin(T * 1.8) * 7}>{campos.palavra}</Texto>
      <Desenho><g transform={`translate(1500 ${1130 + (1 - monte) * 700}) scale(1.02)`}><Monte cor="#171A38" neve="#CFC8F2" /></g></Desenho>
      <Brilho x={mix(lx, 1500, luz)} y={mix(ly, 520, luz * luz)} r={90 + 40 * Math.sin(luz * Math.PI)} o={luz > 0 ? 1 - chega * 0.35 : 0} cor="200,160,255" />
      <Brilho x={1500} y={520} r={120 + chega * 260} o={chega * (0.5 + 0.12 * Math.sin(T * 6))} cor="200,160,255" />
      <Texto x={1500} y={990} tam={92} claro o={nome} dy={(1 - nome) * 130}>{campos.lugar}</Texto>
    </Tela>
  )
}
