import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { aro, Brilho, C, cam, Desenho, naTela, num, quica, Risca, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Luz acesa no pico',
  descricao: 'Paisagem em tela cheia: a câmera voa entre nuvens até um pico pequeno, onde uma luzinha acende e é circulada à mão. Para dizer onde alguém mora.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 2.03), casaX: num('Pico X', 0.248), casaY: num('Pico Y', 0.835), raio: num('Tamanho do círculo', 62), tempoAcende: num('A luz acende em (s)', 1.18), tempoCircula: num('O círculo se desenha em (s)', 1.7), nome: txt('Nome do lugar', 'picos do oeste'), tempoNome: num('Nome entra em (s)', 1.7) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 2.03), [x, y] = em(campos.casaX ?? 0.248, campos.casaY ?? 0.835), [fx, fy] = em(0.341, 0.12)
  const acende = P(campos.tempoAcende, 0.5, quica), nome = P(campos.tempoNome, 0.45, quica), r = (campos.raio ?? 62) * a.z
  return (
    <Tela src={campos.imagem} a={a}>
      <Brilho x={fx} y={fy} r={210 * a.z} o={0.35 + 0.15 * Math.sin(T * 2.6)} cor="255,214,120" />
      <Brilho x={x} y={y - 18 * a.z} r={(46 + 8 * Math.sin(T * 8)) * a.z * acende} o={acende} cor="255,160,60" />
      <Desenho>
        <defs><radialGradient id="nuvemPico"><stop offset="0" stopColor="#F4EBC8" stopOpacity="0.5" /><stop offset="1" stopColor="#F4EBC8" stopOpacity="0" /></radialGradient></defs>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={((rnd(i) * 2900 + T * (70 + rnd(i + 4) * 130) * a.z) % 2900) - 480} cy={1010 + rnd(i + 8) * 110} rx={(330 + rnd(i + 2) * 260) * a.z} ry={(60 + rnd(i + 6) * 50) * a.z} fill="url(#nuvemPico)" />)}
        <Risca d={aro(x, y - 14 * a.z, r, 3)} q={P(campos.tempoCircula, 0.6, suave)} cor="#fff" w={11} />
      </Desenho>
      <Texto x={Math.max(470, x)} y={y - r - 100} tam={112} claro o={nome} dy={(1 - nome) * 110}>{campos.nome}</Texto>
    </Tela>
  )
}
