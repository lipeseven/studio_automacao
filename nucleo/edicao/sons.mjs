// De onde vêm os sons: o catálogo do formato, os áudios do acervo e, por último, o Freesound (freesound.mjs). Só baixa o que vai ser usado.
// - Som da internet entra no acervo e no catálogo "a confirmar": o vídeo já pode tocá-lo, e o Felipe confirma ou descarta na tela.
// - Áudio posto na pasta do acervo só serve depois de ter licença (gravação própria, CC0 ou CC BY), que fica no crédito do item.
// - Som que está no catálogo de outro formato não é oferecido a este.
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readdir, rm } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { acervoCompleto, apagarNaoAprovados, aprovarItens, definirCredito, guardarClipe, itensDoAcervo, tipoMime } from '@studio/acervo'
import { criarTranca, gravarJson, lerJson, semAcento } from '@studio/base'
import { ErroDeCanal, ler, PASTA_CANAIS, pastasDeVideos, pastaDoVideo } from '@studio/canais'
import { comTarefa } from '@studio/fila'
import { registrarAtividade } from '@studio/videos'
import { baixarPrevia, local, procurarNoFreesound, somDoFreesound, temChave } from './freesound.mjs'
import { gravarSom, instanteDoSom, lerSom, listarSons, mudarCatalogo, opcoesDeSom, registrarSom, somRenderizado, arquivoDoSom, sonsDoVideo, SONS_DE_EFEITO, tipoDaLicenca } from './som.mjs'

const LONGO = 6 // segundos: gravação maior só toca um pedaço
const AUTOMATICO = { maximo: 3, duracao: 12, nota: 0.6 } // por capítulo; duração do efeito; parte das palavras da busca que o som precisa ter

async function canalComSom(id, formato, pasta) {
  const canal = /^[a-z0-9-]+$/.test(id) ? await ler(id, pasta) : null
  if (!canal || canal.erro) throw new ErroDeCanal('Canal desconhecido.')
  if (!canal.formatos.includes(formato)) throw new ErroDeCanal('Formato desconhecido.')
  if (!opcoesDeSom(canal, formato).ligado) throw new ErroDeCanal('Este formato não tem som ligado ([som] no canal.toml).')
  return canal
}
export const buscaDeSomLigada = (opcoes, env = process.env) => opcoes.ligado && opcoes.internet && temChave(env)

const palavras = (t) => semAcento(t).split(/[^a-z0-9]+/).filter((p) => p.length > 1)
// Parte das palavras procuradas que o texto tem (0 a 1). "impacts" serve a "impact".
export function casa(procurado, texto) {
  const alvo = palavras(texto)
  const termos = palavras(procurado)
  return termos.length ? termos.filter((t) => alvo.some((a) => a.startsWith(t) || (a.length > 3 && t.startsWith(a)))).length / termos.length : 0
}
const slug = (t) => palavras(t).join('-').slice(0, 32).replace(/-+$/, '') || 'som'

// Efeito novo na cena: gravação longa entra só com o pedaço em volta do ponto forte dela.
export function recorteInicial(som) {
  if (som.duracao <= LONGO) return {}
  const de = Math.max(0, Math.round((som.ataque - 0.5) * 100) / 100)
  return { de, dura: Math.round(Math.min(4, som.duracao - de) * 100) / 100 }
}

// ---------------------------------------------------------------- acervo
const licencaDoCredito = (c) => (c ? tipoDaLicenca(c) : null)
const doItem = (i) => ({ item: i.id, nome: i.nome, duracao: i.duracao, autor: i.credito?.autor ?? '', link: i.credito?.pagina ?? i.link ?? '', licenca: i.credito?.licenca ?? '', semLicenca: !licencaDoCredito(i.credito), texto: [i.nome, i.descricao, ...(i.etiquetas ?? [])].join(' ') })
const mesmoSom = (s, i) => s.arquivo === i.arquivo || s.item === i.id || (!!s.link && s.link === i.link)

// Áudios do acervo que não estão em catálogo nenhum do canal.
async function audiosSoltos(canal, pasta) {
  const catalogos = (await Promise.all(canal.formatos.map((f) => listarSons(canal, f, pasta)))).flat()
  return (await acervoCompleto(canal.id, pasta)).filter((i) => i.tipo === 'audio' && !catalogos.some((s) => mesmoSom(s, i))).map(doItem)
}

