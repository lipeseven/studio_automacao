// Acervo do canal: imagens e vídeos em canais/<id>/acervo/, indexados em .indice.json.
// Entra por envio na tela, por link ou por arquivo colocado direto na pasta; todo item ganha medidas,
// miniatura e etiquetas, e a imagem repetida em qualidade pior é recusada e apagada. Não sabe nada do assunto do canal.
import { createWriteStream } from 'node:fs'
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join, relative, sep } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { criarTranca, trocar } from '@studio/base'
import { ErroDeCanal, ler, listar as listarCanais, PASTA_CANAIS } from '@studio/canais'
import { buscar, contarEtiquetas, norm } from './busca.mjs'
import { acompanhar, enfileirar } from '@studio/fila'
import { cortesDe, descreverTrechos, folhasDe, segmentar } from './trechos.mjs'
import { canonica, pedirEtiquetas, vocabularioDe } from './etiquetar.mjs'
import { assinatura, AUDIOS, gifAnimado, hashDe, IMAGENS, medir, mesmaImagem, miniatura, temTransparencia, tipoDe, VIDEOS } from './midia.mjs'
import { baixarInteiro } from './ytdlp.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const LOTE = 8
const TAMANHO_MAXIMO = 8 * 1024 ** 3 // um vídeo grande ainda cabe; passou disso, é engano

async function canalDe(id, pasta) {
  const canal = /^[a-z0-9-]+$/.test(id) ? await ler(id, pasta) : null
  if (!canal || canal.erro) throw new ErroDeCanal('Canal desconhecido.')
  return { canal, raiz: join(pasta, id, 'acervo') }
}

const exclusivo = criarTranca()

async function lerIndice(raiz) {
  try {
    const d = JSON.parse(await readFile(join(raiz, '.indice.json'), 'utf8'))
    return { versao: d.versao ?? 0, itens: Array.isArray(d.itens) ? d.itens : [] }
  } catch {
    return { versao: 0, itens: [] }
  }
}

async function gravarIndice(raiz, indice) {
  indice.versao++
  await mkdir(raiz, { recursive: true })
  await writeFile(join(raiz, '.indice.json.novo'), JSON.stringify(indice))
  await trocar(join(raiz, '.indice.json.novo'), join(raiz, '.indice.json'))
}

const lerOrigens = (raiz) =>
  readFile(join(raiz, '.origens.json'), 'utf8')
    .then((t) => JSON.parse(t))
    .catch(() => ({}))

const cacheDe = (raiz) => join(raiz, '.cache')
const pixels = (i) => (i.largura ?? 0) * (i.altura ?? 0)
const publico = ({ hash, dhash, cor, ...resto }) => resto

async function limparCache(raiz, id) {
  for (const sufixo of ['', '_a', '_c']) await rm(join(cacheDe(raiz), 'min', `${id}${sufixo}.jpg`), { force: true })
}

// Repetida de qualidade pior é recusada: o arquivo some de vez (não ocupa disco nem vai para a lixeira).
async function recusar(raiz, rel) {
  try {
    await rm(join(raiz, rel), { force: true })
  } catch (e) {
    console.error(`recusar ${rel}: ${e.message}`)
  }
}

async function paraALixeira(raiz, rel) {
  const destino = join(raiz, 'lixeira', `${new Date().toISOString().replace(/[:.]/g, '-')}_${basename(rel)}`)
  try {
    await mkdir(join(raiz, 'lixeira'), { recursive: true })
    await trocar(join(raiz, rel), destino)
  } catch (e) {
    console.error(`lixeira ${rel}: ${e.message}`)
  }
}

// ---------------------------------------------------------------- indexação
// A pasta de modelos 3D ([direcao] modelos3d, do canal ou de um formato) não é acervo: as texturas soltas dela não viram imagem.
const pastasDeModelos = (canal) => new Set([canal.direcao, ...(canal.formatos ?? []).map((f) => canal.direcao?.[f])]
  .map((d) => String(d?.modelos3d ?? '').replace(/\\/g, '/').replace(/^(\.?\/)+|\/+$/g, '').toLowerCase())
  .filter(Boolean))

async function varrer(raiz, fora, sub = '') {
  const achados = []
  for (const e of await readdir(join(raiz, sub), { withFileTypes: true }).catch(() => [])) {
    if (e.name.startsWith('.') || (sub === '' && e.name === 'lixeira')) continue
    const rel = sub ? `${sub}/${e.name}` : e.name
    if (e.isDirectory() && fora.has(rel.toLowerCase())) continue
    if (e.isDirectory()) achados.push(...(await varrer(raiz, fora, rel)))
    else if (tipoDe(e.name)) {
      const info = await stat(join(raiz, rel)).catch(() => null)
      if (info) achados.push({ rel, bytes: info.size, mtimeMs: info.mtimeMs })
    }
  }
  return achados
}

