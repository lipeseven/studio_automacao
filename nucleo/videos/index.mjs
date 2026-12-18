// Vídeos em produção: um por pasta em canais/<canal>/dados/videos/<video>/video.json.
// Guardado: `atual` (passo em andamento; null = ainda é ideia), `alcancado` (o mais longe já ido) e `travado`.
// Coluna e situação de cada passo são calculadas na leitura.
import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { apelido, ErroDeCanal, exigirCanal, PASTA_CANAIS } from '@studio/canais'
import { PASSOS } from './passos.mjs'

async function pastaDosVideos(id, formato, pasta) {
  await exigirCanal(id, formato, pasta)
  return join(pasta, id, 'dados', 'videos')
}

const lerDados = async (raiz, video) => JSON.parse(await readFile(join(raiz, video, 'video.json'), 'utf8'))

function montar(id, { atual = null, alcancado = -1, travado = false, ...dados }) {
  const passos = PASSOS.map(({ id: passo, nome, voce }, i) => {
    const estado = atual === null || i > atual ? 'parado' : i < atual ? 'feito' : voce ? 'voce' : 'fila'
    return { id: passo, nome, estado, ...(estado === 'voce' && voce) }
  })
  const etapa = atual === null ? 'ideia' : (PASSOS[atual]?.coluna ?? 'publicado')
  return { id, ...dados, atualizado: dados.atualizado ?? dados.criado, atual, alcancado, travado, etapa, passos }
}

const lerVideo = async (raiz, video) => montar(video, await lerDados(raiz, video))

export async function listarVideos(id, formato, pasta = PASTA_CANAIS) {
  const raiz = await pastaDosVideos(id, formato, pasta)
  const entradas = await readdir(raiz, { withFileTypes: true }).catch((e) => {
    if (e.code === 'ENOENT') return []
    throw e
  })
  const videos = await Promise.all(
    entradas
      .filter((e) => e.isDirectory() && !/^[_.]/.test(e.name))
      // Uma pasta estragada não esconde as outras.
      .map((e) => lerVideo(raiz, e.name).catch((erro) => console.error(`${e.name}: ${erro.message}`))),
  )
  return videos.filter((v) => v?.formato === formato).sort((a, b) => a.criado.localeCompare(b.criado))
}

async function achar(id, formato, video, pasta) {
  const achado = (await listarVideos(id, formato, pasta)).find((v) => v.id === video)
  if (!achado) throw new ErroDeCanal('Esse vídeo não existe mais.')
  return achado
}

export const verVideo = (id, formato, video, pasta = PASTA_CANAIS) => achar(id, formato, video, pasta)

export async function criarVideo(id, formato, titulo, pasta = PASTA_CANAIS) {
  const raiz = await pastaDosVideos(id, formato, pasta)
  titulo = String(titulo ?? '').replace(/\s+/g, ' ').trim()
  if (!titulo) throw new ErroDeCanal('Escreva a ideia.')
  if (titulo.length > 200) throw new ErroDeCanal('Ideia longa demais (máximo 200).')
  const video = `${apelido(titulo).slice(0, 40) || 'video'}-${randomUUID().slice(0, 8)}`
  const obra = join(raiz, `.montando-${video}`)
  await mkdir(obra, { recursive: true })
  await writeFile(join(obra, 'video.json'), JSON.stringify({ titulo, formato, criado: new Date().toISOString() }, null, 2) + '\n')
  await rename(obra, join(raiz, video))
  return lerVideo(raiz, video)
}

// Uma escrita por vez, para um pedido não apagar o que o outro gravou.
let fila = Promise.resolve()
const emFila = (tarefa) => {
  const vez = fila.then(tarefa)
  fila = vez.catch(() => {})
  return vez
}

// No Windows a troca do arquivo falha se ele estiver sendo lido bem na hora: tenta de novo.
async function trocar(de, para, tentativa = 1) {
  try {
    await rename(de, para)
  } catch (e) {
    if (tentativa > 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e
    await new Promise((ok) => setTimeout(ok, 40 * tentativa))
    await trocar(de, para, tentativa + 1)
  }
}

const alterar = (id, formato, video, pasta, mudar) =>
  emFila(async () => {
    const atual = await achar(id, formato, video, pasta)
    const mudanca = mudar(atual)
    if (mudanca) {
      const raiz = await pastaDosVideos(id, formato, pasta)
      const arquivo = join(raiz, atual.id, 'video.json')
      const dados = { ...(await lerDados(raiz, atual.id)), ...mudanca, atualizado: new Date().toISOString() }
      await writeFile(`${arquivo}.novo`, JSON.stringify(dados, null, 2) + '\n')
      await trocar(`${arquivo}.novo`, arquivo)
    }
    return achar(id, formato, video, pasta)
  })

// Arrastar no quadro: começa o vídeo ou volta para refazer. Nada do que foi feito é apagado.
export const moverVideo = (id, formato, video, coluna, pasta = PASTA_CANAIS) =>
  alterar(id, formato, video, pasta, ({ etapa, alcancado }) => {
    if (coluna === etapa) return null
    if (coluna === 'ideia') return { atual: null }
    const passo = coluna === 'publicado' ? PASSOS.length : PASSOS.findIndex((p) => p.coluna === coluna)
    if (passo < 0) throw new ErroDeCanal('Coluna desconhecida.')
    if (passo > Math.max(alcancado, 0)) throw new ErroDeCanal('O vídeo ainda não chegou nessa etapa.')
    return { atual: passo, alcancado: Math.max(alcancado, passo) }
  })

// Termina um passo e segue para o próximo, só se o vídeo ainda está nele (o roteiro aprovado leva o card para a Montagem).
export const avancarVideo = (id, formato, video, passo, pasta = PASTA_CANAIS) =>
  alterar(id, formato, video, pasta, ({ atual, alcancado }) => {
    const i = PASSOS.findIndex((p) => p.id === passo)
    if (i < 0 || atual !== i) return null
    return { atual: i + 1, alcancado: Math.max(alcancado, i + 1) }
  })

export const travarVideo = (id, formato, video, travado, pasta = PASTA_CANAIS) =>
  alterar(id, formato, video, pasta, () => ({ travado: travado === true }))

export const excluirVideo = (id, formato, video, pasta = PASTA_CANAIS) =>
  emFila(async () => {
    const achado = await achar(id, formato, video, pasta)
    const raiz = await pastaDosVideos(id, formato, pasta)
    await rm(join(raiz, achado.id), { recursive: true, maxRetries: 5 })
  })
