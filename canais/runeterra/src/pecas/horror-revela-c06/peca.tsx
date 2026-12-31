import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Quadro, Tela, Texto, cam, mix, naTela, num, quica, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Horror no escuro que se revela',
  descricao: 'Arte em tela cheia quase toda no escuro, só com um ponto de luz pulsando como coração; o retrato redondo de quem se assusta recua a cada palavra até fugir da tela, e então a câmera abre e mostra quem estava ali.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Quem é revelado'), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778), luzX: num('Ponto de luz: X na arte (0 a 1)', 0.485), luzY: num('Ponto de luz: Y na arte (0 a 1)', 0.42), ...cam('2', 'Quem se assusta'),
    palavra1: txt('Palavra 1'), tempoPalavra1: num('Palavra 1 em (s)', 2.4), palavra2: txt('Palavra 2'), tempoPalavra2: num('Palavra 2 em (s)', 3.64), tempoFoge: num('O retrato foge em (s)', 4.66), nome: txt('Nome revelado'), tempoRevela: num('A cena clareia em (s)', 5.98),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2', 0.46), [x, y] = naTela(a, campos.proporcaoArte || 1.7778)(campos.luzX ?? 0.485, campos.luzY ?? 0.42)
  const t1 = campos.tempoPalavra1 ?? 2.4, t2 = campos.tempoPalavra2 ?? 3.64, tf = campos.tempoFoge ?? 4.66, tr = campos.tempoRevela ?? 5.98
  const entra = P(0, 0.5, quica), recua = P(t1, 0.4, quica), pula = P(t2, 0.35, quica), foge = P(tf, 0.9, suave), revela = P(tr - 0.15, 0.7, suave), meio = P(tf, 1.2, suave)
  const bate = Math.pow(Math.max(0, Math.sin(T * 4.6)), 6), p1 = P(t1, 0.35, quica), troca = P(t2, 0.35, suave), p2 = P(t2, 0.3, quica), sai = P(tf, 0.8, suave), nome = P(tr, 0.4, quica)
  const treme = T > t2 ? Math.sin(T * 58) * 7 : T > t1 ? Math.sin(T * 40) * 3 : 0
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tr, 10, 4)}>
      <AbsoluteFill style={{ opacity: 1 - revela, background: `radial-gradient(circle at ${x}px ${y}px, rgba(8,2,16,${0.25 - meio * 0.1}) 0px, rgba(8,2,16,${0.96 - meio * 0.2}) ${mix(330, 700, meio) + bate * 60}px, rgba(8,2,16,${0.98 - meio * 0.12}) 1500px)` }} />
      <Brilho x={x} y={y} r={200 + bate * 90} o={(0.35 + bate * 0.35) * (1 - revela)} cor="230,60,200" />
      <Quadro src={campos.imagem2} a={a2} x={110} y={610} w={380} h={380} redondo transform={`translate(${(1 - entra) * -560 - recua * 26 - pula * 34 - foge * 760 + treme}px, ${pula * 40 + foge * 60}px) rotate(${-recua * 6 - pula * 9 - foge * 30}deg) scale(${1 - recua * 0.07 - pula * 0.17})`} />
      <Texto x={1180} y={890} tam={140} claro o={p1 * (1 - troca)} dy={(1 - p1) * 80 - troca * 60}>{campos.palavra1}</Texto>
      <Texto x={1180} y={890} tam={mix(230, 190, p2)} claro o={p2 * (1 - sai)} dx={abalo(t2, 16, 4)} dy={sai * 90}>{campos.palavra2}</Texto>
      <Texto x={960} y={930} tam={150} claro o={nome} dy={(1 - nome) * 90}>{campos.nome}</Texto>
    </Tela>
  )
}
