import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Cidade, Desenho, mix, num, Pena, suave, Tela, TOPOS, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Espera nas sombras',
  descricao: 'A noite toma a arte em tela cheia, a cidade apaga janela por janela até sobrar uma acesa; então uma luz dourada nasce no alto e uma pena clara desce até ela. Para finais que esperam alguém voltar.',
  motor: 'remotion',
  campos: { ...arte, tempoSombra: num('As sombras tomam a cena em (s)', 1.1), tempoApaga: num('As janelas se apagam em (s)', 2.24), tempoLuz: num('A luz nasce no alto em (s)', 3.16), tempoPena: num('A pena desce em (s)', 3.8), acesa: num('Prédio que fica aceso (0 a 10)', 7) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSombra ?? 1.1, ta = campos.tempoApaga ?? 2.24, fica = Math.max(0, Math.min(TOPOS.length - 1, Math.round(campos.acesa ?? 7))), sombra = P(ts, 1.3, suave), luz = P(campos.tempoLuz, 1.6, suave), desce = P(campos.tempoPena, 1.5, suave)
  const [jx, jh] = TOPOS[fica], jy = 1090 - jh * 0.4, x = mix(1000, jx, desce) + Math.sin(T * 2.6) * 70 * (1 - desce), y = mix(-120, jy - 190, desce)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 - sombra * 0.42 + luz * 0.12}) saturate(${1 - sombra * 0.25})`}>
      <div style={{ position: 'absolute', inset: 0, opacity: sombra * 0.8, background: 'radial-gradient(ellipse at 58% 40%, rgba(8,3,18,0) 26%, rgba(8,3,18,0.96) 92%)' }} />
      <Brilho x={1000} y={-60} r={420 + luz * 520} o={luz * 0.75} />
      <Desenho>
        <Cidade sobe={P(0.2, 0.9, suave)} alt={0.62} cor="#0D0A16" acesa={(i) => (i === fica ? 1 : 1 - P(ta + ((i * 4) % 11) * 0.09, 0.3))} />
      </Desenho>
      <Brilho x={jx} y={jy} r={170 + Math.sin(T * 4) * 12 + desce * 70} o={P(ta + 0.4, 0.6) * 0.75} />
      <Brilho x={x} y={y} r={190} o={P(campos.tempoPena, 0.4) * 0.8} />
      <Desenho><g transform={`translate(${x} ${y}) rotate(${Math.sin(T * 2.6) * 34 * (1 - desce * 0.7)}) scale(1.35)`} opacity={P(campos.tempoPena, 0.3)}><Pena cor="#FFF8E2" /></g></Desenho>
    </Tela>
  )
}