const origemDe = (rel) => (rel.startsWith('baixados/') ? 'baixado' : rel.startsWith('enviados/') ? 'enviado' : 'manual')

async function analisar(raiz, { rel, bytes }, origens) {
  const abs = join(raiz, rel)
  const tipo = tipoDe(rel)
  const [medidas, hash] = await Promise.all([medir(abs), hashDe(abs)])
  const id = hash.slice(0, 12)
  const item = {
    id, arquivo: rel, nome: basename(rel, extname(rel)), tipo, ...medidas, ...(tipo === 'imagem' && { duracao: null }), ...(tipo === 'audio' && { largura: null, altura: null }), bytes, hash,
    origem: origemDe(rel), ...(origens[rel] && { link: origens[rel] }),
    entrada: new Date().toISOString(), etiquetas: [], descricao: '',
    etiquetado: tipo === 'audio' ? 'auto' : null, // o Claude não ouve: áudio é etiquetado à mão
  }
  if (tipo === 'imagem') Object.assign(item, await assinatura(abs))
  await mkdir(join(cacheDe(raiz), 'min'), { recursive: true })
  await miniatura(abs, join(cacheDe(raiz), 'min', `${id}.jpg`), { tipo, duracao: medidas.duracao })
  if (tipo === 'video') {
    // quadros extras só para o Claude olhar na etiquetagem
    await miniatura(abs, join(cacheDe(raiz), 'min', `${id}_a.jpg`), { tipo, duracao: medidas.duracao, momento: 0.12 }).catch(() => {})
    await miniatura(abs, join(cacheDe(raiz), 'min', `${id}_c.jpg`), { tipo, duracao: medidas.duracao, momento: 0.7 }).catch(() => {})
  }
  return item
}

// Põe o item novo no índice; se for a mesma imagem de outro item, fica só a melhor e a outra é recusada e apagada.
async function juntar(raiz, indice, novo, resumo, marcar) {
  let par = indice.itens.find((i) => i.hash === novo.hash)
  // Item indexado antes de a transparência ser anotada: confere no arquivo, só quando a imagem bate.
  if (!par && novo.tipo === 'imagem') for (const i of indice.itens) {
    if (i.tipo !== 'imagem' || !mesmaImagem(i, novo)) continue
    i.alfa ??= await temTransparencia(join(raiz, i.arquivo))
    if (i.alfa === novo.alfa) { par = i; break }
  }
  if (!par) {
    indice.itens.push(novo)
    resumo.novos++
    marcar(novo.arquivo, { situacao: 'novo' })
    return
  }
  resumo.repetidas++
  const exata = par.hash === novo.hash
  if (novo.origem !== 'baixado') par.aConfirmar = false // o Felipe pôs a mesma imagem: aprovada
  const novoVence = !(novo.aConfirmar && !par.aConfirmar) && !exata && (pixels(novo) > pixels(par) || (pixels(novo) === pixels(par) && novo.bytes > par.bytes))
  if (novoVence) {
    marcar(novo.arquivo, { situacao: 'novo', nota: `Substituiu "${par.nome}", que tinha qualidade menor.` })
    marcar(par.arquivo, { situacao: 'repetida', nota: `Trocada por "${novo.nome}", de qualidade melhor.` })
    await recusar(raiz, par.arquivo)
    await limparCache(raiz, par.id)
    indice.itens = indice.itens.filter((i) => i !== par)
    indice.itens.push({
      ...novo,
      etiquetas: [...new Set([...par.etiquetas, ...novo.etiquetas])],
      descricao: par.descricao || novo.descricao,
      etiquetado: par.etiquetado,
      entrada: par.entrada,
      link: novo.link ?? par.link,
    })
  } else {
    marcar(novo.arquivo, { situacao: 'repetida', item: par.id, nota: exata ? `Idêntica a "${par.nome}", que já está no acervo.` : `Já existe "${par.nome}" com qualidade igual ou melhor.` })
    await recusar(raiz, novo.arquivo)
    if (!exata) await limparCache(raiz, novo.id)
    if (novo.link && !par.link) par.link = novo.link
    if (novo.credito && !par.credito) par.credito = novo.credito
  }
}

async function emParalelo(lista, quantos, tarefa) {
  const fila = [...lista]
  await Promise.all(Array.from({ length: Math.min(quantos, fila.length) }, async () => {
    for (let item = fila.shift(); item; item = fila.shift()) await tarefa(item)
  }))
}

