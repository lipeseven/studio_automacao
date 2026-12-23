import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Lobo, naTela, num, rnd, suave, Tela, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'O que ficou para trás',
  descricao: 'Tela cheia: a alcateia passa correndo em primeiro plano e vai embora; a câmera acha o que ficou lá no fundo e a tela escurece em volta dele. Para abandono e fraqueza.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.402), alvoX: num('Quem ficou X', 0.23), alvoY: num('Quem ficou Y', 0.655), tempoFica: num('A tela fecha nele em (s)', 0.82), tempoFerido: num('A dor pulsa em (s)', 1.82) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [x, y] = naTela(a, campos.proporcao ?? 1.402)(campos.alvoX ?? 0.23, campos.alvoY ?? 0.655)
  const fecha = P(campos.tempoFica, 1, suave), t = T - (campos.tempoFerido ?? 1.82), pulso = t > 0 ? Math.max(0, Math.sin(t * 8)) * Math.exp(-t * 0.8) : 0
  return (
    <Tela src={campos.imagem} a={a} filtro={`saturate(${1 - fecha * 0.45})`}>
      <AbsoluteFill style={{ opacity: fecha * 0.92, background: `radial-gradient(circle at ${x}px ${y}px, rgba(8,8,24,0) ${250 - pulso * 50}px, rgba(8,8,24,0.72) ${760 - pulso * 160}px, rgba(8,8,24,0.92) 1500px)` }} />
      <Desenho>
        {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={((rnd(i) * 2100 + T * 60 + Math.sin(T + i) * 40) % 2100) - 90} cy={(rnd(i + 30) * 1160 + T * (130 + rnd(i + 5) * 220)) % 1160 - 40} r={4 + rnd(i + 9) * 9} fill="#fff" opacity={0.85} />)}
        {[0, 1, 2, 3].map((i) => <Lobo key={i} x={-40 + i * 560 + 520 * T + 900 * T * T} y={1120 + (i % 2) * 30 - Math.abs(Math.sin(T * 9 + i * 1.3)) * 70} s={2.5 + (i % 2) * 0.4} passo={Math.sin(T * 18 + i) * 32} cor="#0D0F18" olho="#FFD75A" giro={Math.sin(T * 9 + i * 1.3) * 4} />)}
      </Desenho>
    </Tela>
  )
}
