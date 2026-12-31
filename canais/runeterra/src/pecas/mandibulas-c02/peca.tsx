import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Mandibulas, Seta, Tela, Texto, Volta, cam, naTela, num, quica, solta, suave, txt, useArte, useCena, type C } from './base'

export const meta: MetaDaPeca = {
  nome: 'Mandíbulas que abrem e apontam',
  descricao: 'Tela cheia: duas mandíbulas se abrem e revelam a arte; um título entra, a câmera recua, tudo escurece menos um ponto, e duas setas à mão dão nome ao ponto e ao resto.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.6946),
    tempoAbre: num('As mandíbulas abrem em (s)', 0.05),
    palavra: txt('Título sobre a arte'), tempoPalavra: num('Título entra em (s)', 3.7), tempoPalavraSai: num('Título sai em (s)', 4.6),
    tempoEscurece: num('O resto escurece em (s)', 5.1),
    pontoX: num('Ponto: X na arte (0 a 1)', 0.645), pontoY: num('Ponto: Y na arte (0 a 1)', 0.72), raio: num('Raio do círculo (px)', 135),
    rotuloPonto: txt('Nome do ponto'), tempoPonto: num('Nome do ponto em (s)', 7.8),
    rotuloResto: txt('Nome do resto'), tempoResto: num('Nome do resto em (s)', 6.8), restoX: num('Resto: X na arte (0 a 1)', 0.68), restoY: num('Resto: Y na arte (0 a 1)', 0.28),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const em = naTela(a, campos.proporcaoArte || 1.6946)
  const [px, py] = em(campos.pontoX ?? 0.645, campos.pontoY ?? 0.72), [rx, ry] = em(campos.restoX ?? 0.68, campos.restoY ?? 0.28)
  const abre = P(campos.tempoAbre ?? 0.05, 0.6, suave)
  const n = P(campos.tempoPalavra, 0.4, quica), sai = P(campos.tempoPalavraSai, 0.7, suave)
  const escuro = P(campos.tempoEscurece, 1.1, suave)
  const r1 = P(campos.tempoPonto, 0.35, quica), r2 = P(campos.tempoResto, 0.35, quica)
  const raio = (campos.raio ?? 135) * a.z * (1 + Math.sin(T * 4) * 0.02)
  return (
    <AbsoluteFill>
      <Tela src={campos.imagem} a={a}>
        <AbsoluteFill style={{ opacity: escuro, background: `radial-gradient(circle at ${px}px ${py}px, rgba(10,5,18,0) ${raio * 1.05}px, rgba(10,5,18,0.6) ${raio * 2.3}px)` }} />
        <Desenho>
          <Volta x={px} y={py} r={raio} q={P(campos.tempoPonto, 0.5, solta)} s={4} />
          <Seta de={[px - 330, py + 125]} ate={[px - raio * 1.35, py + 40]} q={P(campos.tempoPonto, 0.45, solta)} s={2} />
          <Seta de={[rx - 340, ry - 60]} ate={[rx - 20, ry]} q={P(campos.tempoResto, 0.5, solta)} s={7} />
        </Desenho>
        <Texto x={960} y={190} tam={168} claro o={n * (1 - sai)} dy={(1 - n) * -120}>{campos.palavra}</Texto>
        <Texto x={px - 520} y={py + 145} tam={118} claro o={r1} dy={(1 - r1) * 70}>{campos.rotuloPonto}</Texto>
        <Texto x={rx - 640} y={ry - 85} tam={118} claro o={r2} dy={(1 - r2) * -70}>{campos.rotuloResto}</Texto>
      </Tela>
      <Mandibulas q={1 - abre} />
    </AbsoluteFill>
  )
}