async function sincronizar(raiz, canal, id, estado) {
  const arquivos = await varrer(raiz, pastasDeModelos(canal))
  const indice = await lerIndice(raiz)
  const noDisco = new Set(arquivos.map((a) => a.rel))
  const conhecidos = new Set(indice.itens.map((i) => i.arquivo))
  const sumiram = indice.itens.filter((i) => !noDisco.has(i.arquivo))
  // Arquivo recém-escrito pode ainda estar sendo copiado: espera assentar.
  const novos = arquivos.filter((a) => !conhecidos.has(a.rel) && !estado.defeituosos.has(a.rel) && (estado.prontos.has(a.rel) || Date.now() - a.mtimeMs > 4000))
  if (!novos.length && !sumiram.length) return
  estado.fase = 'indexando'
  estado.feitos = 0
  estado.total = novos.length
  const origens = await lerOrigens(raiz)
  const marcar = (rel, dados) => {
    estado.recentes.set(rel, { ...dados, em: Date.now() })
    if (estado.recentes.size > 3000) estado.recentes.delete(estado.recentes.keys().next().value)
  }
  for (const a of novos) marcar(a.rel, { situacao: 'lendo' })
  const analisados = []
  const tarefa = acompanhar({ nome: `Acervo: lendo ${novos.length} arquivo(s) novo(s)`, canal: id, tipo: 'acervo' })
  await emParalelo(novos, 3, async (a) => {
    try {
      const lido = await analisar(raiz, a, origens)
      if (estado.daInternet.delete(a.rel)) lido.aConfirmar = true
      if (estado.creditos.has(a.rel)) lido.credito = estado.creditos.get(a.rel)
      estado.creditos.delete(a.rel)
      analisados.push(lido)
    } catch (e) {
      console.error(`acervo ${a.rel}: ${e.message}`)
      estado.defeituosos.add(a.rel) // arquivo que não abre não trava as próximas rodadas
      estado.aviso = `Não consegui ler "${basename(a.rel)}": ${e.message}`
      marcar(a.rel, { situacao: 'erro', nota: `Não consegui ler o arquivo (${e.message}).` })
    }
    estado.feitos++
    tarefa.etapa(`${estado.feitos}/${novos.length}`, Math.round((estado.feitos / Math.max(novos.length, 1)) * 100))
  })
  tarefa.fim()
  const resumo = { novos: 0, repetidas: 0 }
  await exclusivo(raiz, async () => {
    const atual = await lerIndice(raiz)
    const sumidos = new Set(sumiram.map((s) => s.arquivo))
    // Renomeado ou mudado de pasta (mesmo conteúdo): é o mesmo item. Mantém etiquetas e a miniatura, que tem o mesmo nome (o id vem do conteúdo).
    for (const novo of analisados) {
      const velho = atual.itens.find((i) => sumidos.has(i.arquivo) && i.hash === novo.hash)
      if (!velho) continue
      for (const k of ['etiquetas', 'descricao', 'etiquetado', 'tentativas', 'entrada', 'link', 'credito', 'aConfirmar', 'trechos', 'trechosTentativas']) if (velho[k] !== undefined) novo[k] = velho[k]
    }
    const voltaram = new Set(analisados.map((n) => n.id))
    for (const s of sumiram) if (!voltaram.has(s.id)) await limparCache(raiz, s.id)
    atual.itens = atual.itens.filter((i) => !sumidos.has(i.arquivo))
    for (const novo of analisados.sort((a, b) => a.arquivo.localeCompare(b.arquivo))) await juntar(raiz, atual, novo, resumo, marcar)
    await gravarIndice(raiz, atual)
  })
  if (resumo.novos || resumo.repetidas) {
    // Rodadas seguidas (até 2 min entre elas) são o mesmo envio: o resumo soma em vez de mostrar só a última.
    const antes = estado.ultimo && Date.now() - Date.parse(estado.ultimo.quando) < 120_000 ? estado.ultimo : null
    estado.ultimo = { novos: resumo.novos + (antes?.novos ?? 0), repetidas: resumo.repetidas + (antes?.repetidas ?? 0), quando: new Date().toISOString() }
  }
}

