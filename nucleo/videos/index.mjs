// Vídeos em produção: um por pasta em canais/<canal>/dados/videos/<video>/video.json (canal com mais de um formato: canais/<canal>/<formato>/dados/videos/).
// Guardado: `atual` (passo em andamento; null = ainda é ideia), `alcancado` (o mais longe já ido) e `travado`.
// Coluna e situação de cada passo são calculadas na leitura.
import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gravarJson } from '@studio/base'
import { apelido, ErroDeCanal, exigirCanal, PASTA_CANAIS, pastaDoVideo, pastasDeVideos, raizDoFormato } from '@studio/canais'
import { converterEsteira, passosDe, PASSOS, PASSOS_VERTICAL, temCapa } from './passos.mjs'

export { passosDe, PASSOS, PASSOS_VERTICAL, temCapa }


// Diário do vídeo: uma linha JSON por acontecimento, em atividade.jsonl. Nunca derruba a ação que está sendo registrada.
// tipo: info, ok, aviso ou erro.
export async function registrarAtividade(id, formato, video, texto, tipo = 'info', pasta = PASTA_CANAIS, detalhes = []) {
  try {
    await appendFile(join(pastaDoVideo(id, video, pasta), 'atividade.jsonl'), JSON.stringify({ quando: new Date().toISOString(), tipo, texto: String(texto).slice(0, 400), ...(detalhes.length && { detalhes: detalhes.slice(0, 12).map((d) => String(d).slice(0, 200)) }) }) + '\n')
  } catch (e) {
    console.error(`atividade ${id}/${video}: ${e.message}`)
  }
}

async function lerAtividade(id, video, pasta) {
  const linhas = (await readFile(join(pastaDoVideo(id, video, pasta), 'atividade.jsonl'), 'utf8').catch(() => '')).split('\n').filter(Boolean)
  return linhas.slice(-150).flatMap((l) => { try { return [JSON.parse(l)] } catch { return [] } }).reverse()
}

const NOMES_DE_COLUNA = { ideia: 'Ideia', roteiro: 'Roteiro', montagem: 'Montagem', gravacao: 'Gravação', revisao: 'Revisão', publicado: 'Publicado' }

// O que está rodando agora em cada vídeo (conferência, geração, voz, render, qualquer coisa), só em memória:
// quem começa um trabalho chama marcarRodando e, ao terminar, limparRodando. O card e a esteira mostram o passo em azul-piscina.
const rodando = new Map()
export function marcarRodando(canal, video, passo, texto) {
  rodando.set(`${canal}/${video}`, { passo, texto })
}
// Só limpa se a marca ainda for a do mesmo trabalho (outro pode ter assumido o passo).
export function limparRodando(canal, video, texto) {
  const chave = `${canal}/${video}`
  if (rodando.get(chave)?.texto === texto) rodando.delete(chave)
}

// Quem constrói um passo se registra aqui para começar sozinho quando o vídeo chega nele (avançando ou voltando pelo quadro).
const ganchos = new Map()
export const aoEntrarNoPasso = (passo, fazer) => ganchos.set(passo, fazer)
// Condição para um passo terminar, registrada por quem a conhece (no vertical, o Roteiro espera o áudio). `false` segura o card onde está.
const porteiros = new Map()
export const antesDeSair = (passo, pode) => porteiros.set(passo, pode)

// O que o passo espera do Felipe agora, dito por quem conhece o andamento dele; sem isto vale o texto fixo do passo.
const pedidos = new Map()
export const oQueFalta = (passo, dizer) => pedidos.set(passo, dizer)

function dispararGancho(id, formato, video, pasta, antes, depois) {
  if (depois.atual === antes || depois.atual === null || depois.travado) return depois // travado: começa ao destravar (ver travarVideo)
  Promise.resolve(ganchos.get(passosDe(formato)[depois.atual]?.id)?.(id, formato, video, pasta)).catch((e) => console.error(`passo ${passosDe(formato)[depois.atual]?.id}: ${e.message}`))
  return depois
}

const lerDados = async (raiz, video) => converterEsteira(JSON.parse(await readFile(join(raiz, video, 'video.json'), 'utf8')))

function montar(id, { atual = null, alcancado = -1, travado = false, esteira: _, ...dados }, canal) {
  const lista = passosDe(dados.formato)
  const agora = atual === null ? null : rodando.get(`${canal}/${id}`)
  const passos = lista.map(({ id: passo, nome, voce }, i) => {
    if (agora?.passo === passo) return { id: passo, nome, estado: 'rodando', situacao: agora.texto }
    const estado = atual === null || i > atual ? 'parado' : i < atual ? 'feito' : voce ? 'voce' : 'fila'
    return { id: passo, nome, estado, ...(estado === 'voce' && voce) }
  })
  const etapa = atual === null ? 'ideia' : (lista[atual]?.coluna ?? 'publicado')
  return { id, ...dados, atualizado: dados.atualizado ?? dados.criado, atual, alcancado, travado, etapa, passos }
}

