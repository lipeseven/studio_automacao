import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Filme, Mandibulas, Pagina, Quadro, Texto, cai, num, pag, quica, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Goela que engole a página',
  descricao: 'Página branca: uma palavra e o que ela significa ao lado de um vídeo limpo; no verbo, duas mandíbulas desenhadas se fecham e engolem a página inteira.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), tempoVideo: num('O vídeo começa a tocar em (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.04), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    palavra: txt('Palavra'), tempoPalavra: num('Palavra entra em (s)', 1), tempoCresce: num('Palavra incha em (s)', 3),
    significado: txt('Significado'), tempoSignificado: num('Significado entra em (s)', 1.6),
    tempoFecha: num('As mandíbulas fecham em (s)', 5),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const n = P(campos.tempoPalavra, 0.4, quica), g = P(campos.tempoSignificado, 0.4, quica), c = P(campos.tempoCresce, 0.45, quica)
  const fecha = P(campos.tempoFecha, 0.75, cai)
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Quadro a={{ z: 1, origem: '50% 50%' }} x={760} y={215} w={1070} h={602} transform={`rotate(${1.2 + Math.sin(T * 1.3) * 0.5 - c * 1.6}deg) scale(${1 + c * 0.03})`} dentro={<Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={a} de={campos.tempoVideo ?? 0} />} />
        <Texto x={415} y={440} tam={190} o={n} dy={(1 - n) * 120} esc={1 + c * 0.22}>{campos.palavra}</Texto>
        <Texto x={415} y={680} tam={112} o={g} dy={(1 - g) * 90 + c * 26}>{campos.significado}</Texto>
      </Pagina>
      <Mandibulas q={fecha} />
    </AbsoluteFill>
  )
}