// ---------------------------------------------------------------- etiquetagem
async function etiquetarPendentes(raiz, canal, id, estado) {
  const vocabulario = vocabularioDe(canal)
  if (!Object.keys(vocabulario).length) return
  if (estado.falhouEm && Date.now() - estado.falhouEm < 10 * 60_000) return
  for (;;) {
    if (estado.deNovo) return // chegou arquivo novo: indexa primeiro, depois volta a etiquetar
    const indice = await lerIndice(raiz)
    const pendentes = indice.itens.filter((i) => !i.etiquetado && !i.aConfirmar)
    if (!pendentes.length) return
    estado.fase = 'etiquetando'
    estado.total = pendentes.length
    estado.feitos = 0
    const lote = pendentes.slice(0, LOTE)
    let resultado
    const tarefa = acompanhar({ nome: `Acervo: etiquetando ${lote.length} imagem(ns) (restam ${pendentes.length})`, canal: id, tipo: 'acervo' })
    try {
      resultado = await pedirEtiquetas({ canal, vocabulario, itens: lote, cache: `canais/${id}/acervo/.cache` })
      tarefa.fim()
    } catch (e) {
      tarefa.fim(e.message)
      console.error(`etiquetar: ${e.message}`)
      estado.falhouEm = Date.now()
      estado.aviso = `A etiquetagem falhou (${e.message}). Tento de novo em alguns minutos.`
      return
    }
    await exclusivo(raiz, async () => {
      const atual = await lerIndice(raiz)
      for (const item of lote) {
        const vivo = atual.itens.find((i) => i.id === item.id)
        if (!vivo || vivo.etiquetado) continue // sumiu ou o Felipe já mexeu
        const r = resultado.get(item.id)
        vivo.tentativas = (vivo.tentativas ?? 0) + 1
        if (r) Object.assign(vivo, { etiquetas: r.etiquetas, descricao: r.descricao, etiquetado: 'auto' })
        else if (vivo.tentativas >= 2) vivo.etiquetado = 'auto' // o Claude não devolveu duas vezes: segue sem etiqueta
      }
      await gravarIndice(raiz, atual)
    })
  }
}

// ---------------------------------------------------------------- trechos dos vídeos (uma vez por vídeo)
// Roda à parte da indexação: o ffmpeg espera a fila pesada, e arquivo novo não pode ficar parado atrás disso.
const faltaAnalisar = (i) => i.tipo === 'video' && !i.aConfirmar && i.etiquetado && !i.trechos && (i.trechosTentativas ?? 0) < 2

async function analisarVideos(raiz, canal, id, estado) {
  const vocabulario = vocabularioDe(canal)
  if (!Object.keys(vocabulario).length) return
  for (;;) {
    const pendentes = (await lerIndice(raiz)).itens.filter(faltaAnalisar)
    if (!pendentes.length) return
    const item = pendentes[0]
    const pastaRel = `canais/${id}/acervo/.cache/trechos-${item.id}`
    const nome = `Acervo: momentos de "${item.nome}" (faltam ${pendentes.length} vídeo(s))`
    let trechos = null
    let erro = null
    try {
      const { pedacos, folhas } = await enfileirar(async (t) => {
        const arquivo = join(raiz, item.arquivo)
        t.etapa('Achando os cortes de cena')
        const pedacos = segmentar(await cortesDe(arquivo), item.duracao)
        t.etapa(`Tirando um quadro de ${pedacos.length} trecho(s)`)
        return { pedacos, folhas: await folhasDe(arquivo, pedacos, pastaRel) }
      }, { nome, canal: id, tipo: 'acervo' })
      const tarefa = acompanhar({ nome, canal: id, tipo: 'acervo' })
      tarefa.etapa(`O Claude está descrevendo ${pedacos.length} trecho(s)`)
      try {
        trechos = await descreverTrechos({ canal, vocabulario, item, trechos: pedacos, folhas, pastaRel })
        tarefa.fim()
      } catch (e) {
        tarefa.fim(e.message)
        throw e
      }
    } catch (e) {
      erro = e
      console.error(`trechos ${item.arquivo}: ${e.message}`)
    } finally {
      await rm(join(RAIZ, pastaRel), { recursive: true, force: true }).catch(() => {})
    }
    await exclusivo(raiz, async () => {
      const atual = await lerIndice(raiz)
      const vivo = atual.itens.find((i) => i.id === item.id)
      if (!vivo) return
      if (trechos) vivo.trechos = trechos
      else vivo.trechosTentativas = (vivo.trechosTentativas ?? 0) + 1
      await gravarIndice(raiz, atual)
    })
    if (erro) { estado.aviso = `Não consegui analisar os momentos de "${item.nome}" (${erro.message}). Tento de novo mais tarde.`; return } // cota ou falha: não insiste agora
  }
}

// ---------------------------------------------------------------- andamento
const estados = new Map()
const estadoDe = (raiz) => {
  if (!estados.has(raiz)) estados.set(raiz, { fase: 'ocioso', feitos: 0, total: 0, aviso: '', ultimo: null, baixando: 0, falhas: [], defeituosos: new Set(), prontos: new Set(), recentes: new Map(), falhasTotal: 0, rodando: null, daInternet: new Set(), creditos: new Map(), deNovo: false, checadoEm: 0, falhouEm: 0 })
  return estados.get(raiz)
}

