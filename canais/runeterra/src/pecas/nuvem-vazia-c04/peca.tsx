import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Texto, cai, num, pag, quica, rnd, solta, txt, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Nuvem de pensamento vazia',
  descricao: 'Página branca: da esfera do capítulo sai uma nuvem de pensamento com uma interrogação; ela despenca, a nuvem fica vazia e um meme solto procura a resposta embaixo.',
  motor: 'remotion',
  campos: {
    ...pag,
    meme: { tipo: 'imagem', rotulo: 'Meme ou GIF', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.03), larguraMeme: num('Largura do meme (px)', 600),
    tempoPergunta: num('Interrogação em (s)', 0.5), tempoCai: num('A interrogação cai em (s)', 1.3), legenda: txt('Legenda'), tempoLegenda: num('Legenda em (s)', 2),
  },
}

const GOMOS = [[-390, 20, 150], [-250, -110, 170], [-40, -160, 185], [190, -130, 180], [380, -20, 165], [270, 120, 160], [40, 160, 175], [-210, 130, 165]]

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const W = campos.larguraMeme ?? 600, H = W / (campos.proporcaoMeme || 1.03)
  const chega = P(0, 0.45, quica), nuvem = P(0.15, 0.5, quica), p = P(campos.tempoPergunta, 0.4, quica), tq = campos.tempoCai ?? 1.3
  const queda = P(tq, 0.6, cai), leg = P(campos.tempoLegenda, 0.4, quica), murcha = P(tq + 0.1, 0.5, solta)
  const gomos = GOMOS.map(([x, y, r], i) => [x * (1 - murcha * 0.05), y, r * (1 + Math.sin(T * 2.4 + i * 1.3) * 0.035)])
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {[[262, 208, 20], [372, 262, 31], [512, 318, 44]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y + Math.sin(T * 3 + i) * 5} r={r * P(i * 0.08, 0.3, quica)} fill="#fff" stroke="#111" strokeWidth={8} />)}
        <g transform={`translate(1250 465) scale(${nuvem})`}>
          {gomos.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * 0.82 + 9} fill="#111" />)}
          {gomos.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * 0.82} fill="#fff" />)}
          <ellipse rx={350} ry={150} fill="#fff" />
        </g>
        {T > tq + 0.55 ? Array.from({ length: 8 }, (_, i) => { const d = P(tq + 0.55, 0.6, solta); return <circle key={i} cx={1250 + (i - 3.5) * 40 * (0.6 + d * 1.4)} cy={1062 - d * (30 + rnd(i) * 60)} r={14 * (1 - d)} fill="#B9B3C4" stroke="#111" strokeWidth={3} /> }) : null}
      </Desenho>
      <Texto x={1250} y={465} tam={300} o={p} esc={0.4 + 0.6 * p} dy={queda * 960} giro={6 + Math.sin(T * 5) * 4 * (1 - queda) + queda * 70}>{'?'}</Texto>
      {campos.meme ? <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 110, top: 1080 - H, width: W, height: H, transform: `translateY(${(1 - chega) * 700}px)` }} /> : null}
      <Texto x={1270} y={895} tam={112} o={leg} dy={(1 - leg) * 90}>{campos.legenda}</Texto>
    </Pagina>
  )
}
