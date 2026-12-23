import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Desenho, num, pag, Pagina, quica, Quadro, suave, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Passeio fora dos muros',
  descricao: 'Uma figura estuda em cima da muralha enquanto o quadro da personagem sai pelo portão aos passos e é recebido por encapuzados que conversam com ele. Para quem anda com os rejeitados.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoAnda: num('O quadro sai pelo portão em (s)', 2.3), tempoConversa: num('Os balões aparecem em (s)', 3.5), tempoExilados: num('Os encapuzados aparecem em (s)', 4.2), tempoOutros: num('Os outros aparecem em (s)', 5.6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAnda ?? 2.3, te = campos.tempoExilados ?? 4.2
  const entra = P(0, 0.5, quica), anda = P(ta, 1.7, suave), livro = P(0.9, 0.4, quica)
  const pulo = Math.abs(Math.sin(anda * Math.PI * 4)) * 34, x = 100 + anda * 830
  const gente: [number, number, number, string][] = [[800, te, 1.35, '#3B3350'], [1560, te + 0.2, 1.5, '#2C2A3A'], [1730, campos.tempoOutros ?? 5.6, 1.15, '#4B4038'], [690, (campos.tempoOutros ?? 5.6) + 0.2, 1.05, '#2F3B3A']]
  const fala = P(campos.tempoConversa, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[0, 1004]} ate={[1920, 1000]} q={1} s={6} />
        <g transform={`translate(${(1 - entra) * -700} 0)`}>
          <Boneco x={330} y={452} s={0.95} cor="#C98A1E" giro={4 + Math.sin(T * 2) * 2}><g transform={`translate(38 -92) scale(${livro})`}><path d="M 0 0 L 58 -16 L 58 -72 L 0 -56 L -58 -72 L -58 -16 Z" fill="#fff" stroke="#111" strokeWidth={6} strokeLinejoin="round" /><path d="M 0 0 L 0 -56" stroke="#111" strokeWidth={5} /></g></Boneco>
          <path d="M -20 1002 L -20 470 L 60 470 L 60 440 L 130 440 L 130 470 L 220 470 L 220 440 L 290 440 L 290 470 L 380 470 L 380 440 L 450 440 L 450 470 L 560 470 L 566 1002 Z" fill="#CFC9BD" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          {[[60, 560], [250, 530], [420, 600], [480, 880], [30, 760]].map(([u, v]) => <path key={u} d={`M ${u} ${v} q 34 -5 62 2 M ${u + 30} ${v + 34} q 24 4 44 -2`} stroke="#8E877A" strokeWidth={6} fill="none" strokeLinecap="round" />)}
        </g>
        {gente.map(([gx, t, s, cor], i) => { const g = P(t, 0.45, quica); return g > 0 ? <Boneco key={gx} x={gx + (1 - g) * (i % 2 ? 300 : -120)} y={1000} s={s * g} cor={cor} capuz giro={Math.sin(T * 3 + i * 2) * 4 + (gx < 1100 ? 5 : -5)} /> : null })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x} y={500 - pulo} w={520} h={496} transform={`rotate(${Math.sin(anda * Math.PI * 8) * 3}deg) scale(${entra})`} />
      <Desenho>
        {[[1540, 430, te, 1], [820, 440, te + 0.5, -1], [1400, 330, campos.tempoConversa ?? 3.5, 1]].map(([bx, by, t, k], i) => {
          const b = i === 2 ? fala : P(t + 0.35, 0.4, quica)
          return b > 0 ? <g key={i} transform={`translate(${bx} ${by + Math.sin(T * 2.4 + i) * 6}) scale(${b * k} ${b})`}><path d="M -96 0 Q -100 -66 0 -68 Q 102 -66 98 0 Q 96 58 10 60 L -34 104 L -30 58 Q -96 54 -96 0 Z" fill="#fff" stroke="#111" strokeWidth={8} strokeLinejoin="round" />{[-44, 0, 44].map((d, j) => <circle key={d} cx={d} cy={-4 - Math.max(0, Math.sin(T * 6 - j * 0.9 - i)) * 16} r={11} fill="#111" />)}</g> : null
        })}
      </Desenho>
    </Pagina>
  )
}