function agendar(raiz, canal, id, { forcar = false } = {}) {
  const estado = estadoDe(raiz)
  if (!forcar && Date.now() - estado.checadoEm < 5000) return
  estado.checadoEm = Date.now()
  if (estado.rodando) {
    estado.deNovo = true
    return
  }
  estado.rodando = (async () => {
    try {
      do {
        estado.deNovo = false
        await sincronizar(raiz, canal, id, estado)
        await etiquetarPendentes(raiz, canal, id, estado)
      } while (estado.deNovo)
      if (!estado.analisando && Date.now() - (estado.analiseFalhouEm ?? 0) > 30 * 60_000) {
        estado.analisando = analisarVideos(raiz, canal, id, estado)
          .catch((e) => console.error(`trechos: ${e.message}`))
          .finally(() => { estado.analisando = null; if (estado.aviso.startsWith('Não consegui analisar')) estado.analiseFalhouEm = Date.now() })
      }

      if (estado.fase !== 'ocioso' && !estado.aviso) estado.aviso = ''
    } catch (e) {
      console.error(`acervo: ${e.message}`)
      estado.aviso = e.message
    } finally {
      estado.fase = 'ocioso'
      estado.rodando = null
    }
  })()
}

const andamento = (raiz) => {
  const e = estadoDe(raiz)
  return { fase: e.fase, feitos: e.feitos, total: e.total, aviso: e.aviso, ultimo: e.ultimo, baixando: e.baixando, falhas: e.falhas.slice(-3), falhasTotal: e.falhasTotal, recentes: [...e.recentes].filter(([, v]) => Date.now() - v.em < 30 * 60_000).map(([arquivo, v]) => ({ arquivo, ...v })) }
}

// ---------------------------------------------------------------- interface do canal
export async function listarAcervo(id, params = {}, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  await mkdir(join(raiz, 'baixados'), { recursive: true })
  agendar(raiz, canal, id)
  const indice = await lerIndice(raiz)
  const aprovados = indice.itens.filter((i) => !i.aConfirmar)
  const achados = buscar(aprovados, params)
  return { itens: achados.itens.map(publico), total: achados.total, geral: aprovados.length, versao: indice.versao, etiquetavel: Object.keys(vocabularioDe(canal)).length > 0, andamento: andamento(raiz) }
}

// Todos os itens, sem busca nem limite (índice que o Claude consulta); também dispara a indexação do que entrou na pasta.
export async function acervoCompleto(id, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  agendar(raiz, canal, id)
  return (await lerIndice(raiz)).itens.filter((i) => !i.aConfirmar).map(publico)
}

export async function estadoDoAcervo(id, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  agendar(raiz, canal, id)
  const indice = await lerIndice(raiz)
  return { geral: indice.itens.filter((i) => !i.aConfirmar).length, versao: indice.versao, andamento: andamento(raiz) }
}

// Grupos do vocabulário do canal com a quantidade de itens de cada etiqueta; nomes fora dele vão para o grupo aberto.
export async function etiquetasDoAcervo(id, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  const vocabulario = vocabularioDe(canal)
  const contagem = contarEtiquetas((await lerIndice(raiz)).itens.filter((i) => !i.aConfirmar))
  const fechadas = new Set(Object.values(vocabulario).flat().map(norm))
  const soltas = [...contagem].filter(([t]) => !fechadas.has(norm(t))).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
  const grupos = Object.entries(vocabulario).map(([nome, lista]) => ({
    nome,
    aberto: lista.length === 0,
    etiquetas: lista.map((t) => ({ nome: t, qtd: contagem.get(t) ?? 0 })),
  }))
  const aberto = grupos.find((g) => g.aberto)
  const resto = soltas.map(([nome, qtd]) => ({ nome, qtd }))
  if (aberto) aberto.etiquetas = resto
  else if (resto.length) grupos.push({ nome: 'outras', aberto: true, etiquetas: resto })
  return { grupos }
}

const nomeSeguro = (nome) => {
  const limpo = basename(String(nome ?? '')).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim().slice(0, 120)
  if (!limpo || !tipoDe(limpo)) {
    const ext = extname(limpo).toLowerCase()
    throw new ErroDeCanal(`Formato ${ext ? `"${ext}"` : 'sem extensão'} não aceito. Aceito: imagens jpg, jpeg, jfif, png, webp, gif, bmp, avif; vídeos mp4, webm, mov, mkv, avi, m4v; áudios mp3, wav, flac, ogg, opus, m4a, aac.`)
  }
  return limpo
}

async function nomeLivre(dir, nome) {
  const ext = extname(nome)
  const base = basename(nome, ext)
  for (let n = 1; ; n++) {
    const candidato = n === 1 ? nome : `${base} (${n})${ext}`
    if (!(await stat(join(dir, candidato)).catch(() => null))) return candidato
  }
}