// ---------------------------------------------------------------- busca
// Primeiro o que já existe; com `internet`, também o Freesound. Falha de rede ou falta de chave vira `aviso`, nunca erro.
export async function buscarSons(id, formato, { texto = '', tipo = 'efeito', internet = false } = {}, pasta = PASTA_CANAIS, rede = {}) {
  const canal = await canalComSom(id, formato, pasta)
  const t = String(texto).replace(/\s+/g, ' ').trim().slice(0, 100)
  const oTipo = tipo === 'musica' ? 'musica' : 'efeito'
  const doCatalogo = await listarSons(canal, formato, pasta)
  const nota = (x) => (t ? casa(t, x) : 1)
  const ordenar = (lista) => lista.filter((x) => x.nota >= 0.5).sort((a, b) => b.nota - a.nota).map(({ nota, texto, ...x }) => x)
  const catalogo = ordenar(doCatalogo.filter((s) => !s.motivo && s.tipo === oTipo).map((s) => ({ ...s, nota: nota(`${s.id} ${s.uso ?? ''} ${s.nome ?? ''}`) })))
  const acervo = ordenar((await audiosSoltos(canal, pasta)).map((s) => ({ ...s, nota: nota(s.texto) }))).slice(0, 40)
  const opcoes = opcoesDeSom(canal, formato)
  const r = { catalogo, acervo, internet: [], aviso: '', podeInternet: buscaDeSomLigada(opcoes, rede.env) }
  if (!internet) return r
  if (!opcoes.internet) return { ...r, aviso: 'A busca na internet está desligada neste formato ([som] internet no canal.toml).' }
  if (t.length < 2) return { ...r, aviso: 'Escreva o que procurar.' }
  try {
    const jaTem = new Set(doCatalogo.map((s) => s.link))
    r.internet = await comTarefa({ nome: `Som: procurando "${t}" no Freesound`, canal: id, tipo: 'busca' }, async () => (await procurarNoFreesound(t, { tipo: oTipo, ...rede })).filter((s) => !jaTem.has(s.link)))
  } catch (e) {
    r.aviso = `Não procurei no Freesound: ${e.message}.`
  }
  return r
}

// ---------------------------------------------------------------- pôr no catálogo do formato
const umPorVez = criarTranca()

async function trazerDoFreesound(canal, formato, numero, { uso, tipo }, pasta, rede) {
  const som = await somDoFreesound(numero, rede)
  const ja = (await listarSons(canal, formato, pasta)).find((s) => s.link === som.link && !s.motivo)
  if (ja) return ja
  return comTarefa({ nome: `Som: baixando "${som.nome}"`, canal: canal.id, tipo: 'download' }, async (tarefa) => {
    const chave = `${slug(uso || som.nome)}-fs${som.freesound}`
    const temp = join(rede.dir ?? local.dir, 'tmp', `${randomUUID()}${extname(new URL(som.previa).pathname) || '.ogg'}`)
    let item
    try {
      await baixarPrevia(som, temp, { ...rede, aoProgresso: (p) => tarefa.etapa('Baixando', p) })
      tarefa.etapa('Guardando no acervo')
      item = await guardarClipe(canal.id, temp, { nome: `som-${chave}${extname(temp)}`, pagina: som.link, credito: { fonte: 'Freesound', autor: som.autor, licenca: som.licenca, licencaUrl: som.licencaUrl, pagina: som.link } }, pasta)
      tarefa.etapa('Medindo o ponto forte')
      return await registrarSom(canal, formato, { id: chave, tipo, uso: uso || som.nome, arquivo: item.arquivo, item: item.id, nome: som.nome, autor: som.autor, fonte: 'Freesound', link: som.link, licenca: som.licenca, licencaUrl: som.licencaUrl, ...(item.aConfirmar && { aConfirmar: true }) }, pasta)
    } catch (e) {
      if (item?.aConfirmar) await apagarNaoAprovados(canal.id, [item.id], pasta)
      throw e
    } finally {
      await rm(temp, { force: true })
    }
  })
}

async function trazerDoAcervo(canal, formato, itemId, { uso, tipo }, pasta) {
  const [i] = await itensDoAcervo(canal.id, [itemId], pasta)
  if (!i || i.tipo !== 'audio' || i.aConfirmar) throw new ErroDeCanal('Esse áudio não está no acervo.')
  const ja = (await listarSons(canal, formato, pasta)).find((s) => mesmoSom(s, i) && !s.motivo)
  if (ja) return ja
  if (!(await audiosSoltos(canal, pasta)).some((s) => s.item === i.id)) throw new ErroDeCanal('Esse som é de outro formato do canal.')
  if (!licencaDoCredito(i.credito)) throw new ErroDeCanal('Esse áudio está sem licença: diga antes se a gravação é sua ou qual é a licença.')
  const c = i.credito
  return registrarSom(canal, formato, { id: `${slug(uso || i.nome)}-${i.id.slice(0, 6)}`, tipo, uso: uso || i.descricao || i.nome, arquivo: i.arquivo, item: i.id, nome: i.nome, autor: c.autor, fonte: c.fonte, link: c.pagina, licenca: c.licenca, licencaUrl: c.licencaUrl }, pasta)
}

