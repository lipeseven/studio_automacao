import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Rasgo, Risca, Tela, Texto, cam, mix, naTela, num, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Algo sob o mapa',
  descricao: 'Mapa em tela cheia: sombras rondam por baixo da terra procurando uma saída, se juntam num ponto, o mapa racha ali e, na abertura, olhos espiam para os lados.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Mapa'), proporcaoArte: num('Proporção do mapa (largura ÷ altura)', 0.75),
    pontoX: num('Rachadura: X no mapa (0 a 1)', 0.43), pontoY: num('Rachadura: Y no mapa (0 a 1)', 0.355),
    tempoRonda: num('As sombras aparecem em (s)', 0.3), tempoRacha: num('O mapa racha em (s)', 2.6), tempoForca: num('A rachadura é forçada em (s)', 3.4),
    lugar: txt('Nome do lugar'), tempoLugar: num('Nome do lugar em (s)', 4.4), lugarX: num('Nome: X no mapa (0 a 1)', 0.45), lugarY: num('Nome: Y no mapa (0 a 1)', 0.572),
    tempoOlhos: num('Os olhos aparecem em (s)', 5.3), tempoMexe: num('Tudo se mexe em (s)', 5.9),
  },
}

// Ponto de partida de cada sombra no mapa e o tamanho dela.
const SOMBRAS = [[0.36, 0.78, 1], [0.6, 0.62, 0.8], [0.3, 0.5, 0.7], [0.5, 0.9, 0.75]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5), em = naTela(a, campos.proporcaoArte || 0.75)
  const ux = campos.pontoX ?? 0.43, uy = campos.pontoY ?? 0.355, [x0, y0] = em(ux, uy)
  const tr = campos.tempoRacha ?? 2.6, tm = campos.tempoMexe ?? 5.9
  const junta = P(tr - 0.75, 0.85, suave), racha = P(tr, 0.45, solta), forca = P(campos.tempoForca, 0.4, quica), abre = P(campos.tempoOlhos, 0.45, quica), mexe = P(tm, 0.4, quica)
  const n = P(campos.tempoLugar, 0.4, quica), [lx, ly] = em(campos.lugarX ?? 0.45, campos.lugarY ?? 0.572)
  const treme = abalo(tr, 10) + abalo(campos.tempoForca, 9) + abalo(tm, 18, 4)
  const hw = racha * 7 + forca * 16 + abre * 48 + mexe * 34 + Math.sin(T * 8) * 3 * abre, olha = Math.sin(T * 3.4) * 24
  return (
    <Tela src={campos.imagem} a={a} dx={treme}>
      {SOMBRAS.map(([u, v, s], i) => {
        const o = P((campos.tempoRonda ?? 0.3) + i * 0.2, 0.7), g = T * 1.5 + i * 1.9
        const [x, y] = em(mix(u + Math.sin(g) * 0.075, ux, junta), mix(v + Math.cos(g * 0.8) * 0.05, uy, junta))
        const w = 420 * s, h = 270 * s
        return <div key={i} style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: o * (1 - 0.55 * junta), transform: `rotate(${Math.cos(g) * 24}deg)`, background: 'radial-gradient(ellipse closest-side, rgba(20,6,34,0.92) 0%, rgba(58,20,96,0.75) 45%, rgba(170,70,235,0.38) 72%, rgba(170,70,235,0) 100%)' }} />
      })}
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${treme}px)` }}>
        <Desenho>
          {Array.from({ length: 9 }, (_, i) => {
            const g = (i / 9) * Math.PI * 2 + rnd(i) * 0.5, L = (150 + rnd(i + 4) * 190) * (1 + 0.45 * mexe)
            let d = `M ${x0} ${y0}`
            for (let k = 1; k <= 5; k++) { const r = (L * k) / 5, gg = g + (rnd(i * 7 + k) - 0.5) * 0.42; d += ` L ${(x0 + Math.cos(gg) * r).toFixed(1)} ${(y0 + Math.sin(gg) * r).toFixed(1)}` }
            return <React.Fragment key={i}><Risca d={d} q={racha} cor="#12061F" w={13 + 5 * forca} /><Risca d={d} q={racha * (0.35 + 0.4 * abre)} cor="#C45BFF" w={5} /></React.Fragment>
          })}
        </Desenho>
        <Rasgo cx={x0} cy={y0} hw={hw} hh={60 * racha + 50 * forca + 75 * abre + 20 * mexe} s={5}>
          <Desenho>
            {[[0, -52, 1.15], [-6, 34, 0.85], [10, 104, 0.62]].map(([dx, dy, s], i) => {
              const e = P((campos.tempoOlhos ?? 5.3) + 0.12 + i * 0.16, 0.3, quica), pisca = Math.sin(T * 2.6 + i * 1.7) > 0.96 ? 0.1 : 1
              return e > 0 ? <g key={i} transform={`translate(${x0 + dx + olha * (i % 2 ? -1 : 1)} ${y0 + dy}) scale(${s * e})`}>{[-1, 1].map((l) => <path key={l} transform={`scale(${l} ${pisca})`} d="M 7 9 Q 20 -16 46 -19 Q 40 10 7 9 Z" fill="#F29BFF" stroke="#8E3BD6" strokeWidth={5} strokeLinejoin="round" />)}</g> : null
            })}
          </Desenho>
        </Rasgo>
      </div>
      <Texto x={lx} y={ly} tam={132} claro o={n} dy={(1 - n) * 90} dx={treme * 0.6}>{campos.lugar}</Texto>
    </Tela>
  )
}