export async function receberArquivo(id, nome, corpo, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  const dir = join(raiz, 'enviados')
  await mkdir(dir, { recursive: true })
  const final = await nomeLivre(dir, nomeSeguro(nome))
  const parcial = join(dir, `.${final}.parte`)
  let total = 0
  try {
    await pipeline(
      corpo,
      new Transform({
        transform(parte, _, ok) {
          total += parte.length
          ok(total > TAMANHO_MAXIMO ? new ErroDeCanal('Arquivo grande demais.') : null, parte)
        },
      }),
      createWriteStream(parcial),
    )
    await trocar(parcial, join(dir, final))
  } catch (e) {
    await rm(parcial, { force: true })
    throw e
  }
  estadoDe(raiz).prontos.add(`enviados/${final}`)
  agendar(raiz, canal, id, { forcar: true })
  return { arquivo: `enviados/${final}` }
}

// ---------------------------------------------------------------- link
const privado = (host) => /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|0\.0\.0\.0)/i.test(host)
const EXT_DE = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/bmp': '.bmp', 'image/avif': '.avif' }
const EXT_DE_VIDEO = { 'video/webm': '.webm', 'video/mp4': '.mp4' }

// `soVideo`: o link é o arquivo de um vídeo de fonte livre (nunca passa pelo yt-dlp). `pagina` é a página dele, guardada como origem;
// `credito` ({ fonte, autor, licenca, licencaUrl, pagina }) acompanha o item, porque a licença costuma exigir.
async function baixarUm(raiz, link, { soImagem = false, soVideo = false, aConfirmar = false, pagina = null, credito = null } = {}) {
  const dir = join(raiz, 'baixados')
  await mkdir(dir, { recursive: true })
  const resposta = await fetch(link, { redirect: 'follow', signal: AbortSignal.timeout(soVideo ? 15 * 60_000 : 60_000), headers: { 'user-agent': soVideo ? 'video-search/1.0' : 'Mozilla/5.0' } }).catch(() => null)
  const tipo = resposta?.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? ''
  const extensao = (soVideo ? EXT_DE_VIDEO : EXT_DE)[tipo]
  let caminho
  if (resposta?.ok && extensao) {
    const base = decodeURIComponent(basename(new URL(link).pathname)).replace(/\.[a-z0-9]{2,5}$/i, '') || 'imagem'
    const nome = await nomeLivre(dir, `${nomeSeguro(`${base.slice(0, 80)}${extensao}`)}`)
    const maximo = soVideo ? 500 : 80 // MB
    let total = 0
    await pipeline(
      Readable.fromWeb(resposta.body),
      new Transform({
        transform(parte, _, ok) {
          total += parte.length
          ok(total > maximo * 1024 ** 2 ? new Error(soVideo ? 'vídeo grande demais' : 'imagem grande demais') : null, parte)
        },
      }),
      createWriteStream(join(dir, nome)),
    ).catch(async (e) => (await rm(join(dir, nome), { force: true }), Promise.reject(e)))
    caminho = join(dir, nome)
  } else {
    await resposta?.body?.cancel().catch(() => {})
    if (soImagem) throw new Error('o endereço não é de uma imagem')
    if (soVideo) throw new Error(resposta && !resposta.ok ? `o site recusou o download (${resposta.status})` : 'o endereço não é de um vídeo')
    caminho = await baixarInteiro(dir, link)
  }
  const rel = relative(raiz, caminho).split(sep).join('/')
  await anotarOrigem(raiz, rel, { origem: pagina ?? link, aConfirmar, credito })
  return rel
}

const anotarOrigem = (raiz, rel, { origem, aConfirmar, credito }) => exclusivo(raiz, async () => {
  const origens = await lerOrigens(raiz)
  origens[rel] = origem
  estadoDe(raiz).recentes.delete(rel) // um nome reaproveitado não herda a situação do arquivo anterior
  if (aConfirmar) estadoDe(raiz).daInternet.add(rel)
  if (credito) estadoDe(raiz).creditos.set(rel, credito)
  estadoDe(raiz).prontos.add(rel)
  await writeFile(join(raiz, '.origens.json'), JSON.stringify(origens, null, 1))
})

// Baixa em segundo plano (download roda em paralelo, fora da fila de tarefas pesadas) e devolve na hora.
function conferirLink(link) {
  let url
  try {
    url = new URL(String(link ?? '').trim())
  } catch {
    throw new ErroDeCanal('Cole um link completo (começando com https://).')
  }
  if (!/^https?:$/.test(url.protocol) || privado(url.hostname)) throw new ErroDeCanal('Esse endereço não pode ser baixado.')
  return url
}

export async function baixarLink(id, link, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  const url = conferirLink(link)
  const estado = estadoDe(raiz)
  estado.baixando++
  const tarefa = acompanhar({ nome: `Acervo: baixando ${url.hostname}`, canal: id, tipo: 'download' })
  baixarUm(raiz, url.href)
    .then((r) => (tarefa.fim(), r), (e) => { tarefa.fim(e.message); throw e })
    .then(() => agendar(raiz, canal, id, { forcar: true }))
    .catch((e) => (estado.falhas.push(`${url.hostname}: ${e.message}`), estado.falhasTotal++))
    .finally(() => estado.baixando--)
  return { ok: true }
}

