import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, Texto, cai, cam, mix, num, pag, quica, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro partido e fim',
  descricao: 'Página branca: um golpe corta o quadro do duelo na diagonal, as duas metades tombam cada uma para um lado e somem, e uma palavra seca cai sozinha na página vazia.',
  motor: 'remotion',
  campos: {
    ...pag,
    ...cam('', 'Arte do duelo'),
    tempoGolpe: num('Golpe em (s)', 0.7),
    palavra: txt('Palavra final', 'Fim.'),
    tempoPalavra: num('Palavra cai em (s)', 2.5),
    tamanho: num('Tamanho da palavra (px)', 330),
  },
}

const X = 560, Y = 160, W = 800, H = 800

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGolpe ?? 0.7, tp = campos.tempoPalavra ?? 2.5
  const entra = P(0, 0.45, quica), risco = P(tg - 0.1, 0.14), some = P(tg + 0.15, 0.5)
  const q = Math.max(0, T - tg - 0.08)
  const w = P(tp, 0.2, cai), bate = abalo(tp + 0.2, 12)
  const lado = (m: number) => (
    <div style={{ position: 'absolute', inset: 0, clipPath: m < 0 ? 'polygon(0px 0px, 1130px 0px, 790px 1080px, 0px 1080px)' : 'polygon(1130px 0px, 1920px 0px, 1920px 1080px, 790px 1080px)', transform: `translate(${m * q * 210}px, ${q * q * 760}px) rotate(${m * q * 30}deg)`, transformOrigin: m < 0 ? '620px 960px' : '1300px 960px' }}>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translateY(${(1 - entra) * -1100}px)`} />
    </div>
  )
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {q < 1.9 ? <>{lado(-1)}{lado(1)}</> : null}
      {risco > 0 && some < 1 ? <Desenho><Risca q={risco} w={mix(34, 4, some)} o={1 - some} d="M 1160 60 Q 970 520 752 1070" /><Risca q={risco} w={mix(16, 2, some)} o={1 - some} cor="#fff" d="M 1160 60 Q 970 520 752 1070" /></Desenho> : null}
      <Texto x={960} y={560} tam={campos.tamanho ?? 330} o={w * 3} esc={mix(2.2, 1, w)} dx={bate} dy={bate * 0.5}>{campos.palavra}</Texto>
    </Pagina>
  )
}
