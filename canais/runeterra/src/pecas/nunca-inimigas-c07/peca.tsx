import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cam, Desenho, img, num, pag, Pagina, quica, Quadro, Risca, Riscado, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Nunca inimigas',
  descricao: 'Dois quadros de costas viradas se aproximam e se encostam cabeça com cabeça enquanto um laço à mão amarra os dois; a palavra que os separava cai entre eles e é riscada. Para vínculos que resistem.',
  motor: 'remotion',
  campos: { ...pag, ...arte, nome1: txt('Nome 1'), tempoNome1: num('Nome 1 em (s)', 1.82), imagem2: { tipo: 'imagem' as const, rotulo: 'Arte 2', padrao: '' }, ...cam('2', 'Arte 2'), nome2: txt('Nome 2'), tempoNome2: num('Nome 2 em (s)', 2.6), tempoJunta: num('Os quadros se encostam em (s)', 3.26), palavra: txt('Palavra negada'), tempoPalavra: num('A palavra cai em (s)', 4.22) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tj = campos.tempoJunta ?? 3.26, tw = campos.tempoPalavra ?? 4.22, e1 = P(0, 0.5, quica), e2 = P(0.18, 0.5, quica), n1 = P(campos.tempoNome1, 0.4, quica), n2 = P(campos.tempoNome2, 0.4, quica), junta = P(tj, 0.65, quica), laco = P(tj + 0.35, 0.7, suave), cai = P(tw - 0.05, 0.35, quica), sai = P(tw + 0.65, 0.6, suave)
  const pulo1 = Math.sin(P(campos.tempoNome1, 0.4) * Math.PI) * -26, pulo2 = Math.sin(P(campos.tempoNome2, 0.4) * Math.PI) * -26, respira = Math.sin(T * 2.2) * 0.6
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={230} y={170} w={600} h={620} origem="50% 100%" transform={`translate(${(1 - e1) * -900 + junta * 118 + abalo(tj + 0.3, 6)}px, ${pulo1}px) rotate(${-4 * (1 - junta) + junta * 3.5 + respira}deg)`} />
      <Quadro src={campos.imagem2} a={b} x={1090} y={170} w={600} h={620} origem="50% 100%" transform={`translate(${(1 - e2) * 900 - junta * 118 - abalo(tj + 0.3, 6)}px, ${pulo2}px) rotate(${4 * (1 - junta) - junta * 3.5 - respira}deg)`} />
      <Desenho>
        {['#111', '#FFC23D'].map((cor, i) => <Risca key={cor} d="M 300 600 Q 560 660 860 596 Q 1010 560 1080 590 Q 1380 660 1640 588" q={laco} cor={cor} w={i ? 13 : 27} />)}
        {['#111', '#FFC23D'].map((cor, i) => <Risca key={cor} d="M 960 590 Q 840 470 800 560 Q 800 640 960 592 Q 1080 470 1124 556 Q 1130 640 962 594 Q 930 680 880 716 M 962 594 Q 1000 670 1046 706" q={P(tj + 0.8, 0.5, suave)} cor={cor} w={i ? 13 : 27} />)}
      </Desenho>
      <Texto x={530 + junta * 100} y={866} tam={88} o={n1} dy={(1 - n1) * 50}>{campos.nome1}</Texto>
      <Texto x={1390 - junta * 100} y={866} tam={88} o={n2} dy={(1 - n2) * 50}>{campos.nome2}</Texto>
      <Texto x={960} y={980} tam={120} o={cai * (1 - sai * 0.65)} dy={(1 - cai) * -160 + sai * 14} giro={sai * 4}><Riscado q={P(tw + 0.28, 0.35)} semente={12}>{campos.palavra}</Riscado></Texto>
    </Pagina>
  )
}
