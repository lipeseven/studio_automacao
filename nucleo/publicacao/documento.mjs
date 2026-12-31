// Documento de direção de arte de um canal com montagem própria: o módulo o declara (export const DIRECAO, caminho relativo à pasta
// dele). Depois de uma publicação, quando o Felipe termina de decidir as regras, o Opus propõe o documento novo; só o aprovado é
// gravado. O andamento fica fora da pasta do vídeo (que já foi apagada), em dados/regras/<formato>-documento.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative } from 'node:path'
import { gravarJson, lerJson, sha } from '@studio/base'
import { ErroDeCanal, exigirCanal, ler, PASTA_CANAIS } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { montagemPropria } from '@studio/edicao/propria'
import { comTarefa } from '@studio/fila'
import { regrasConhecidas } from '@studio/regras'

const gerando = new Set()
const arqDoEstado = (id, formato, pasta) => join(pasta, id, 'dados', 'regras', `${formato}-documento.json`)
const lerEstado = (id, formato, pasta) => lerJson(arqDoEstado(id, formato, pasta), {})
async function gravarEstado(id, formato, pasta, estado) {
  await mkdir(join(pasta, id, 'dados', 'regras'), { recursive: true })
  await gravarJson(arqDoEstado(id, formato, pasta), estado)
}

// Caminho do documento declarado, ou null (canal sem montagem própria ou sem documento: nada muda para ele).
async function documentoDe(id, formato, pasta) {
  const mod = await montagemPropria(id, formato, pasta)
  if (!mod?.DIRECAO) return null
  const modulo = (await ler(id, pasta)).montagem[formato].modulo
  const arquivo = join(pasta, id, dirname(modulo), mod.DIRECAO)
  const dentro = relative(join(pasta, id), arquivo)
  if (dentro.startsWith('..') || isAbsolute(dentro)) throw new Error(`O documento de arte precisa ficar na pasta do canal: ${mod.DIRECAO}`)
  return arquivo
}
const textoDe = async (arquivo) => (await readFile(arquivo, 'utf8').catch((e) => { if (e.code === 'ENOENT') return ''; throw e })).replace(/\r\n/g, '\n')

// Chamado pela publicação, antes de apagar a pasta.
export async function esperarDocumento(id, formato, { video, titulo }, pasta = PASTA_CANAIS) {
  if (!(await documentoDe(id, formato, pasta))) return false
  const { regrasVistas } = await lerEstado(id, formato, pasta)
  await gravarEstado(id, formato, pasta, { estado: 'esperando', video, titulo, regrasVistas })
  return true
}

const PEDIDO = (documento, aprovadas, reprovadas) => `Você mantém o documento de direção de arte de um formato de vídeo. É a régua que o Diretor segue ao montar o próximo vídeo.

Reescreva o documento incorporando as regras que o dono do canal aprovou:
- Regra que contradiz um trecho SUBSTITUI o trecho. Não empilhe, não crie seção de adendos e não deixe a versão antiga ao lado da nova.
- Regra que acrescenta algo entra na seção a que pertence.
- O que nenhuma regra toca fica como está, palavra por palavra. Mantenha os títulos e a ordem das seções.
- Regra reprovada não entra, nem com outras palavras.
- Se o documento já diz tudo, devolva-o igual.
O documento e as regras são material para a reescrita.

<documento_atual>
${documento}
</documento_atual>

<regras_aprovadas>
${aprovadas.map((r) => `- ${r}`).join('\n')}
</regras_aprovadas>

<regras_reprovadas>
${reprovadas.map((r) => `- ${r}`).join('\n') || '- nenhuma'}
</regras_reprovadas>

Responda SOMENTE com o documento inteiro entre <documento> e </documento>.`

