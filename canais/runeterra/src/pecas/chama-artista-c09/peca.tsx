import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Desenho, Estrela, mix, naTela, num, pousa, Risca, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Chamado para ver de perto',
  descricao: 'Tela cheia: figuras celestiais descem em volta de um mundo que gira, se inclinam para ele e chamam o dono da arte, que se aproxima. Para curiosidade e convite de seres cósmicos.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura ÷ altura da arte', 1.778), rostoX: num('Rosto X (0 a 1 da arte)', 0.79), rostoY: num('Rosto Y (0 a 1 da arte)', 0.27), tempoDescem: num('Figuras descem em (s)', 0.5), tempoInclina: num('Inclinam-se em (s)', 1.22), tempoMundo: num('O mundo aparece em (s)', 1.98), tempoChama: num('Chamam em (s)', 3.42), tempoPerto: num('Ver de perto em (s)', 4.54) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.45)
  const [rx, ry] = naTela(a, campos.proporcao ?? 1.778)(campos.rostoX ?? 0.79, campos.rostoY ?? 0.27)
  const tc = campos.tempoChama ?? 3.42
  const inclina = P(campos.tempoInclina ?? 1.22, 0.6, suave), mundo = P((campos.tempoMundo ?? 1.98) - 0.5, 0.8, pousa), chama = P(tc, 0.5, suave), perto = P(campos.tempoPerto ?? 4.54, 0.7, suave)
  const px = 960 - chama * 330, py = 800 + Math.sin(T * 1.7) * 10
  return (
    <Tela src={campos.imagem} a={a}>
      <Brilho x={px} y={py} r={330} o={mundo * 0.6} cor="110,170,255" />
      <Desenho>
        {[-290, 0, 290].map((dx, i) => {
          const q = P((campos.tempoDescem ?? 0.5) - 0.3 + i * 0.16, 0.9, pousa)
          return (
            <Boneco key={i} x={px + dx} y={mix(-120, i === 1 ? 600 : 740, q) + Math.sin(T * 1.9 + i * 2) * 14 - perto * 30} s={1.35} capuz cor="#2B3080" linha="#BFD9FF" pose={i === 1 ? 'pe' : 'bracos'} giro={-Math.sign(dx) * 14 * inclina * (1 - chama) + chama * (9 + Math.sin(T * 11 + i) * 5)} o={Math.min(1, q * 3)}>
              {[[0, -40], [-12, -92], [14, -76], [2, -120]].map(([x, y], j) => <circle key={j} cx={x} cy={y} r={4 + Math.sin(T * 5 + j + i) * 1.6} fill="#fff" />)}
            </Boneco>
          )
        })}
        <g transform={`translate(${px} ${py}) scale(${mundo * (1 + perto * 0.35)})`}>
          <clipPath id="mundo-c09"><circle r={132} /></clipPath>
          <circle r={132} fill="#2E7FD0" />
          <g clipPath="url(#mundo-c09)" fill="#58B368">
            {[0, 1, 2].map((k) => <g key={k} transform={`translate(${((T * 95 + k * 230) % 690) - 345} 0)`}><path d="M -70 -60 Q -20 -110 40 -70 Q 70 -30 20 -6 Q -10 30 -50 0 Z" /><path d="M -20 40 Q 40 20 60 62 Q 30 110 -16 90 Z" /><path d="M 40 -20 Q 92 -34 96 10 Q 70 34 48 14 Z" fill="#E8D08A" /></g>)}
            <path d="M 40 -140 Q 150 0 30 140 L 160 140 L 160 -140 Z" fill="#0B1440" opacity={0.4} />
          </g>
          <circle r={132} fill="none" stroke="#111" strokeWidth={9} />
        </g>
        {[0, 1, 2].map((i) => { const k = P(tc + i * 0.22, 0.75, suave); return <Risca key={i} d={`M ${px + 210} ${600 - i * 60} Q ${(px + rx) / 2 + 60} ${360 - i * 110} ${rx - 130} ${ry + 30 - i * 20}`} q={k} cor="#EAF2FF" w={13 - i * 2} o={0.95 * (1 - P(tc + 1 + i * 0.12, 0.6))} /> })}
        {[0, 1, 2, 3, 4].map((i) => { const k = P(tc + 0.5 + i * 0.09, 0.8); return k > 0 && k < 1 ? <g key={i} opacity={1 - k} transform={`translate(${rx + Math.cos(i * 1.3) * k * 210} ${ry + Math.sin(i * 1.3) * k * 190}) scale(${0.7 - k * 0.3})`}><Estrela cor="#EAF2FF" /></g> : null })}
      </Desenho>
      <Brilho x={rx} y={ry} r={190 + perto * 120} o={P(tc + 0.4, 0.4) * (0.55 + Math.sin(T * 7) * 0.12)} cor="90,190,255" />
    </Tela>
  )
}
