import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Desenho, Tela, cam, limita, mix, naTela, num, rnd, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'
import { Cidade } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'A criatura é a própria cidade',
  descricao: 'Arte em tela cheia quase apagada, com uma só luz acesa no olhar; quando a criatura se lembra, a luz cresce, a câmera recua, uma cidade se ergue ao pé dela e as janelas acendem uma a uma com a mesma luz. Para fechos em que alguém é o lugar que perdeu.',
  motor: 'remotion',
  campos: { ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 0.875), olhoX: num('Luz do olhar na arte: X (0 a 1)', 0.55), olhoY: num('Luz do olhar na arte: Y (0 a 1)', 0.33), tempoAcorda: num('A arte clareia em (s)', 1.76), tempoLembra: num('A luz do olhar cresce em (s)', 2.84), tempoCidade: num('A cidade se ergue em (s)', 3.18), tempoJanelas: num('As janelas acendem em (s)', 3.86) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJanelas ?? 3.86, clareia = P(campos.tempoAcorda, 1.1, suave), lembra = P(campos.tempoLembra, 0.4), ergue = P(campos.tempoCidade, 0.95, suave)
  const [ox, oy] = naTela(a, campos.proporcaoArte || 0.875)(campos.olhoX ?? 0.55, campos.olhoY ?? 0.33), pulso = 0.85 + 0.15 * Math.sin(T * 3.1)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${mix(0.2, 1, clareia)}) saturate(${mix(0.5, 1, clareia)})`}>
      <Brilho x={ox} y={oy} r={mix(70, 230, lembra)} o={pulso * mix(0.8, 0.55, lembra) * P(0.15, 0.6)} cor="214,92,255" />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(12,4,24,0) 45%, rgba(12,4,24,0.85) 100%)', opacity: ergue }} />
      <Desenho>
        <Cidade sobe={ergue} alt={0.72} cor="#1B0B2E" luz="#EBA6FF" acesa={(i) => P(tj + rnd(i + 2) * 0.55, 0.12) * (0.85 + 0.15 * Math.sin(T * 5 + i))} />
        {Array.from({ length: 16 }, (_, i) => { const v = limita((T - tj - rnd(i) * 0.4) / 1.6); return v > 0 && v < 1 ? <circle key={i} cx={mix(120 + i * 112, ox, v * v)} cy={mix(840 - rnd(i + 5) * 160, oy, v)} r={9 * (1 - v * 0.5)} fill="#F6C6FF" opacity={Math.sin(v * Math.PI)} /> : null })}
      </Desenho>
    </Tela>
  )
}