// Avisos do canal sobre o que o vídeo precisa e ele não tem (export opcional avisos() da montagem própria). Quem sabe perguntar ao
// canal se registra aqui; `null` = o canal não declara. O resultado fica em avisos.json, na pasta do vídeo, e o card o mostra.
let perguntarAoCanal = async () => null
export const quemAvisa = (fn) => { perguntarAoCanal = fn }
const lerAvisos = (dir) => readFile(join(dir, 'avisos.json'), 'utf8').then(JSON.parse).catch(() => [])

let vezDosAvisos = Promise.resolve() // uma avaliação por vez: a mesma novidade não entra duas vezes na Atividade
export function avaliarAvisos(id, formato, video, pasta = PASTA_CANAIS) {
  const vez = vezDosAvisos.then(async () => {
    const dir = pastaDoVideo(id, video, pasta)
    const roteiro = (nome) => readFile(join(dir, 'roteiro', nome), 'utf8').catch(() => '')
    if (!(await roteiro('roteiro.md'))) return
    const { titulo } = JSON.parse(await readFile(join(dir, 'video.json'), 'utf8'))
    const lista = await perguntarAoCanal(id, formato, pasta, { titulo, briefing: await roteiro('briefing.md') })
    if (lista === null) return
    const avisos = lista.map((a) => String(a).replace(/\s+/g, ' ').trim().slice(0, 400)).filter(Boolean)
    const antes = await lerAvisos(dir)
    if (JSON.stringify(antes) === JSON.stringify(avisos)) return
    await gravarJson(join(dir, 'avisos.json'), avisos)
    for (const a of avisos.filter((a) => !antes.includes(a))) await registrarAtividade(id, formato, video, a, 'aviso', pasta)
  }).catch((e) => console.error(`avisos ${id}/${video}: ${e.message}`)) // aviso nunca trava o roteiro nem a tela
  vezDosAvisos = vez
  return vez
}

async function lerVideo(raiz, video, canal) {
  const v = montar(video, await lerDados(raiz, video), canal)
  const avisos = await lerAvisos(join(raiz, video))
  if (avisos.length) v.avisos = avisos
  const passo = v.passos[v.atual]
  if (passo?.estado === 'voce') Object.assign(passo, await pedidos.get(passo.id)?.(join(raiz, video), v).catch(() => null))
  return v
}

export async function listarVideos(id, formato, pasta = PASTA_CANAIS) {
  await exigirCanal(id, formato, pasta)
  const videos = await Promise.all(
    (await pastasDeVideos(id, pasta))
      .filter((e) => !/^[_.]/.test(e.name) && existsSync(join(e.dir, 'video.json')))
      // Uma pasta estragada não esconde as outras.
      .map((e) => lerVideo(dirname(e.dir), e.name, id).catch((erro) => console.error(`${e.name}: ${erro.message}`))),
  )
  return videos.filter((v) => v?.formato === formato).sort((a, b) => a.criado.localeCompare(b.criado))
}

async function achar(id, formato, video, pasta) {
  const achado = (await listarVideos(id, formato, pasta)).find((v) => v.id === video)
  if (!achado) throw new ErroDeCanal('Esse vídeo não existe mais.')
  return achado
}

export const verVideo = async (id, formato, video, pasta = PASTA_CANAIS) => ({ ...(await achar(id, formato, video, pasta)), atividade: await lerAtividade(id, video, pasta) })

export async function criarVideo(id, formato, titulo, pasta = PASTA_CANAIS) {
  const raiz = raizDoFormato(await exigirCanal(id, formato, pasta), formato, pasta)
  titulo = String(titulo ?? '').replace(/\s+/g, ' ').trim()
  if (!titulo) throw new ErroDeCanal('Escreva a ideia.')
  if (titulo.length > 200) throw new ErroDeCanal('Ideia longa demais (máximo 200).')
  const video = `${apelido(titulo).slice(0, 40) || 'video'}-${randomUUID().slice(0, 8)}`
  const obra = join(raiz, `.montando-${video}`)
  await mkdir(obra, { recursive: true })
  await writeFile(join(obra, 'video.json'), JSON.stringify(converterEsteira({ titulo, formato, criado: new Date().toISOString() }), null, 2) + '\n')
  await rename(obra, join(raiz, video))
  await registrarAtividade(id, formato, video, 'Vídeo criado', 'info', pasta)
  return lerVideo(raiz, video, id)
}

// Uma escrita por vez, para um pedido não apagar o que o outro gravou.
let fila = Promise.resolve()
const emFila = (tarefa) => {
  const vez = fila.then(tarefa)
  fila = vez.catch(() => {})
  return vez
}

const alterar = (id, formato, video, pasta, mudar) =>
  emFila(async () => {
    const atual = await achar(id, formato, video, pasta)
    const mudanca = mudar(atual)
    if (mudanca) {
      const raiz = dirname(pastaDoVideo(id, atual.id, pasta))
      const arquivo = join(raiz, atual.id, 'video.json')
      const dados = { ...(await lerDados(raiz, atual.id)), ...mudanca, atualizado: new Date().toISOString() }
      await gravarJson(arquivo, dados)
    }
    return achar(id, formato, video, pasta)
  })

