import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, Texto, num, pag, quica, solta, txt, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Meme do outro lado',
  descricao: 'Página branca: um meme solto entra deslizando; uma linha torta riscada à mão divide a página e cada lado ganha o seu nome.',
  motor: 'remotion',
  campos: {
    ...pag,
    meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.99), larguraMeme: num('Largura do meme (px)', 1150),
    tempoLinha: num('A linha é riscada em (s)', 1.5), ladoA: txt('Nome do lado A (linhas com |)'), tempoA: num('Lado A em (s)', 1.6), ladoB: txt('Nome do lado B'), tempoB: num('Lado B em (s)', 1.9),
  },
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const W = campos.larguraMeme ?? 1150, H = W / (campos.proporcaoMeme || 1.99)
  const tl = campos.tempoLinha ?? 1.5
  const chega = P(0, 0.55, quica), linha = P(tl, 0.45, solta), cede = P(tl, 0.4, quica), na = P(campos.tempoA, 0.35, quica), nb = P(campos.tempoB, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 1130 - W / 2, top: 500 - H / 2, width: W, height: H, transformOrigin: '50% 50%', transform: `translateX(${(1 - chega) * 1500 + cede * 70}px) rotate(${(1 - chega) * 6}deg) scale(${1 + T * 0.018})` }} />
      <Desenho>
        <Risca d="M 545 160 Q 512 330 548 500 Q 578 680 530 820 Q 508 930 540 1040" q={linha} w={17} />
      </Desenho>
      <Texto x={270} y={590} tam={92} o={na} dx={(1 - na) * -260}>{String(campos.ladoA ?? '').split('|').join('\n')}</Texto>
      <Texto x={1200} y={910} tam={118} o={nb} dy={(1 - nb) * 110}>{campos.ladoB}</Texto>
    </Pagina>
  )
}