// Indexa já e devolve o item quando ele está no acervo (se for repetido, o que ficou).
async function esperarItem(raiz, canal, id, rel) {
  agendar(raiz, canal, id, { forcar: true })
  for (const limite = Date.now() + 5 * 60_000; Date.now() < limite; await new Promise((r) => setTimeout(r, 500))) {
    const situacao = estadoDe(raiz).recentes.get(rel)
    if (situacao?.situacao === 'erro') throw new ErroDeCanal(situacao.nota)
    const indice = await lerIndice(raiz)
    const achado = indice.itens.find((i) => i.arquivo === rel) ?? (situacao?.situacao === 'repetida' && indice.itens.find((i) => i.id === situacao.item))
    if (achado) return publico(achado)
  }
  throw new ErroDeCanal('O arquivo baixou, mas o acervo não terminou de ler. Ele vai aparecer na tela Acervo.')
}

// Clipe recortado de um vídeo da internet: entra em baixados/ escondido (a confirmar), com a página de origem e o crédito.
export async function guardarClipe(id, arquivo, { nome, pagina, credito }, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  const dir = join(raiz, 'baixados')
  await mkdir(dir, { recursive: true })
  const final = await nomeLivre(dir, nomeSeguro(nome))
  const parcial = join(dir, `.${final}.parte`) // com ponto na frente a indexação não o vê pela metade
  await copyFile(arquivo, parcial)
  await anotarOrigem(raiz, `baixados/${final}`, { origem: pagina, aConfirmar: true, credito })
  await trocar(parcial, join(dir, final))
  return esperarItem(raiz, canal, id, `baixados/${final}`)
}

// Baixa e só responde quando o item está no acervo, para quem vai usá-lo na hora. Se for imagem repetida, devolve a que ficou.
export async function baixarParaUso(id, link, pasta = PASTA_CANAIS, opcoes = {}) {
  const { canal, raiz } = await canalDe(id, pasta)
  const url = conferirLink(link)
  const estado = estadoDe(raiz)
  estado.baixando++
  const tarefa = acompanhar({ nome: `Acervo: baixando ${url.hostname}`, canal: id, tipo: 'download' })
  let erro = ''
  try {
    const rel = await baixarUm(raiz, url.href, opcoes).catch((e) => Promise.reject(new ErroDeCanal(`Não consegui baixar: ${e.message}`)))
    tarefa.etapa('Lendo o arquivo')
    return await esperarItem(raiz, canal, id, rel)
  } catch (e) {
    erro = e.message
    throw e
  } finally {
    estado.baixando--
    tarefa.fim(erro)
  }
}

// ---------------------------------------------------------------- um item
// Item da internet fica escondido (`aConfirmar`) até o Felipe confirmar; aí entra no acervo de vez e é etiquetado.
export async function aprovarItens(id, ids, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  let mudou = false
  await exclusivo(raiz, async () => {
    const indice = await lerIndice(raiz)
    for (const item of indice.itens) if (ids.includes(item.id) && item.aConfirmar) (item.aConfirmar = false), (mudou = true)
    if (mudou) await gravarIndice(raiz, indice)
  })
  if (mudou) agendar(raiz, canal, id, { forcar: true })
}

// Recusado some de vez. Só alcança o que nunca foi aprovado: item do acervo não é tocado.
export async function apagarNaoAprovados(id, ids, pasta = PASTA_CANAIS) {
  const { raiz } = await canalDe(id, pasta)
  await exclusivo(raiz, async () => {
    const indice = await lerIndice(raiz)
    const alvos = indice.itens.filter((i) => ids.includes(i.id) && i.aConfirmar)
    if (!alvos.length) return
    for (const item of alvos) {
      await rm(join(raiz, item.arquivo), { force: true })
      await limparCache(raiz, item.id)
    }
    indice.itens = indice.itens.filter((i) => !alvos.includes(i))
    await gravarIndice(raiz, indice)
  })
}

const acharItem = (indice, item) => {
  const achado = indice.itens.find((i) => i.id === item)
  if (!achado) throw new ErroDeCanal('Esse item não está mais no acervo.')
  return achado
}

