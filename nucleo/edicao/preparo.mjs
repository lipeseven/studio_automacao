// Preparo pedido pelo botão do aviso do canal (prepararAviso da montagem própria): roda em segundo plano, um por chave, e o andamento fica
// em dados/preparos/<chave>.json, ao lado dos vídeos do formato. O núcleo não sabe o que está sendo preparado.
import { existsSync } from 'node:fs'
import { mkdir, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gravarJson, lerJson } from '@studio/base'
import { exigirCanal, PASTA_CANAIS, raizDoFormato } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, enfileirar, travaAbandonada } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { avaliarAvisos, listarVideos, registrarAtividade } from '@studio/videos'

const raizDe = async (id, formato, pasta) => raizDoFormato(await exigirCanal(id, formato, pasta), formato, pasta, 'preparos')
const rodando = new Map() // caminho do arquivo de estado -> { estado, fim }
const FECHOU = 'A Oficina fechou no meio do preparo. Aperte o botão para continuar de onde parou.'
const MOSTRAR_PRONTO = 30 * 60_000

// Outra janela da Oficina pode estar preparando a mesma coisa: a trava é um arquivo, renovado enquanto o dono vive (como na fila).
async function pegarTrava(arquivo) {
  for (let n = 0; n < 2; n++) {
    try {
      await writeFile(arquivo, `${process.pid} vivo`, { flag: 'wx' })
      const relogio = setInterval(() => { const d = new Date(); utimes(arquivo, d, d).catch(() => {}) }, 10_000)
      relogio.unref()
      return () => { clearInterval(relogio); return rm(arquivo, { force: true }) }
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
    if (!(await travaAbandonada(arquivo))) return null
    await rm(arquivo, { force: true })
  }
  return null
}

// Devolve { situacao: 'comecou' | 'andando' | 'outra-janela', fim } na hora; `fim` é a promessa do trabalho.
export async function comecarPreparo({ id, formato, videos, pasta, mod, chave, nome, meios = {} }) {
  if (!/^[a-z0-9_-]+$/.test(chave)) throw new Error('Preparo com nome inválido.')
  const raiz = await raizDe(id, formato, pasta)
  const arquivo = join(raiz, `${chave}.json`)
  const ja = rodando.get(arquivo)
  if (ja) {
    for (const v of videos) if (!ja.estado.videos.includes(v)) ja.estado.videos.push(v)
    await gravarJson(arquivo, ja.estado)
    return { situacao: 'andando', fim: ja.fim }
  }
  // Reservado sem nenhuma espera desde a consulta acima: dois cliques seguidos não começam dois.
  const estado = { chave, nome, videos: [...videos], estado: 'rodando', etapa: 'Começando', pct: 0, inicio: new Date().toISOString(), fim: null, texto: '', erro: '' }
  const item = { estado, fim: null }
  rodando.set(arquivo, item)
  let soltar
  try {
    await mkdir(raiz, { recursive: true })
    soltar = await pegarTrava(`${arquivo}.trava`)
    if (soltar) await gravarJson(arquivo, estado)
  } catch (e) {
    rodando.delete(arquivo)
    await soltar?.()
    throw e
  }
  if (!soltar) { rodando.delete(arquivo); return { situacao: 'outra-janela', fim: null } }
  item.fim = trabalhar({ id, formato, pasta, mod, chave, nome, meios, estado, arquivo })
    .finally(async () => { await soltar(); rodando.delete(arquivo) })
    .catch((e) => console.error(`preparo ${id}/${chave}: ${e.message}`))
  return { situacao: 'comecou', fim: item.fim }
}

async function trabalhar({ id, formato, pasta, mod, chave, nome, meios, estado, arquivo }) {
  const tarefa = (meios.acompanhar ?? acompanhar)({ nome, canal: id, tipo: 'preparo' })
  const contar = async (texto, tipo) => { for (const v of estado.videos) await registrarAtividade(id, formato, v, texto, tipo, pasta) }
  const passo = async (texto, pct) => {
    Object.assign(estado, { etapa: String(texto), ...(Number.isFinite(pct) && { pct: Math.round(pct) }) })
    tarefa.etapa(estado.etapa, estado.pct)
    await gravarJson(arquivo, estado)
  }
  // Trabalho pesado entra na fila única, um por vez, com a memória conferida.
  const pesado = meios.pesado ? (n, fazer) => meios.pesado(n, () => fazer(passo)) : async (n, fazer) => {
    await passo('Esperando a vez na Fila')
    return enfileirar(async (fila) => {
      await esperarMemoria((t) => { fila.etapa(t, null); void passo(t) })
      return fazer(async (t, pct) => { fila.etapa(t, pct); await passo(t, pct) })
    }, { nome: `${n}: ${nome}`, canal: id, tipo: 'preparo' })
  }
  const pedir = (pedido, opcoes) => (meios.pedir ?? pedirAoClaude)(pedido, { ...opcoes, aoEsperar: (volta) => passo(`Cota do Claude esgotada: retomo sozinho às ${volta}`) })
  try {
    await contar(`${nome}: começou`, 'info')
    const r = await mod.prepararAviso({ chave, passo, pesado, pedir })
    Object.assign(estado, { estado: 'pronto', etapa: '', pct: 100, texto: String(r?.texto ?? 'Pronto.').slice(0, 400) })
    tarefa.fim()
  } catch (e) {
    Object.assign(estado, { estado: 'erro', etapa: '', erro: String(e.message).replace(/\s+/g, ' ').slice(0, 600) })
    tarefa.fim(e.message)
  }
  estado.fim = new Date().toISOString()
  await gravarJson(arquivo, estado)
  await contar(`${nome}: ${estado.erro || estado.texto}`, estado.erro ? 'erro' : 'ok')
  // O que ficou pronto serve a todos os cards do formato: o aviso some de cada um.
  if (!estado.erro) for (const v of await listarVideos(id, formato, pasta)) await avaliarAvisos(id, formato, v.id, pasta)
}

// Estados guardados; o que diz "rodando" sem ninguém trabalhando nele parou no meio (a Oficina fechou).
async function lerPreparos(id, formato, pasta) {
  const raiz = await raizDe(id, formato, pasta)
  const nomes = (await readdir(raiz).catch(() => [])).filter((n) => n.endsWith('.json'))
  return (await Promise.all(nomes.map(async (n) => {
    const arquivo = join(raiz, n)
    if (rodando.has(arquivo)) return rodando.get(arquivo).estado
    const e = await lerJson(arquivo, null)
    if (!e || e.estado !== 'rodando') return e
    const trava = `${arquivo}.trava`
    return existsSync(trava) && !(await travaAbandonada(trava)) ? e : { ...e, estado: 'erro', parado: true, erro: FECHOU }
  }))).filter(Boolean)
}

// Põe em cada vídeo o preparo dele, para o card e a tela do vídeo: o que roda, o que falhou ou o que acabou há pouco.
export async function comPreparos(id, formato, videos, pasta = PASTA_CANAIS) {
  const todos = (await lerPreparos(id, formato, pasta)).sort((a, b) => b.inicio.localeCompare(a.inicio))
  return videos.map((v) => {
    const p = todos.find((x) => x.videos.includes(v.id))
    if (!p || (p.estado === 'pronto' && Date.now() - Date.parse(p.fim) > MOSTRAR_PRONTO) || (p.estado === 'erro' && !v.avisos?.length)) return v
    const { nome, estado, etapa, pct, inicio, fim, texto, erro } = p
    return { ...v, preparo: { nome, estado, etapa, pct, inicio, fim, texto, erro } }
  })
}

export const preparosParados = async (id, formato, pasta) => (await lerPreparos(id, formato, pasta)).filter((e) => e.parado)
