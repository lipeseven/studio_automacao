import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, Texto, num, pag, quica, rnd, solta, suave, txt, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'História que para no meio',
  descricao: 'Página branca: um livro se escreve e a tinta para no meio da linha; a folha vira e o resto está vazio, com uma mariposa saindo, enquanto um meme solto procura o que falta.',
  motor: 'remotion',
  campos: {
    ...pag,
    meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.7778), larguraMeme: num('Largura do meme (px)', 900),
    tempoEscreve: num('O livro se escreve em (s)', 2), tempoPara: num('A escrita para em (s)', 3.2), tempoVira: num('A folha vira em (s)', 4.6),
    legenda: txt('Legenda'), tempoLegenda: num('Legenda em (s)', 5.7),
  },
}

const PW = 360, PH = 480
const linhaTorta = (x: number, y: number, w: number, s: number) => {
  let d = `M ${x} ${y}`
  for (let i = 1; i <= 20; i++) d += ` L ${(x + (w * i) / 20).toFixed(1)} ${(y + Math.sin(i * 2.1 + s) * 7 + (rnd(s * 7 + i) - 0.5) * 8).toFixed(1)}`
  return d
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const te = campos.tempoEscreve ?? 2, tp = campos.tempoPara ?? 3.2, tv = campos.tempoVira ?? 4.6
  const W = campos.larguraMeme ?? 900, H = W / (campos.proporcaoMeme || 1.7778)
  const chega = P(0, 0.5, quica), abre = P(0.25, 0.55, quica), vira = P(tv, 0.7, suave), leg = P(campos.tempoLegenda, 0.4, quica)
  const procura = Math.sin(T * 2.2) * 22, borrao = P(tp, 0.35, quica)
  // Folha que vira: de 1 (direita) a -1 (esquerda), cobrindo o que estava escrito.
  const fx = Math.cos(vira * Math.PI), voa = Math.max(0, T - tv - 0.45)
  const passo = (tp - te) / 4
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 70, top: 1030 - H, width: W, height: H, transform: `translateX(${(1 - chega) * -1100 + procura}px) rotate(${Math.sin(T * 2.2 + 0.6) * 0.9}deg)`, transformOrigin: '50% 100%' }} />
      <Desenho>
        <g transform={`translate(1425 ${520 + (1 - abre) * -700}) rotate(${Math.sin(T * 1.4) * 0.8})`} strokeLinejoin="round">
          <path d={`M ${-PW - 26} ${-PH / 2 + 12} L ${PW + 26} ${-PH / 2 + 12} L ${PW + 26} ${PH / 2 + 26} L ${-PW - 26} ${PH / 2 + 26} Z`} fill="#4A2B6B" stroke="#111" strokeWidth={9} />
          {[-1, 1].map((l) => <path key={l} d={`M 0 ${-PH / 2 + 14} Q ${l * PW * 0.5} ${-PH / 2 - 30} ${l * PW} ${-PH / 2} L ${l * PW} ${PH / 2} Q ${l * PW * 0.5} ${PH / 2 - 30} 0 ${PH / 2 + 14} Z`} fill="#FBF6E8" stroke="#111" strokeWidth={7} />)}
          {[0, 1, 2, 3].map((i) => <Risca key={i} d={linhaTorta(-PW + 42, -PH / 2 + 86 + i * 72, i === 3 ? 120 : PW - 90, i + 2)} q={P(te + i * passo, passo, (t) => t)} cor="#3B3446" w={10} />)}
          {borrao > 0 ? <path transform={`translate(${-PW + 176} ${-PH / 2 + 304}) scale(${borrao})`} d="M -14 -16 Q 10 -34 26 -10 Q 48 2 26 22 Q 24 48 0 32 Q -30 34 -22 8 Q -38 -8 -14 -16 Z" fill="#3B3446" /> : null}
          {vira > 0 ? <path d={`M 0 ${-PH / 2 + 14} Q ${fx * PW * 0.5} ${-PH / 2 - 30 - Math.sin(vira * Math.PI) * 60} ${fx * PW} ${-PH / 2 - Math.sin(vira * Math.PI) * 46} L ${fx * PW} ${PH / 2 - Math.sin(vira * Math.PI) * 46} Q ${fx * PW * 0.5} ${PH / 2 - 30 - Math.sin(vira * Math.PI) * 60} 0 ${PH / 2 + 14} Z`} fill={vira < 0.5 ? '#FBF6E8' : '#F6EFDC'} stroke="#111" strokeWidth={7} /> : null}
          {voa > 0 ? (
            <g transform={`translate(${110 + Math.sin(voa * 3.4) * 120} ${40 - solta(Math.min(1, voa / 2)) * 330}) rotate(${Math.sin(voa * 5) * 18}) scale(${Math.min(1, voa * 4)})`} stroke="#111" strokeWidth={5}>
              {[-1, 1].map((l) => <path key={l} transform={`scale(${l * (0.55 + 0.45 * Math.abs(Math.sin(voa * 19)))} 1)`} d="M 2 0 Q 26 -46 54 -30 Q 58 -4 30 8 Q 44 26 24 34 Q 8 28 2 8 Z" fill="#B9A88C" />)}
              <path d="M 0 -16 L 0 24" strokeWidth={11} strokeLinecap="round" />
            </g>
          ) : null}
        </g>
      </Desenho>
      <Texto x={1425} y={890} tam={84} o={leg} dy={(1 - leg) * 70}>{campos.legenda}</Texto>
    </Pagina>
  )
}
