import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Filme, Mandibulas, cai, num, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Vídeo engolido no fim',
  descricao: 'Vídeo limpo em tela cheia, sem nada por cima, até que duas mandíbulas se fecham e engolem a tela no fim. Para fechar um momento de ameaça e emendar na cena seguinte.',
  motor: 'remotion',
  campos: { video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1), tempoFecha: num('As mandíbulas se fecham em (s)', 3.7) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, P } = useCena(fps)
  const a = useArte({ ...campos, zoomAte: campos.zoomAte ?? 1 }, frame, quadros, '', 0.5)
  return (
    <AbsoluteFill style={{ background: '#1B0B2E', overflow: 'hidden' }}>
      <Filme src={campos.video} inicio={campos.videoInicio ?? 0} fps={fps} a={a} />
      <Mandibulas q={P(campos.tempoFecha, 0.36, cai)} />
    </AbsoluteFill>
  )
}
