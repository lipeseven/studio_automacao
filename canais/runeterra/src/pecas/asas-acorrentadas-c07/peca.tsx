import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Corrente, Desenho, FERRO, num, pag, Pagina, quica, Quadro, suave, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Asas acorrentadas',
  descricao: 'O quadro bate como asa no alto até correntes de ferro o enrolarem e um cadeado fechar; então ele desce ao chão e pessoas comuns se juntam em volta. Para quem abre mão do que é e fica entre os outros.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoAmarra: num('As correntes enrolam em (s)', 0.52), tempoCadeado: num('O cadeado fecha em (s)', 2.18), tempoDesce: num('O quadro desce em (s)', 2.9), tempoGente: num('As pessoas chegam em (s)', 3.58) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAmarra ?? 0.52, tk = campos.tempoCadeado ?? 2.18, entra = P(0, 0.4, quica), preso = P(ta, 1.5), cad = P(tk - 0.1, 0.35, quica), desce = P(campos.tempoDesce, 0.8, suave)
  const solto = 1 - preso, y = Math.sin(T * 6) * 20 * solto + desce * 150 + abalo(tk, 10)
  const voltas: [number, number, number, number][] = [[420, 240, 1500, 420], [1500, 330, 420, 560], [420, 470, 1500, 690], [1500, 600, 420, 300]]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><Traco de={[60, 1040]} ate={[1860, 1036]} q={1} s={5} /></Desenho>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${y}px) scale(${entra * (1 - desce * 0.12)}) rotate(${Math.sin(T * 9) * 3 * solto + abalo(tk, 1.5)}deg)`, transformOrigin: '50% 45%' }}>
        <Quadro src={campos.imagem} a={a} x={440} y={150} w={1040} h={600} transform={`scaleX(${1 + Math.sin(T * 12) * 0.025 * solto})`} filtro={`saturate(${1 - preso * 0.35}) brightness(${1 - preso * 0.12})`} />
        <Desenho>
          {voltas.map(([x0, y0, x1, y1], i) => <Corrente key={i} de={[x0, y0]} ate={[x1, y1]} q={P(ta + i * 0.34, 0.45)} arco={26 * (1 - cad * 0.8)} cor={FERRO} s={1.3} />)}
          {cad > 0 ? <g transform={`translate(960 480) scale(${cad})`} stroke="#111" strokeWidth={10} strokeLinejoin="round"><path d={`M -44 -10 L -44 -58 Q -40 -116 0 -116 Q 40 -116 44 -58 L 44 ${P(tk + 0.05, 0.12) > 0.5 ? -10 : -44}`} fill="none" strokeWidth={34} /><path d={`M -44 -10 L -44 -58 Q -40 -116 0 -116 Q 40 -116 44 -58 L 44 ${P(tk + 0.05, 0.12) > 0.5 ? -10 : -44}`} fill="none" stroke="#C5CAD4" strokeWidth={16} /><path d="M -78 -14 L 76 -18 L 80 104 L -74 108 Z" fill="#7C828F" /><circle cx={2} cy={34} r={15} fill="#111" stroke="none" /><path d="M 2 40 L 2 72" strokeWidth={13} strokeLinecap="round" /></g> : null}
        </Desenho>
      </div>
      <Desenho>
        {[[170, 1.35, -1], [320, 1.05, -1], [1620, 1.2, 1], [1780, 1.4, 1], [440, 0.7, -1], [1500, 0.75, 1]].map(([x, s, k], i) => { const q = P((campos.tempoGente ?? 3.58) + i * 0.07, 0.65), anda = q < 1; return q > 0 ? <Boneco key={i} x={x + k * (1 - q) * 520} y={1038 - (anda ? Math.abs(Math.sin(T * 13 + i)) * 12 : 0)} s={s} cor={['#6B5A48', '#4B5560', '#8A6A4A', '#5E4A66', '#A07A4C', '#55705A'][i]} passo={anda ? Math.sin(T * 13 + i) * 24 || 1 : 0} giro={anda ? -k * 5 : Math.sin(T * 2 + i) * 2} /> : null })}
      </Desenho>
    </Pagina>
  )
}
