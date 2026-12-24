import React from 'react'
import { Composition } from 'remotion'
import { criarCapitulo, quadrosDoCapitulo } from '../../../motores/remotion/base/Capitulo'
import type { PropsDoCapitulo } from '../../../motores/remotion/base/tipos'
import { registro } from './pecas/registro'

const Capitulo = criarCapitulo(registro)
const padrao: PropsDoCapitulo = {
  fps: 60,
  identidade: { paleta: { fundo: '#000', texto: '#fff' }, fonte: { arquivo: 'fonts/fonte.ttf', familia: 'FontePadrao' } },
  capitulo: { titulo: 'vazio', duracao: 1, cenas: [] },
}

export const Root: React.FC = () => (
  <Composition id="Capitulo" component={Capitulo} fps={60} width={1920} height={1080} durationInFrames={60} defaultProps={padrao}
    calculateMetadata={({ props }) => ({ durationInFrames: quadrosDoCapitulo(props as PropsDoCapitulo) })} />
)
