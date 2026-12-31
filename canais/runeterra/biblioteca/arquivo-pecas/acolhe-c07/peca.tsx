import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, ASA, Boneco, Brilho, C, cai, Desenho, Espada, num, quica, Tela, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Acolhe sob a asa',
  descricao: 'Culpados chegam curvados pelo pé da tela, uma asa enorme se fecha sobre eles e, no arrependimento, largam as armas e se ajoelham. Para perdão e refúgio.',
  motor: 'remotion',
  campos: { ...arte, tempoAsa: num('A asa se fecha em (s)', 1.2), tempoArrepende: num('Largam as armas em (s)', 2.5) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoArrepende ?? 2.5, asa = P(campos.tempoAsa, 0.8, quica), larga = P(tr, 0.4, cai), luz = P(tr + 0.2, 0.7)
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(tr + 0.38, 7)}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(8,5,14,0.88) 0%, rgba(8,5,14,0) 42%)' }} />
      <Desenho>
        {[0, 1, 2].map((i) => {
          const q = P(i * 0.18, 1.3), anda = q < 1, x = -160 + q * (520 + i * 250), s = [1.6, 1.85, 1.5][i], ajoelha = larga > 0.5
          return (
            <g key={i}>
              <Boneco x={x} y={1052} s={s} cor={['#8C6A48', '#6A6F80', '#7C5560'][i]} pose={ajoelha ? 'joelho' : 'pe'} passo={anda ? Math.sin(T * 12 + i) * 24 || 1 : 0} giro={ajoelha ? 3 : 10 + Math.sin(T * 3 + i) * 2} />
              <g transform={`translate(${x + 78 + larga * 70} ${900 + larga * 150}) rotate(${24 + larga * 68}) scale(0.46)`}><Espada cor="#C9CEDA" guarda="#6B6F7C" /></g>
            </g>
          )
        })}
        <g transform={`translate(1560 1240) scale(${-7.4 * asa} ${3.3 * asa + Math.sin(T * 2) * 0.05})`} opacity={0.72}><path d={ASA} fill="#4A1F78" stroke="#111" strokeWidth={3} strokeLinejoin="round" /><path d="M 30 -98 Q 70 -190 160 -216 M 36 -92 Q 90 -140 140 -164" stroke="#A668E6" strokeWidth={3} fill="none" strokeLinecap="round" /></g>
      </Desenho>
      <Brilho x={640} y={920} r={620} o={luz * 0.5} cor={VIOLETA} />
    </Tela>
  )
}