// Volta o card a um passo anterior sem começar nada nele (correção num vídeo pronto). Antes desse passo, o card fica onde está.
export const voltarAoPasso = (id, formato, video, passo, pasta = PASTA_CANAIS) =>
  alterar(id, formato, video, pasta, ({ atual }) => {
    const i = passosDe(formato).findIndex((p) => p.id === passo)
    if (i < 0 || atual === null || atual <= i) return null
    registrarAtividade(id, formato, video, `O card voltou para "${passosDe(formato)[i].nome}"`, 'info', pasta)
    return { atual: i, espera: null }
  })

// Arrastar no quadro: começa o vídeo ou volta para refazer. Nada do que foi feito é apagado.
export const moverVideo = async (id, formato, video, coluna, pasta = PASTA_CANAIS) => {
  let antes = null
  const depois = await alterar(id, formato, video, pasta, ({ etapa, alcancado, atual, travado }) => {
    antes = atual
    if (coluna === etapa) return null
    if (coluna === 'publicado') throw new ErroDeCanal('Para publicar, abra o vídeo e use o botão "Vídeo publicado".')
    const aviso = () => registrarAtividade(id, formato, video, `Movido para "${NOMES_DE_COLUNA[coluna]}"`, 'info', pasta)
    if (coluna === 'ideia') return aviso(), { atual: null, espera: null }
    const passo = passosDe(formato).findIndex((p) => p.coluna === coluna)
    if (passo < 0) throw new ErroDeCanal('Coluna desconhecida.')
    if (passo > Math.max(alcancado, 0)) throw new ErroDeCanal('O vídeo ainda não chegou nessa etapa.')
    aviso()
    return { atual: passo, alcancado: Math.max(alcancado, passo), espera: travado ? passo : null }
  })
  return dispararGancho(id, formato, video, pasta, antes, depois)
}

// Termina um passo e segue para o próximo, só se o vídeo ainda está nele (o roteiro aprovado leva o card para a Montagem).
export const avancarVideo = async (id, formato, video, passo, pasta = PASTA_CANAIS) => {
  const PASSOS = passosDe(formato)
  if ((await porteiros.get(passo)?.(id, formato, video, pasta)) === false) return achar(id, formato, video, pasta)
  let antes = null
  const depois = await alterar(id, formato, video, pasta, ({ atual, alcancado, travado }) => {
    antes = atual
    const i = PASSOS.findIndex((p) => p.id === passo)
    if (i < 0 || atual !== i) return null
    registrarAtividade(id, formato, video, `Passo "${PASSOS[i].nome}" concluído${PASSOS[i + 1] ? `; segue para "${PASSOS[i + 1].nome}"` : ''}`, 'ok', pasta)
    return { atual: i + 1, alcancado: Math.max(alcancado, i + 1), espera: travado ? i + 1 : null }
  })
  return dispararGancho(id, formato, video, pasta, antes, depois)
}

// Travado, o passo em andamento termina e o próximo não começa. `espera` guarda o passo que ficou por começar: destravar começa ele
// (e só ele: destravar um vídeo que não estava esperando nada não refaz nada).
export const travarVideo = async (id, formato, video, travado, pasta = PASTA_CANAIS) => {
  let esperava = false
  const depois = await alterar(id, formato, video, pasta, ({ atual, espera }) => {
    registrarAtividade(id, formato, video, travado === true ? 'Vídeo travado' : 'Vídeo destravado', 'aviso', pasta)
    if (travado === true) return { travado: true }
    esperava = Number.isInteger(espera) && espera === atual
    return { travado: false, espera: null }
  })
  return esperava ? dispararGancho(id, formato, video, pasta, null, depois) : depois
}

export const excluirVideo = (id, formato, video, pasta = PASTA_CANAIS) =>
  emFila(async () => {
    const achado = await achar(id, formato, video, pasta)
    const agora = rodando.get(`${id}/${video}`)
    if (agora) throw new ErroDeCanal(`Esse vídeo tem trabalho rodando agora (${agora.texto}). Espere terminar para excluir.`)
    const raiz = dirname(pastaDoVideo(id, achado.id, pasta))
    // Primeiro sai de cena inteira, trocando de nome; só então é apagada. Com um arquivo aberto (o vídeo tocando no navegador) a troca falha
    // e a pasta fica como estava, em vez de apagada pela metade.
    const saindo = join(raiz, `.apagando-${achado.id}`)
    await rm(saindo, { recursive: true, force: true, maxRetries: 5 })
    for (let tentativa = 1; ; tentativa++) {
      try { await rename(join(raiz, achado.id), saindo); break } catch (e) {
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e
        if (tentativa >= 12) throw new ErroDeCanal('A pasta do vídeo está em uso (algum arquivo aberto, como o vídeo tocando). Feche e tente de novo.')
        await new Promise((ok) => setTimeout(ok, 500))
      }
    }
    await rm(saindo, { recursive: true, force: true, maxRetries: 5 }).catch((e) => console.error(`${saindo}: ${e.message}`)) // o que sobrar sai ao ligar a Oficina
  })
