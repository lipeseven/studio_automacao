// Ferramenta de capa em grade: um círculo por capítulo do roteiro, com a arte do acervo e o nome embaixo.
// Núcleo sem assunto: o estilo (fonte, cores, colunas) vem do [capa] do canal.toml e a arte vem do acervo do canal.
// Guardado em dados/videos/<video>/capa/: capa.json (itens e ajustes) e capa.png. A aprovação mora no estado do roteiro.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { caminhoDoItem, listarAcervo } from '@studio/acervo'
import { ErroDeCanal, ler, PASTA_CANAIS } from '@studio/canais'
import { definirCapa, verRoteiro } from '@studio/roteiro'
import { registrarAtividade, verVideo } from '@studio/videos'
import { desenharCapa } from './desenho.mjs'

const dirDe = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video, 'capa')
const lerJson = (arquivo, padrao) => readFile(arquivo, 'utf8').then((t) => JSON.parse(t)).catch(() => padrao)
const gravarJson = (arquivo, dados) => writeFile(arquivo, JSON.stringify(dados, null, 2) + '\n')

const trancas = new Map()
const comTranca = (chave, tarefa) => {
  const vez = (trancas.get(chave) ?? Promise.resolve()).then(tarefa)
  trancas.set(chave, vez.catch(() => {}))
  return vez
}

