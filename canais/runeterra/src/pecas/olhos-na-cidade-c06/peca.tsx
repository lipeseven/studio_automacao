import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, Midia, num, quica, rnd, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Olhos na sombra',
  descricao: 'A arte escurece, olhos se abrem escondidos nas sombras e, quando a personagem volta, uma cúpula mágica cresce dela e os fecha um a um. Para ameaças infiltradas e proteção.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), alvoX: num('Quem protege, X (0 a 1)', 0.6), alvoY: num('Quem protege, Y (0 a 1)', 0.45), tempoPercebe: num('A arte escurece em (s)', 0.4), tempoOlhos: num('Os olhos se abrem em (s)', 1.3), tempoProtege: num('A cúpula cresce em (s)', 3.4) },
}

const OLHOS = [[210, 230], [1730, 190], [130, 640], [1800, 610], [420, 930], [1560, 940], [560, 130], [1350, 110], [980, 985]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const x0 = (campos.alvoX ?? 0.6) * 1920, y0 = (campos.alvoY ?? 0.45) * 1080, to = campos.tempoOlhos ?? 1.3, tp = campos.tempoProtege ?? 3.4
  const escuro = P(campos.tempoPercebe, 0.8), dom = P(tp, 1.3), raio = 90 + dom * 1050, pulsa = Math.sin(T * 6) * 8
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(tp, 14)}px, 0) scale(1.03)` }}>
        <Midia src={campos.imagem} a={a} />
        <AbsoluteFill style={{ opacity: escuro * (1 - dom * 0.8), background: `radial-gradient(circle at ${x0}px ${y0}px, rgba(5,4,14,0.1) 0%, rgba(5,4,14,0.9) 62%)` }} />
        <Desenho>
          {OLHOS.map(([x, y], i) => {
            const abre = P(to + i * 0.13, 0.3, quica), alcance = Math.hypot(x - x0, y - y0), fecha = Math.max(0, Math.min(1, (raio - alcance + 60) / 130)) * (dom > 0 ? 1 : 0)
            const pisca = Math.sin(T * 1.9 + i * 2.3) > 0.985 ? 0.15 : 1, h = Math.max(0, abre * (1 - fecha) * pisca), s = 0.85 + rnd(i) * 0.6
            return h > 0.02 ? (
              <g key={i} transform={`translate(${x + Math.sin(T * 1.4 + i) * 9} ${y}) scale(${s} ${s * h})`}>
                {[-1, 1].map((m) => <g key={m} transform={`translate(${m * 52} 0) rotate(${m * 14})`}><path d="M -40 0 Q 0 -34 40 0 Q 0 26 -40 0 Z" fill="#FF3B2F" stroke="#2A0505" strokeWidth={7} /><ellipse cx={(x0 - x) * 0.008} rx={7} ry={17} fill="#2A0505" /></g>)}
              </g>
            ) : null
          })}
          {dom > 0 ? <g fill="none"><circle cx={x0} cy={y0} r={raio + pulsa} fill="#9B4DE0" fillOpacity={0.2 * (1 - dom * 0.55)} stroke="#D7A8FF" strokeWidth={22 - dom * 10} /><circle cx={x0} cy={y0} r={raio * 0.93 + pulsa} stroke="#7A2FC4" strokeWidth={9} strokeDasharray="90 46" transform={`rotate(${T * 20} ${x0} ${y0})`} /></g> : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
