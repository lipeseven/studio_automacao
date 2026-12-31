import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Midia, Olhos, Risca, cai, cam, mix, num, quica, recorte, rnd, solta, suave, tempos, txt, useArte, useCena, type C, type Pt } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Regiões que afundam',
  descricao: 'Arte em tela cheia que racha de cima a baixo e perde uma faixa inteira por palavra, engolida para o escuro, onde olhos se abrem; a última faixa fica de pé, torta. Para ruína de reinos e lugares consumidos.',
  motor: 'remotion',
  campos: { ...cam(), tempoRacha: num('A arte racha em (s)', 0.46), temposAfunda: txt('Faixas afundam em (s, até 4)', '1.02 1.5 1.94 2.52'), ordem: txt('Ordem das faixas (1 a 5)', '1 5 2 3'), tempoEntorta: num('A última faixa entorta em (s)', 3) },
}

const N = 5, L = 1920 / N
const corte = (k: number): Pt[] => Array.from({ length: 14 }, (_, i) => [k === 0 ? -80 : k === N ? 2000 : k * L + (rnd(k * 17 + i) - 0.5) * 95, -60 + (i * 1200) / 13])
const linha = (p: Pt[]) => `M ${p.map(([x, y]) => `${x} ${y}`).join(' L ')}`

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = tempos(campos.temposAfunda ?? '1.02 1.5 1.94 2.52'), ordem = tempos(campos.ordem ?? '1 5 2 3').map((n) => n - 1)
  const tr = campos.tempoRacha ?? 0.46, racha = P(tr, 0.6, suave), torta = P(campos.tempoEntorta, 0.7, quica)
  const tremor = ts.reduce((s, t) => s + abalo(t, 9), 0) + Math.sin(T * 50) * 3 * racha * (1 - P(ts[ts.length - 1], 0.6))
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: ABISMO }}>
      <Desenho>
        {ordem.map((f, i) => [0, 1, 2].map((j) => <Olhos key={`${f}${j}`} x={(f + 0.5) * L + (rnd(f * 5 + j) - 0.5) * 210} y={250 + j * 290 + rnd(f + j * 3) * 90} s={0.6 + rnd(f * 3 + j) * 0.9} q={P((ts[i] ?? 0) + 0.55 + j * 0.13, 0.25) * (Math.sin(T * 1.9 + f * 2 + j) > 0.97 ? 0.3 : 1)} />))}
      </Desenho>
      {Array.from({ length: N }, (_, f) => {
        const i = ordem.indexOf(f), t0 = i < 0 ? -1 : ts[i] ?? -1, q = P(t0, 1.05, cai), ultimo = i < 0
        if (q >= 1) return null
        const esq = corte(f), dir = corte(f + 1), lado = rnd(f + 2) > 0.5 ? 1 : -1
        return (
          <div key={f} style={{ position: 'absolute', inset: 0, clipPath: recorte([...esq, ...[...dir].reverse()]), transformOrigin: `${(f + 0.5) * L}px 1080px`, transform: `translate(${tremor}px, ${q * 1400 + P(t0, 0.12, solta) * 14 + (ultimo ? torta * 70 : 0)}px) rotate(${ultimo ? torta * 5 : q * 9 * lado}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, transform: `scale(${mix(1, 1.03, racha)})` }}><Midia src={campos.imagem} a={a} /></div>
            <Desenho>{f > 0 ? <Risca d={linha(esq)} q={racha} w={15} cor="#0B0514" /> : null}{f < N - 1 ? <Risca d={linha(dir)} q={racha} w={15} cor="#0B0514" /> : null}</Desenho>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
