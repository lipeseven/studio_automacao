import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, cai, Desenho, Espada, mix, num, quica, suave, Tela, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'A segunda metade',
  descricao: 'Uma espada cai do céu e se parte; a metade dourada é levada na hora e a outra treme, hesita e só então vai até a mão da personagem. Para quem aceita um poder com cautela.',
  motor: 'remotion',
  campos: { ...arte, tempoCai: num('A espada cai em (s)', 1.4), tempoPrimeira: num('A metade dourada vai embora em (s)', 2.1), tempoPega: num('A outra metade começa a ir em (s)', 3), tempoCautela: num('Ela chega à mão em (s)', 5.2), maoX: num('Mão, X (0 a 1)', 0.6), maoY: num('Mão, Y (0 a 1)', 0.66) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCai ?? 1.4, tp = campos.tempoPega ?? 3, tk = campos.tempoCautela ?? 5.2
  const q = P(tc, 0.45, cai), abre = P(tc + 0.45, 0.3, quica), leva = P(campos.tempoPrimeira, 0.6, cai)
  // Vai até a metade do caminho, recua um pouco e só no fim chega.
  const ida = P(tp, 0.8, suave) * 0.55 - P(tp + 0.95, 0.4, suave) * 0.2 + P(tk - 0.45, 0.6, suave) * 0.65, pega = P(tk + 0.1, 0.4, quica)
  const mx = (campos.maoX ?? 0.6) * 1920, my = (campos.maoY ?? 0.66) * 1080, treme = Math.sin(T * 34) * 5 * (ida > 0 && ida < 0.98 ? 1 : 0)
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(tc + 0.45, 16)} filtro={`brightness(${0.8 + 0.3 * pega})`}>
      <Brilho x={480} y={700} r={520} o={q * (1 - leva * 0.6) * 0.8 * (1 - pega)} />
      <Brilho x={mx} y={my} r={300 + pega * 260 + Math.sin(T * 9) * 12} o={ida * 0.45 + pega * 0.5} cor={VIOLETA} />
      <Desenho>
        {q > 0 ? (
          <>
            <g transform={`translate(${480 - abre * 74 - leva * 160} ${mix(-560, 420, q) - leva * 1300}) rotate(${180 + abre * 9 + leva * 20})`}><Espada parte="dir" /></g>
            <g transform={`translate(${mix(480 + abre * 74, mx, ida) + treme} ${mix(mix(-560, 420, q), my, ida)}) rotate(${180 - abre * 9 + ida * 199}) scale(${1 - ida * 0.12})`}><Espada parte="esq" cor={ida > 0.6 ? '#D9B8FF' : '#FFE7A8'} /></g>
          </>
        ) : null}
      </Desenho>
    </Tela>
  )
}