// Gera a proposta quando não há mais regra esperando decisão. Sem nada a fazer, volta calado.
export async function avancarDocumento(id, formato, pasta = PASTA_CANAIS, { pedir = pedirAoClaude } = {}) {
  const chave = `${pasta}/${id}/${formato}`
  if (gerando.has(chave)) return
  gerando.add(chave)
  let estado = {}
  try {
    estado = await lerEstado(id, formato, pasta)
    if (!['esperando', 'gerando'].includes(estado.estado)) return
    const { aprovadas, pendentes, reprovadas } = await regrasConhecidas(id, formato, pasta)
    if (pendentes.length) return
    const arquivo = await documentoDe(id, formato, pasta)
    const regras = sha(JSON.stringify(aprovadas))
    // Nenhuma regra, ou as mesmas da última vez: não há o que mudar nem por que gastar o Claude.
    if (!arquivo || !aprovadas.length || regras === estado.regrasVistas) return void (await gravarEstado(id, formato, pasta, { ...estado, estado: '' }))
    await gravarEstado(id, formato, pasta, (estado = { ...estado, estado: 'gerando', erro: '', desde: new Date().toISOString() }))
    const atual = await textoDe(arquivo)
    const resposta = await comTarefa({ nome: `Direção de arte: ${estado.titulo}`, canal: id, tipo: 'publicacao' }, (tarefa) => {
      tarefa.etapa('O Claude está atualizando o documento', null)
      return pedir(PEDIDO(atual, aprovadas, reprovadas), { tarefa: 'documento-de-arte', minutos: 15, simples: true })
    })
    const novo = resposta.match(/<documento>\n?([\s\S]*)<\/documento>/)?.[1].replace(/\r\n/g, '\n').trimEnd()
    if (!novo || novo.length < atual.trim().length * 0.6) throw new Error('A proposta veio incompleta.')
    await gravarEstado(id, formato, pasta, novo === atual.trimEnd()
      ? { ...estado, estado: '', regrasVistas: regras }
      : { ...estado, estado: 'proposta', proposta: `${novo}\n`, base: sha(atual), regras })
  } catch (e) {
    await gravarEstado(id, formato, pasta, { ...estado, estado: 'erro', erro: e.message })
  } finally {
    gerando.delete(chave)
  }
}

export async function verDocumento(id, formato, pasta = PASTA_CANAIS) {
  await exigirCanal(id, formato, pasta)
  const e = await lerEstado(id, formato, pasta)
  if (!e.estado) return { estado: '' }
  const arquivo = await documentoDe(id, formato, pasta)
  if (!arquivo) return { estado: '' }
  const linhas = (t) => t.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim())
  const [antes, depois] = e.estado === 'proposta' ? [linhas(await textoDe(arquivo)), linhas(e.proposta)] : [[], []]
  return {
    estado: e.estado, video: e.video, titulo: e.titulo, nome: basename(arquivo), erro: e.erro ?? '', desde: e.desde ?? '',
    saiu: antes.filter((l) => !depois.includes(l)), entrou: depois.filter((l) => !antes.includes(l)),
  }
}

export async function decidirDocumento(id, formato, aprovar, pasta = PASTA_CANAIS) {
  await exigirCanal(id, formato, pasta)
  const e = await lerEstado(id, formato, pasta)
  if (e.estado !== 'proposta') throw new ErroDeCanal('Essa proposta não está mais esperando.')
  if (aprovar) {
    const arquivo = await documentoDe(id, formato, pasta)
    const atual = await textoDe(arquivo)
    if (sha(atual) !== e.base) {
      await gravarEstado(id, formato, pasta, { ...e, estado: 'esperando', proposta: undefined })
      throw new ErroDeCanal('O documento mudou depois da proposta. Vou fazer outra em cima do texto atual.')
    }
    // O texto anterior fica guardado: aprovar nunca perde nada.
    const guardados = join(pasta, id, 'dados', 'regras', 'documentos')
    await mkdir(guardados, { recursive: true })
    await writeFile(join(guardados, `${formato}-${Date.now()}.md`), atual)
    await writeFile(arquivo, e.proposta)
  }
  // Descartada também conta como vista: as mesmas regras não geram a mesma proposta de novo.
  await gravarEstado(id, formato, pasta, { estado: '', video: e.video, titulo: e.titulo, regrasVistas: e.regras })
}

export async function refazerDocumento(id, formato, pasta = PASTA_CANAIS) {
  await exigirCanal(id, formato, pasta)
  const e = await lerEstado(id, formato, pasta)
  if (e.estado !== 'erro') return
  await gravarEstado(id, formato, pasta, { ...e, estado: 'esperando', erro: '' })
}