// O som escolhido na busca passa a existir no catálogo do formato. `escolha`: { freesound: número } ou { item: id do acervo }.
export async function trazerSom(id, formato, { freesound, item, uso = '', tipo = 'efeito' } = {}, pasta = PASTA_CANAIS, rede = {}) {
  const canal = await canalComSom(id, formato, pasta)
  const dados = { uso: String(uso).replace(/\s+/g, ' ').trim().slice(0, 100), tipo: tipo === 'musica' ? 'musica' : 'efeito' }
  // O mesmo som pedido duas vezes (dois cliques, dois capítulos) baixa uma vez só.
  return umPorVez(`${pasta}|${id}|${formato}|${freesound ?? item}`, async () => {
    if (item) return trazerDoAcervo(canal, formato, String(item), dados, pasta)
    if (!opcoesDeSom(canal, formato).internet) throw new ErroDeCanal('A busca na internet está desligada neste formato ([som] internet no canal.toml).')
    try {
      return await trazerDoFreesound(canal, formato, freesound, dados, pasta, rede)
    } catch (e) {
      throw e instanceof ErroDeCanal ? e : new ErroDeCanal(`Não consegui trazer o som: ${e.message}.`)
    }
  })
}

// Um som do catálogo para cada tipo de efeito da tela; o que faltar é procurado no Freesound. Nunca lança: o que não deu vira aviso.
export async function sonsDosEfeitos(canal, formato, tipos, pasta = PASTA_CANAIS, rede = {}) {
  const [escolhidos, avisos] = [{}, []]
  for (const tipo of tipos) {
    const e = SONS_DE_EFEITO[tipo]
    if (!e) continue
    try {
      let som = [...(await sonsDoVideo(canal, formato, pasta)).values()].find((s) => s.id.startsWith(e.id))
      if (!som) {
        if (!buscaDeSomLigada(opcoesDeSom(canal, formato), rede.env)) throw new Error('não há no catálogo e a busca no Freesound não pode rodar')
        const achados = await comTarefa({ nome: `Som: procurando "${e.busca}" no Freesound`, canal: canal.id, tipo: 'busca' }, () => procurarNoFreesound(e.busca, { maxima: 20, ...rede }))
        let erro = new Error('o Freesound não achou nada que sirva')
        for (const a of achados.slice(0, 3)) { try { som = await trazerSom(canal.id, formato, { freesound: a.freesound, uso: e.uso }, pasta, rede); break } catch (x) { erro = x } }
        if (!som) throw erro
      }
      escolhidos[tipo] = som.id
    } catch (x) {
      avisos.push(`Som de ${e.uso} ficou de fora: ${String(x.message).replace(/\.$/, '')}`)
    }
  }
  return { escolhidos, avisos }
}

// ---------------------------------------------------------------- confirmar e descartar
async function oDoCatalogo(canal, formato, som, pasta) {
  const s = (await listarSons(canal, formato, pasta)).find((x) => x.id === som)
  if (!s) throw new ErroDeCanal('Esse som não está mais no catálogo.')
  return s
}

export async function confirmarSom(id, formato, som, { video = null } = {}, pasta = PASTA_CANAIS) {
  const canal = await canalComSom(id, formato, pasta)
  const s = await oDoCatalogo(canal, formato, som, pasta)
  if (!s.aConfirmar) return
  await aprovarItens(id, [s.item], pasta)
  await mudarCatalogo(canal, formato, (lista) => lista.map((x) => { if (x.id !== som) return x; const { aConfirmar, ...resto } = x; return resto }), pasta)
  if (video) await registrarAtividade(id, formato, video, `Som "${s.nome || s.id}" confirmado: entrou no acervo`, 'ok', pasta)
}

const semEle = (som, id) => ({ ...som, efeitos: som.efeitos.filter((e) => e.som !== id), musica: som.musica.filter((m) => m.som !== id) })