// Títulos dos capítulos: parágrafo de uma linha só, curto e sem pontuação de frase, seguido de texto.
export function capitulosDoTexto(texto) {
  const paragrafos = String(texto).replace(/\r\n/g, '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const nomes = []
  paragrafos.forEach((p, i) => {
    if (i === paragrafos.length - 1) return
    if (p.includes('\n') || p.length > 60) return
    if (/[.!…,;:]$/.test(p)) return
    if (!/^[\p{Lu}\d]/u.test(p)) return
    nomes.push(p.replace(/^#+\s*/, ''))
  })
  return nomes
}

const sem = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const RUINS = new Set(['pagina branca', 'com texto', 'meme', 'reacao', 'print de site', 'documento', 'logo', 'carta', 'icone', 'emblema', 'simbolo', 'recorte sem fundo'])
const BONS = new Set(['close', 'retrato'])

// Dá nota às imagens do acervo para ficar com a melhor para o nome: etiqueta exata, rosto/close, sem texto, boa resolução.
function nota(item, nome) {
  if (item.tipo !== 'imagem') return -99
  const etiquetas = (item.etiquetas ?? []).map(sem)
  let n = (item.nota ?? 0) * 10
  if (etiquetas.includes(sem(nome))) n += 5
  for (const t of etiquetas) {
    if (BONS.has(t)) n += 2
    if (RUINS.has(t)) n -= 5
    if (t === 'sem texto') n += 1
    if (t === 'personagem' || t === 'ilustracao') n += 0.5
  }
  const proporcao = (item.largura ?? 1) / (item.altura ?? 1)
  if (proporcao > 0.7 && proporcao < 1.8) n += 0.5
  n += Math.min(((item.largura ?? 0) * (item.altura ?? 0)) / 2_000_000, 1.5)
  return n
}

async function escolherArte(id, nome, usados, pasta) {
  const { itens } = await listarAcervo(id, { texto: nome, tipo: 'imagem', limite: 60 }, pasta)
  const ordem = itens.map((i) => ({ i, n: nota(i, nome) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)
  const livre = ordem.find((x) => !usados.has(x.i.id)) ?? ordem[0]
  return livre?.i.id ?? null
}

async function renderizar(id, dir, itens, pasta) {
  const canal = await ler(id, pasta)
  const estilo = canal.capa ?? {}
  const prontos = await Promise.all(itens.map(async (it) => ({ ...it, arquivo: it.item ? (await caminhoDoItem(id, it.item, 'arquivo', pasta))?.caminho ?? null : null })))
  const png = await desenharCapa(prontos, {
    largura: estilo.largura, altura: estilo.altura, fundo: estilo.fundo, corBorda: estilo.cor_borda, corTexto: estilo.cor_texto,
    borda: estilo.borda, maxColunas: estilo.max_colunas, fonte: estilo.fonte,
  })
  await writeFile(join(dir, 'capa.png'), png)
}

const ajustes = (it) => ({ nome: it.nome, item: it.item ?? null, zoom: it.zoom ?? 1, x: it.x ?? null, y: it.y ?? null, manual: !!it.manual, extra: !!it.extra })

// Ver (e manter em dia) a capa do vídeo: acompanha os capítulos do roteiro, guardando o que o Felipe já escolheu.
export async function verCapa(id, formato, video, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
  const roteiro = await verRoteiro(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  if (!roteiro.texto) return { disponivel: false, motivo: 'A capa nasce do roteiro: envie ou gere o roteiro primeiro.', itens: [], aprovada: false }
  return comTranca(dir, async () => {
    await mkdir(dir, { recursive: true })
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    const guardados = new Map(dados.itens.map((i) => [sem(i.nome), i]))
    const nomes = capitulosDoTexto(roteiro.texto)
    const lista = nomes.map((n) => guardados.get(sem(n)) ?? { nome: n })
    for (const extra of dados.itens.filter((i) => i.extra && !nomes.some((n) => sem(n) === sem(i.nome)))) lista.push(extra)
    let mudou = JSON.stringify(lista.map((i) => i.nome)) !== JSON.stringify(dados.itens.map((i) => i.nome))
    const usados = new Set(lista.map((i) => i.item).filter(Boolean))
    for (const it of lista) {
      if (it.item === undefined) {
        it.item = await escolherArte(id, it.nome, usados, pasta)
        if (it.item) usados.add(it.item)
        mudou = true
      }
    }
    const existe = await stat(join(dir, 'capa.png')).then(() => true).catch(() => false)
    if (mudou || !existe) {
      await gravarJson(join(dir, 'capa.json'), { itens: lista.map(ajustes) })
      if (lista.length) await renderizar(id, dir, lista, pasta)
      if (mudou && dados.itens.length && roteiro.capa === 'aprovada') {
        await definirCapa(id, formato, video, 'pendente', pasta)
        await registrarAtividade(id, formato, video, 'Capa voltou a pendente: os capítulos do roteiro mudaram', 'aviso', pasta)
      } else if (mudou && lista.length) {
        await registrarAtividade(id, formato, video, `Capa montada com ${lista.length} ${lista.length === 1 ? 'item' : 'itens'}`, 'ok', pasta)
      }
    }
    const feita = await stat(join(dir, 'capa.png')).catch(() => null)
    const situacao = (await verRoteiro(id, formato, video, pasta)).capa
    return { disponivel: true, itens: lista.map(ajustes), aprovada: situacao === 'aprovada', versao: feita ? Math.round(feita.mtimeMs) : 0, tem: !!feita && lista.length > 0 }
  })
}

// Muda o item N: trocar a arte do acervo, ajustar zoom e posição, ou voltar à escolha automática.
export async function editarCapa(id, formato, video, n, mudanca, pasta = PASTA_CANAIS) {
  await verCapa(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    const it = dados.itens[n]
    if (!it) throw new ErroDeCanal('Esse item da capa não existe.')
    if (mudanca.automatico) {
      const usados = new Set(dados.itens.filter((_, i) => i !== n).map((i) => i.item).filter(Boolean))
      Object.assign(it, { item: await escolherArte(id, it.nome, usados, pasta), zoom: 1, x: null, y: null, manual: false })
    } else {
      if (mudanca.item !== undefined) {
        if (mudanca.item && !(await caminhoDoItem(id, mudanca.item, 'arquivo', pasta))) throw new ErroDeCanal('Essa imagem não está mais no acervo.')
        Object.assign(it, { item: mudanca.item || null, zoom: 1, x: null, y: null })
      }
      if (mudanca.zoom !== undefined) it.zoom = Math.min(Math.max(Number(mudanca.zoom) || 1, 1), 4)
      if (mudanca.x !== undefined) it.x = mudanca.x == null ? null : Math.min(Math.max(Number(mudanca.x), 0), 1)
      if (mudanca.y !== undefined) it.y = mudanca.y == null ? null : Math.min(Math.max(Number(mudanca.y), 0), 1)
      it.manual = true
    }
    await gravarJson(join(dir, 'capa.json'), dados)
    await renderizar(id, dir, dados.itens, pasta)
  })
  const roteiro = await verRoteiro(id, formato, video, pasta)
  if (roteiro.capa === 'aprovada') await definirCapa(id, formato, video, 'pendente', pasta)
  if (!mudanca.vivo) await registrarAtividade(id, formato, video, `Capa: item ${n + 1} ajustado`, 'info', pasta) // arrastar no editor manda muitos pedidos; só o último entra no diário
  return verCapa(id, formato, video, pasta)
}

// Acrescenta (ou tira) um item à mão, para o que o roteiro não nomeia como capítulo.
export async function mudarItensDaCapa(id, formato, video, { adicionar, remover }, pasta = PASTA_CANAIS) {
  await verCapa(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    if (adicionar) {
      const nome = String(adicionar).trim().slice(0, 60)
      if (!nome) throw new ErroDeCanal('Dê um nome ao item.')
      dados.itens.push({ nome, item: await escolherArte(id, nome, new Set(dados.itens.map((i) => i.item)), pasta), zoom: 1, x: null, y: null, manual: false, extra: true })
    }
    if (remover != null) {
      if (!dados.itens[remover]) throw new ErroDeCanal('Esse item da capa não existe.')
      if (!dados.itens[remover].extra) throw new ErroDeCanal('Só dá para tirar um item acrescentado à mão. Os outros vêm dos capítulos do roteiro.')
      dados.itens.splice(remover, 1)
    }
    await gravarJson(join(dir, 'capa.json'), dados)
    if (dados.itens.length) await renderizar(id, dir, dados.itens, pasta)
  })
  await definirCapa(id, formato, video, 'pendente', pasta)
  return verCapa(id, formato, video, pasta)
}

export async function aprovarCapa(id, formato, video, aprovar = true, pasta = PASTA_CANAIS) {
  const capa = await verCapa(id, formato, video, pasta)
  if (!capa.disponivel || !capa.tem) throw new ErroDeCanal('Ainda não há capa para aprovar.')
  await definirCapa(id, formato, video, aprovar ? 'aprovada' : 'pendente', pasta)
  await registrarAtividade(id, formato, video, aprovar ? 'Capa aprovada' : 'Aprovação da capa desfeita', aprovar ? 'ok' : 'info', pasta)
  return verCapa(id, formato, video, pasta)
}

export async function imagemDaCapa(id, video, pasta = PASTA_CANAIS) {
  return join(dirDe(id, video, pasta), 'capa.png')
}
