// Contrato com o render rápido do Remotion (motores/remotion/render.mjs).
import { criarCapitulo } from '../../../motores/remotion/base/Capitulo'
import { registro } from './pecas/registro'

export const composicoes = {
  Capitulo: {
    component: criarCapitulo(registro), durationInFrames: 60 * 60 * 20, fps: 60, width: 1920, height: 1080,
    defaultProps: {
      fps: 60,
      identidade: { paleta: { fundo: '#000', texto: '#fff' }, fonte: { arquivo: 'fonts/fonte.ttf', familia: 'FontePadrao' } },
      capitulo: { titulo: 'vazio', duracao: 1, cenas: [] },
    },
  },
}
