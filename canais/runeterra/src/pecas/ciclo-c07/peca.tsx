import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Chama, Desenho, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Ciclo que se alimenta',
  descricao: 'Setas à mão giram em volta do quadro levando palavras; quando o ciclo é alimentado, giram cada vez mais rápido e pegam fogo. Para círculos viciosos.',
  motor: 'remotion',
  campos: { ...pag, ...arte, palavra1: txt('Palavra do ciclo 1'), palavra2: txt('Palavra do ciclo 2'), palavra3: txt('Palavra do ciclo 3'), tempoGira: num('O ciclo começa em (s)', 0.8), tempoAlimenta: num('O ciclo acelera em (s)', 2.6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGira ?? 0.8, ta = campos.tempoAlimenta ?? 2.6, q = P(tg, 0.9), fogo = P(ta, 1.2), entra = P(0, 0.45, quica)
  const ang = Math.max(0, T - tg) * 0.55 + Math.max(0, T - ta) ** 2 * 0.75
  const RX = 690, RY = 366, cy = 604, pt = (t: number, k = 1) => [960 + Math.cos(t) * RX * k, cy + Math.sin(t) * RY * k]
  const passo = (Math.PI * 2) / 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {[0, 1, 2].map((i) => {
          const t0 = ang + i * passo - 1.1 + 0.34, vao = (passo - 0.72) * q
          const d = Array.from({ length: 21 }, (_, j) => { const [x, y] = pt(t0 + (vao * j) / 20, 1 + 0.012 * Math.sin(j * 1.7 + i * 2)); return `${j ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}` }).join(' ')
          const [x, y] = pt(t0 + vao), [u, v] = pt(t0 + vao - 0.03), dir = (Math.atan2(y - v, x - u) * 180) / Math.PI
          return q > 0 ? (
            <g key={i}>
              {[0.15, 0.4, 0.65, 0.9].map((k, j) => { const [fx, fy] = pt(t0 + vao * k); return <Chama key={k} x={fx} y={fy + 10} s={fogo * (0.55 + 0.2 * (j % 2))} T={T} i={i * 4 + j} /> })}
              <path d={d} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" /><path d="M -46 -36 L 6 0 L -42 40" transform={`translate(${x} ${y}) rotate(${dir})`} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : null
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={560} y={384} w={800} h={440} transform={`scale(${entra * (1 - fogo * 0.05 + Math.sin(T * 22) * 0.006 * fogo)}) rotate(${Math.sin(T * 1.6) * 1.2}deg)`} filtro={`sepia(${fogo * 0.5}) saturate(${1 + fogo * 0.6})`} />
      {[campos.palavra1, campos.palavra2, campos.palavra3].map((p, i) => { const [x, y] = pt(ang + i * passo - 1.1); return <Texto key={i} x={x} y={y} tam={76} claro o={P(tg + i * 0.18, 0.35)}>{p}</Texto> })}
    </Pagina>
  )
}