export async function editarItem(id, item, { nome, etiquetas, descricao, reetiquetar } = {}, pasta = PASTA_CANAIS) {
  const { canal, raiz } = await canalDe(id, pasta)
  const vocabulario = vocabularioDe(canal)
  const feito = await exclusivo(raiz, async () => {
    const indice = await lerIndice(raiz)
    const achado = acharItem(indice, item)
    if (typeof nome === 'string') await renomear(raiz, achado, nome)
    if (Array.isArray(etiquetas)) {
      const lista = []
      for (const t of etiquetas) {
        const nome = canonica(vocabulario, t) ?? String(t ?? '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40)
        if (nome && !lista.some((x) => norm(x) === norm(nome))) lista.push(nome)
      }
      achado.etiquetas = lista.slice(0, 30)
      achado.etiquetado = 'manual'
    }
    if (typeof descricao === 'string') achado.descricao = descricao.replace(/\s+/g, ' ').trim().slice(0, 200)
    if (reetiquetar === true && achado.tipo !== 'audio') Object.assign(achado, { etiquetado: null, tentativas: 0 })
    await gravarIndice(raiz, indice)
    return publico(achado)
  })
  if (reetiquetar === true && feito.tipo !== 'audio') {
    estadoDe(raiz).falhouEm = 0
    agendar(raiz, canal, id, { forcar: true })
  }
  return feito
}

// Renomeia o arquivo na pasta onde ele está (a extensão não muda). O id vem do conteúdo, então miniatura e vídeos não mudam.
async function renomear(raiz, item, nome) {
  const limpo = nome.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100).replace(/[. ]+$/, '')
  if (!limpo || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(limpo)) throw new ErroDeCanal('Esse nome não serve para um arquivo.')
  if (limpo === item.nome) return
  const destino = [...item.arquivo.split('/').slice(0, -1), `${limpo}${extname(item.arquivo)}`].join('/')
  const soCaixa = destino.toLowerCase() === item.arquivo.toLowerCase()
  if (!soCaixa && (await stat(join(raiz, destino)).then(() => true, () => false))) throw new ErroDeCanal(`Já existe um arquivo chamado "${limpo}" nessa pasta.`)
  await rename(join(raiz, item.arquivo), join(raiz, destino))
  Object.assign(item, { nome: limpo, arquivo: destino })
}

// Vai para a lixeira do acervo (recuperável), não é apagado de vez.
export async function excluirItem(id, item, pasta = PASTA_CANAIS) {
  const { raiz } = await canalDe(id, pasta)
  await exclusivo(raiz, async () => {
    const indice = await lerIndice(raiz)
    const achado = acharItem(indice, item)
    await paraALixeira(raiz, achado.arquivo)
    await limparCache(raiz, achado.id)
    indice.itens = indice.itens.filter((i) => i !== achado)
    await gravarIndice(raiz, indice)
  })
}

const TIPOS = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.jpe': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac' }

// Vários itens de uma vez, pelo id (para quem monta o vídeo precisar da descrição e das etiquetas).
export async function itensDoAcervo(id, ids, pasta = PASTA_CANAIS) {
  const { raiz } = await canalDe(id, pasta)
  const pedidos = new Set(ids)
  return (await lerIndice(raiz)).itens.filter((i) => pedidos.has(i.id)).map(publico)
}

export const tipoMime = (arquivo) => TIPOS[extname(arquivo).toLowerCase()] ?? 'application/octet-stream'

// Origem e licença de um item ({ fonte, autor, licenca, licencaUrl, pagina }), informadas à mão.
export async function definirCredito(id, item, credito, pasta = PASTA_CANAIS) {
  const { raiz } = await canalDe(id, pasta)
  return exclusivo(raiz, async () => {
    const indice = await lerIndice(raiz)
    const achado = acharItem(indice, item)
    achado.credito = credito
    await gravarIndice(raiz, indice)
    return publico(achado)
  })
}

// Endereço do arquivo ou da miniatura de um item; null se não existir.
export async function caminhoDoItem(id, item, qual, pasta = PASTA_CANAIS) {
  const { raiz } = await canalDe(id, pasta)
  const achado = (await lerIndice(raiz)).itens.find((i) => i.id === item)
  if (!achado) return null
  if (qual === 'miniatura') return { caminho: join(cacheDe(raiz), 'min', `${achado.id}.jpg`), tipo: 'image/jpeg' }
  return { caminho: join(raiz, achado.arquivo), tipo: tipoMime(achado.arquivo) }
}

// Ao ligar o servidor: indexa o que foi colocado na pasta com ele fechado.
export async function retomarAcervos(pasta = PASTA_CANAIS) {
  for (const canal of await listarCanais(pasta)) {
    if (!canal.erro) agendar(join(pasta, canal.id, 'acervo'), canal, canal.id, { forcar: true })
  }
}

export { AUDIOS, gifAnimado, IMAGENS, temTransparencia, VIDEOS }
export { baixarTrecho, consultar as consultarVideo } from './ytdlp.mjs'
export { cortar, escolherPrevia, folhasDaPrevia, quadroGrande } from './recorte.mjs'
export { folhasDe } from './trechos.mjs'
export { medir } from './midia.mjs'
