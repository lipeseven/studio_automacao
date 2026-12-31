// As mudanças que o Felipe faz num corte, iguais na Gravação (horizontal) e na faixa de áudio do vertical: editar, desfazer e voltar ao
// automático. O corte fica num JSON ({ pedacos, automatico, duracao, revisao, ... }) e o que o Desfazer guarda, em passado.json ao lado dele.
import { join } from 'node:path'
import { gravarJson, lerJson, sha } from '@studio/base'
import { ErroDeCanal } from '@studio/canais'
import { conferirPedacos } from './pedacos.mjs'

const DESFAZER_MAXIMO = 200
export const hashDosPedacos = (pedacos) => sha(JSON.stringify(pedacos.map((p) => [p.de, p.ate])))

// Cada mudança recebe o corte e o passado (que pode alterar) e devolve os pedaços novos.
// A lista inteira de pedaços vem da tela. `revisao` é a que ela tinha: edição feita sobre dado velho não apaga a mais nova.
export const editar = ({ pedacos, revisao }, oQue = 'O capítulo') => (corte, passado) => {
  if (revisao !== corte.revisao) throw new ErroDeCanal('Esse áudio mudou em outra janela. A tela foi atualizada: faça de novo.')
  const lista = conferirPedacos(pedacos, corte.duracao)
  if (!lista) throw new ErroDeCanal('Esse corte não é válido.')
  if (!lista.length) throw new ErroDeCanal(`${oQue} ficaria sem áudio nenhum.`)
  passado.push(corte.pedacos)
  return lista
}
export const desfazer = () => (_, passado) => {
  if (!passado.length) throw new ErroDeCanal('Não há o que desfazer.')
  return passado.pop()
}
export const automatico = () => (corte, passado) => {
  passado.push(corte.pedacos)
  return corte.automatico
}

// Chamada dentro da tranca de quem guarda o corte.
export async function gravarMudanca(dir, arquivo, mudar) {
  const corte = await lerJson(join(dir, arquivo), null)
  const passado = await lerJson(join(dir, 'passado.json'), [])
  const pedacos = mudar(corte, passado)
  await gravarJson(join(dir, 'passado.json'), passado.slice(-DESFAZER_MAXIMO))
  await gravarJson(join(dir, arquivo), { ...corte, pedacos, revisao: corte.revisao + 1 })
}