// Recusado some de vez: do catálogo, do acervo e dos som.json de todos os vídeos do formato. Só alcança o que ainda não foi confirmado.
// `ocupado(video)`: vídeo sendo montado agora, em que não se mexe.
export async function descartarSom(id, formato, som, { ocupado = () => false } = {}, pasta = PASTA_CANAIS) {
  const canal = await canalComSom(id, formato, pasta)
  const s = await oDoCatalogo(canal, formato, som, pasta)
  if (!s.aConfirmar) throw new ErroDeCanal('Esse som já foi confirmado. Para tirá-lo do acervo, use a tela Acervo.')
  const doFormato = []
  for (const e of await pastasDeVideos(id, pasta)) {
    if ((await lerJson(join(e.dir, 'video.json'), null))?.formato === formato) doFormato.push(e.name)
  }
  if (doFormato.some(ocupado)) throw new ErroDeCanal('Um rascunho deste formato está sendo feito agora: espere terminar para descartar.')
  for (const v of doFormato) {
    const dir = join(pastaDoVideo(id, v, pasta), 'edicao')
    let tirados = 0
    for (const e of await readdir(dir).catch(() => [])) {
      if (!/^cap-\d+$/.test(e)) continue
      const n = Number(e.slice(4)) - 1
      const atual = await lerSom(dir, n)
      const novo = atual && semEle(atual, som)
      const quantos = atual ? atual.efeitos.length + atual.musica.length - novo.efeitos.length - novo.musica.length : 0
      if (quantos) { await gravarSom(dir, n, novo); tirados += quantos }
      // O "desfazer" não pode trazer de volta um som que não existe. O registro do que está no vídeo (`usados`) continua valendo.
      const antes = await somRenderizado(dir, n)
      if (antes?.som) await gravarJson(join(dir, 'renderizado', `${e}.som.json`), { ...antes, som: semEle(antes.som, som) })
    }
    if (tirados) await registrarAtividade(id, formato, v, `Som "${s.nome || s.id}" descartado: saiu de ${tirados} ${tirados === 1 ? 'lugar' : 'lugares'} do vídeo e foi apagado`, 'info', pasta)
  }
  await mudarCatalogo(canal, formato, (lista) => lista.filter((x) => x.id !== som), pasta)
  const outros = (await Promise.all(canal.formatos.filter((f) => f !== formato).map((f) => listarSons(canal, f, pasta)))).flat()
  if (s.item && !outros.some((x) => x.item === s.item)) await apagarNaoAprovados(id, [s.item], pasta)
}

// ---------------------------------------------------------------- licença de um áudio do acervo
const LICENCAS = {
  propria: () => ({ fonte: 'Gravação própria', autor: '', licenca: 'própria', licencaUrl: '', pagina: '' }),
  cc0: (d) => ({ fonte: d.fonte, autor: d.autor, licenca: 'CC0 1.0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', pagina: d.link }),
  'cc-by': (d) => ({ fonte: d.fonte, autor: d.autor, licenca: `CC BY ${d.versao}`, licencaUrl: `https://creativecommons.org/licenses/by/${d.versao}/`, pagina: d.link }),
}
async function audioDoAcervo(id, item, pasta) {
  const canal = /^[a-z0-9-]+$/.test(id) ? await ler(id, pasta) : null
  if (!canal || canal.erro) throw new ErroDeCanal('Canal desconhecido.')
  const [i] = await itensDoAcervo(id, [item], pasta)
  if (!i || i.tipo !== 'audio') throw new ErroDeCanal('Esse áudio não está no acervo.')
  return { canal, i }
}

// O que se sabe da licença: do catálogo de algum formato ou do crédito do item.
export async function licencaDoAudio(id, item, pasta = PASTA_CANAIS) {
  const { canal, i } = await audioDoAcervo(id, item, pasta)
  for (const formato of canal.formatos) {
    const s = (await listarSons(canal, formato, pasta)).find((x) => mesmoSom(x, i) && tipoDaLicenca(x))
    if (s) return { tipo: tipoDaLicenca(s), licenca: s.licenca, autor: s.autor ?? '', link: s.link ?? '', catalogo: formato }
  }
  return { tipo: licencaDoCredito(i.credito), licenca: i.credito?.licenca ?? '', autor: i.credito?.autor ?? '', link: i.credito?.pagina ?? '', catalogo: null }
}

export async function informarLicenca(id, item, { tipo, autor = '', link = '', versao = '4.0' } = {}, pasta = PASTA_CANAIS) {
  await audioDoAcervo(id, item, pasta)
  if (!Object.hasOwn(LICENCAS, tipo ?? '')) throw new ErroDeCanal('Escolha a licença: gravação sua, CC0 ou CC BY. Outras não podem ser usadas.')
  const d = { autor: String(autor).replace(/\s+/g, ' ').trim().slice(0, 80), link: String(link).trim(), versao: ['2.0', '2.5', '3.0', '4.0'].includes(versao) ? versao : '4.0', fonte: '' }
  if (d.link) {
    let url = null
    try { url = new URL(d.link) } catch { /* inválido */ }
    if (!url || !/^https?:$/.test(url.protocol)) throw new ErroDeCanal('O link da página do som precisa começar com https://.')
    d.fonte = url.hostname.replace(/^www\./, '')
  }
  if (tipo === 'cc-by' && !(d.autor && d.link)) throw new ErroDeCanal('CC BY exige o autor e o link da página do som, para o crédito.')
  await definirCredito(id, item, LICENCAS[tipo](d), pasta)
  return licencaDoAudio(id, item, pasta)
}

// ---------------------------------------------------------------- arquivo, para ouvir na tela
export async function caminhoDoSom(id, formato, som, pasta = PASTA_CANAIS) {
  const canal = await canalComSom(id, formato, pasta)
  const s = (await listarSons(canal, formato, pasta)).find((x) => x.id === som)
  if (!s || /fora do acervo|incompleta/.test(s.motivo)) return null
  const caminho = join(pasta, id, 'acervo', s.arquivo)
  return existsSync(caminho) && tipoMime(caminho).startsWith('audio/') ? { caminho, tipo: tipoMime(caminho) } : null
}

// ---------------------------------------------------------------- o que o Diretor não achou no catálogo
// No som.json ele pode deixar "faltam": [{ cena, em, desvio, nivel, busca (em inglês), uso }]. Só vale na montagem; depois sai do arquivo.
export async function sonsQueFaltam(dir, n) {
  const f = (await lerJson(arquivoDoSom(dir, n), null))?.faltam
  return (Array.isArray(f) ? f : []).filter((x) => x && typeof x.busca === 'string' && palavras(x.busca).length && typeof x.cena === 'string').slice(0, AUTOMATICO.maximo)
}

// Procura cada um (acervo, depois Freesound) e põe na cena, a confirmar. Nunca lança: o que não deu vira aviso.
export async function trazerSonsQueFaltam({ canal, formato, dir, n, linha, pedidos, limite, pasta = PASTA_CANAIS, rede = {} }) {
  const [novos, avisos] = [[], []]
  for (const p of pedidos) {
    const nome = p.busca.trim().slice(0, 80)
    try {
      const ponto = Object.fromEntries(['cena', 'em', 'desvio'].filter((k) => p[k] !== undefined).map((k) => [k, p[k]]))
      const t = instanteDoSom(linha, ponto)
      if (t < 0 || t > linha.duracao) throw new Error('o instante cai fora do capítulo')
      const dados = { uso: typeof p.uso === 'string' && p.uso.trim() ? p.uso : nome, tipo: 'efeito' }
      const solto = (await audiosSoltos(canal, pasta)).find((s) => !s.semLicenca && s.duracao <= AUTOMATICO.duracao && casa(nome, s.texto) === 1)
      let som = solto ? await trazerSom(canal.id, formato, { ...dados, item: solto.item }, pasta, rede) : null
      if (!som) {
        const achados = await comTarefa({ nome: `Som: procurando "${nome}" no Freesound`, canal: canal.id, tipo: 'busca' }, () => procurarNoFreesound(nome, { maxima: AUTOMATICO.duracao, ...rede }))
        const servem = achados.filter((s) => casa(nome, [s.nome, s.descricao, ...s.etiquetas].join(' ')) >= AUTOMATICO.nota).slice(0, 2)
        if (!servem.length) throw new Error('nada no acervo nem no Freesound serve')
        let erro
        for (const s of servem) { try { som = await trazerSom(canal.id, formato, { ...dados, freesound: s.freesound }, pasta, rede); break } catch (e) { erro = e } }
        if (!som) throw erro
      }
      const atual = (await lerSom(dir, n)) ?? { efeitos: [], musica: [] }
      if (atual.efeitos.length >= limite) throw new Error('o capítulo já tem o máximo de efeitos')
      const nivel = typeof p.nivel === 'number' && p.nivel <= 0 ? p.nivel : -9
      await gravarSom(dir, n, { ...atual, efeitos: [...atual.efeitos, { ...ponto, som: som.id, nivel, ...recorteInicial(som) }] })
      novos.push(som)
    } catch (e) {
      avisos.push(`Som "${nome}" (cena ${p.cena}) ficou de fora: ${String(e.message).replace(/\.$/, '')}`)
    }
  }
  const fim = await lerSom(dir, n)
  if (fim) await gravarSom(dir, n, fim) // tira o "faltam"
  return { novos, avisos }
}
