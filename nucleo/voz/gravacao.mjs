// Passo Gravação (horizontal): a voz do Felipe, um arquivo por capítulo (o vídeo do OBS ou um áudio), em qualquer ordem.
// Cada capítulo passa por: áudio extraído sem perda (o original fica, o vídeo não), Whisper, corte pelo roteiro (tomadas.mjs), e outro Whisper sobre
// o áudio já cortado, que tira o que ainda sobrou. Depois o Felipe ouve, mexe e aprova na tela; a edição é só uma lista de pedaços (pedacos.mjs).
// Nada daqui chega ao vídeo antes de ele aprovar todos os capítulos e pedir a ressincronização (nucleo/edicao). Sem Claude.
// Guardado em dados/videos/<video>/voz/gravacao/<cap>/: cap.json (tudo do capítulo), nivel.json, passado.json (desfazer), fonte-*.flac e escuta.flac.
import { createHash, randomUUID } from 'node:crypto'
import { createWriteStream, existsSync } from 'node:fs'
import { mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { criarTranca, gravarJson, lerJson, sha, trocar } from '@studio/base'
import { ErroDeCanal, listar, PASTA_CANAIS, pastaDoVideo, pastasDeVideos } from '@studio/canais'
import { comTarefa, enfileirar } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { antesDeSair, aoEntrarNoPasso, limparRodando, marcarRodando, moverVideo, passosDe, registrarAtividade, verVideo } from '@studio/videos'
import { emendarNoFim, extrairAudio, gravarCorte, medirNivel, prepararEscuta } from './audio.mjs'
import { bordaFinal, bordaInicial, conferirPedacos, duracaoDe, noComecoDaFala, situacao, tirar, usarTomada } from './pedacos.mjs'
import { secoesDoVideo } from './secoes.mjs'
import { conferirCorte, cortarPeloRoteiro, naGravacao } from './tomadas.mjs'
import { transcrever } from './whisper.mjs'

const ACEITOS = /\.(mp4|mkv|mov|webm|flv|ts|m4v|avi|mp3|wav|flac|ogg|opus|m4a|aac)$/i
const TAMANHO_MAXIMO = 40 * 1024 ** 3
const DESFAZER_MAXIMO = 200

const dirVoz = (id, video, pasta) => join(pastaDoVideo(id, video, pasta), 'voz')
const dirDe = (id, video, pasta) => join(dirVoz(id, video, pasta), 'gravacao')
const comTranca = criarTranca()
const hashDoTexto = (s) => sha(s.paragrafos.join('\n\n'))
const palavrasDe = (s) => s.paragrafos.join(' ').split(/\s+/).filter(Boolean)
const hashDosPedacos = (pedacos) => sha(JSON.stringify(pedacos.map((p) => [p.de, p.ate])))
// O que foi aprovado é exatamente este áudio para exatamente este texto: qualquer mudança desfaz a aprovação sozinha.
export const hashDaEdicao = (cap) => sha(`gravada|${cap.original}|${hashDosPedacos(cap.pedacos)}|${cap.textoHash}`)

// ---------------------------------------------------------------- o que está em andamento (só em memória)
const andamento = new Map() // pasta do capítulo -> { video, etapa, desde, trabalho }
const marcas = new Map() // `${id}/${video}` -> texto no card
function mostrarNoCard(id, video) {
  const chave = `${id}/${video}`
  const deste = [...andamento.values()].filter((a) => a.video === chave)
  const antes = marcas.get(chave)
  if (antes) limparRodando(id, video, antes)
  marcas.delete(chave)
  if (!deste.length) return
  const texto = deste.length > 1 ? `Preparando ${deste.length} gravações: ${deste[0].etapa}` : deste[0].etapa
  marcas.set(chave, texto)
  marcarRodando(id, video, 'gravacao', texto)
}
export const esperarGravacoes = (id, video) => Promise.all([...andamento.values()].filter((a) => a.video === `${id}/${video}`).map((a) => a.trabalho))

// ---------------------------------------------------------------- leitura
// Os capítulos do roteiro de agora, cada um com a gravação dele: achada pelo texto ou, se o texto mudou, pelo título.
async function capitulosDe(id, video, pasta) {
  const raiz = dirDe(id, video, pasta)
  const nomes = (await readdir(raiz, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory()).map((e) => e.name)
  const caps = (await Promise.all(nomes.map(async (nome) => ({ dir: join(raiz, nome), cap: await lerJson(join(raiz, nome, 'cap.json'), null) })))).filter((x) => x.cap)
  const lista = (await secoesDoVideo(id, video, pasta)).map((s) => ({ ...s, textoHash: hashDoTexto(s), palavras: palavrasDe(s), dir: null, cap: null }))
  const pegar = (s, achar) => { const i = caps.findIndex(achar); if (i >= 0) Object.assign(s, caps.splice(i, 1)[0]) }
  for (const s of lista) pegar(s, (x) => x.cap.textoHash === s.textoHash)
  for (const s of lista) if (!s.cap) pegar(s, (x) => x.cap.titulo === s.titulo)
  return lista
}

const aprovada = (s) => !!s.cap?.pedacos && !s.cap.chegando && s.cap.textoHash === s.textoHash && s.cap.aprovado === hashDaEdicao(s.cap)

// Renderizado com a voz dele, o capítulo trava: não se mexe mais. Só o roteiro mudar o solta.
const travada = (s) => aprovada(s) && s.cap.travado === s.cap.aprovado
const exigirSolto = (s) => { if (travada(s)) throw new ErroDeCanal('Esse capítulo já foi renderizado com a sua voz e está travado.') }

// Destravado para corrigir: só a imagem e o vídeo das cenas mudam. A voz segue aprovada e travada, e o próximo render trava o capítulo de novo.
const emCorrecao = (s) => travada(s) && !!s.cap.corrigindo

export const capitulosTravados = async (id, video, pasta = PASTA_CANAIS) => new Set((await capitulosDe(id, video, pasta)).filter((s) => travada(s) && !emCorrecao(s)).map((s) => s.n))
export const capitulosEmCorrecao = async (id, video, pasta = PASTA_CANAIS) => new Set((await capitulosDe(id, video, pasta)).filter(emCorrecao).map((s) => s.n))

export async function marcarCorrecao(id, video, n, ligar, pasta = PASTA_CANAIS) {
  const s = (await capitulosDe(id, video, pasta)).find((x) => x.n === Number(n))
  if (!s || !travada(s)) throw new ErroDeCanal('Esse capítulo não está travado.')
  await comTranca(s.dir, async () => {
    const { corrigindo, ...cap } = await lerJson(join(s.dir, 'cap.json'), null)
    await gravarJson(join(s.dir, 'cap.json'), ligar ? { ...cap, corrigindo: true } : cap)
  })
}

// Chamado quando um render termina bem: trava os aprovados cuja voz já está no vídeo.
export async function travarRenderizados(id, video, pasta = PASTA_CANAIS, { depoisDoRender = false } = {}) {
  const noVideo = new Set((await gravadasDe(id, video, pasta)).map((g) => g.hash))
  for (const s of await capitulosDe(id, video, pasta)) {
    // Em correção, só um render terminado agora fecha o capítulo (ao ligar a Oficina a troca pode ainda não estar no vídeo).
    const fecha = travada(s) ? depoisDoRender && emCorrecao(s) : aprovada(s) && noVideo.has(hashDaEdicao(s.cap))
    if (!fecha) continue
    await comTranca(s.dir, async () => {
      const { corrigindo, ...cap } = await lerJson(join(s.dir, 'cap.json'), null)
      await gravarJson(join(s.dir, 'cap.json'), { ...cap, travado: cap.aprovado })
    })
  }
}

async function exigirCapitulo(id, video, n, pasta, { comAudio = true } = {}) {
  const s = (await capitulosDe(id, video, pasta)).find((x) => x.n === n)
  if (!s) throw new ErroDeCanal('Esse capítulo não existe no roteiro de agora.')
  if (comAudio && !s.cap?.pedacos) throw new ErroDeCanal('Esse capítulo ainda não tem gravação.')
  return s
}

const gravadasDe = async (id, video, pasta) => (await lerJson(join(dirVoz(id, video, pasta), 'voz.json'), {})).gravadas ?? []

export async function verGravacao(id, formato, video, pasta = PASTA_CANAIS) {
  const v = await verVideo(id, formato, video, pasta)
  if (formato === 'vertical') throw new ErroDeCanal('No vertical o áudio pronto é enviado no passo Roteiro.')
  const noVideo = await gravadasDe(id, video, pasta)
  const lista = await capitulosDe(id, video, pasta)
  const capitulos = lista.map((s) => {
    const { cap } = s
    const agora = s.dir && andamento.get(s.dir)
    const sit = cap?.pedacos && cap.textoHash === s.textoHash ? situacao(cap, cap.pedacos) : null
    const ok = aprovada(s)
    return {
      n: s.n, titulo: s.titulo, palavras: s.palavras.length,
      estado: agora ? 'preparando' : cap?.erro ? 'erro' : !cap?.pedacos ? 'vazio' : cap.textoHash !== s.textoHash ? 'mudou' : ok ? 'aprovado' : 'revisar',
      etapa: agora?.etapa ?? '', desde: agora?.desde ?? null, erro: agora ? '' : cap?.erro ?? '', temAudio: !!cap?.pedacos,
      duracao: cap?.pedacos ? duracaoDe(cap.pedacos) : null, gravado: cap?.duracao ?? null, arquivos: (cap?.fontes ?? []).map((f) => ({ nome: f.nome, duracao: f.duracao, em: f.em })),
      faltam: sit?.faltam ?? 0, incompletas: sit?.incompletas ?? 0, sobras: sit ? sit.sobras.length : 0, revisao: cap?.revisao ?? 0,
      noVideo: ok && noVideo.some((g) => g.hash === hashDaEdicao(cap)),
      travado: travada(s),
    }
  })
  const conta = (e) => capitulos.filter((c) => c.estado === e).length
  const passo = passosDe(formato).findIndex((p) => p.id === 'gravacao')
  return {
    liberada: v.alcancado >= passo, capitulos, total: capitulos.length, aprovados: conta('aprovado'), preparando: conta('preparando'),
    pronta: capitulos.length > 0 && conta('aprovado') === capitulos.length, noVideo: capitulos.length > 0 && capitulos.every((c) => c.noVideo),
  }
}

// Tudo que a tela precisa para mostrar, tocar e editar um capítulo.
export async function verGravacaoDoCapitulo(id, formato, video, n, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
  const s = await exigirCapitulo(id, video, n, pasta)
  const passado = await lerJson(join(s.dir, 'passado.json'), [])
  const { nivel } = await lerJson(join(s.dir, 'nivel.json'), { nivel: [] })
  const { ouvidas, frases, pedacos, limiar, duracao, revisao, conferencia, original, fontes } = s.cap
  return {
    n, titulo: s.titulo, ouvidas: noComecoDaFala(ouvidas, nivel, limiar), frases, pedacos, limiar, duracao, revisao, conferencia, versao: original, nivel, emendas: fontes.map((f) => f.desde).filter(Boolean),
    mudou: s.cap.textoHash !== s.textoHash, aprovado: aprovada(s), desfazer: passado.length, automatico: hashDosPedacos(s.cap.automatico) === hashDosPedacos(pedacos),
  }
}

export async function caminhoDaEscuta(id, video, n, pasta = PASTA_CANAIS) {
  const s = (await capitulosDe(id, video, pasta)).find((x) => x.n === n)
  const arquivo = s?.dir && join(s.dir, 'escuta.flac')
  return arquivo && existsSync(arquivo) ? arquivo : null
}

export async function gravacaoAprovada(id, video, pasta = PASTA_CANAIS) {
  const lista = await capitulosDe(id, video, pasta)
  return lista.length > 0 && lista.every(aprovada)
}

// ---------------------------------------------------------------- envio
// Mexer na gravação de um vídeo que já passou daqui devolve o card à Gravação. Nada é apagado: o vídeo segue com a voz que tinha.
async function podeMexer(id, formato, video, pasta) {
  const v = await verVideo(id, formato, video, pasta)
  const passo = passosDe(formato).findIndex((p) => p.id === 'gravacao')
  if (formato === 'vertical' || passo < 0) throw new ErroDeCanal('A gravação por capítulo é só do formato horizontal.')
  if (v.alcancado < passo) throw new ErroDeCanal('A gravação é liberada depois que o Rascunho for aprovado.')
  if (v.atual === null) throw new ErroDeCanal('Esse vídeo voltou para Ideia. Traga o card de volta para mexer na gravação.')
  const agora = v.passos[v.atual]
  if (v.atual > passo && agora?.estado === 'rodando') throw new ErroDeCanal(`Esse vídeo tem trabalho rodando agora (${agora.situacao}). Espere terminar para mexer na gravação.`)
  return { v, voltar: async () => { if (v.atual > passo) { await registrarAtividade(id, formato, video, 'A gravação mudou: o vídeo volta para a Gravação até você aprovar de novo', 'aviso', pasta); await moverVideo(id, formato, video, 'gravacao', pasta) } } }
}

// `corpo` é o arquivo chegando (stream): um vídeo do OBS tem gigabytes e nunca fica inteiro na memória.
export async function receberGravacao(id, formato, video, n, nome, corpo, { complemento = false } = {}, pasta = PASTA_CANAIS) {
  const { voltar } = await podeMexer(id, formato, video, pasta)
  nome = String(nome ?? '').slice(-120)
  const ext = nome.match(ACEITOS)?.[0].toLowerCase()
  if (!ext) throw new ErroDeCanal('Envie o vídeo do OBS (mp4, mkv, mov) ou um áudio (wav, flac, mp3, m4a).')
  const s = await exigirCapitulo(id, video, n, pasta, { comAudio: complemento })
  exigirSolto(s)
  if (complemento && s.cap.textoHash !== s.textoHash) throw new ErroDeCanal('O roteiro deste capítulo mudou. Corte de novo antes de enviar um complemento.')
  const dir = s.dir ?? join(dirDe(id, video, pasta), `cap-${randomUUID().slice(0, 8)}`)
  if (andamento.has(dir)) throw new ErroDeCanal('A gravação anterior deste capítulo ainda está sendo preparada. Espere terminar.')
  await mkdir(dir, { recursive: true })
  const chegou = join(dir, `.chegando-${randomUUID().slice(0, 8)}${ext}`)
  const resumo = createHash('sha1')
  let total = 0
  try {
    await pipeline(corpo, new Transform({
      transform(parte, _, ok) {
        total += parte.length
        resumo.update(parte)
        ok(total > TAMANHO_MAXIMO ? new ErroDeCanal('Arquivo grande demais (máximo 40 GB).') : null, parte)
      },
    }), createWriteStream(chegou))
    if (!total) throw new ErroDeCanal('O arquivo chegou vazio.')
    if (andamento.has(dir)) throw new ErroDeCanal('Outra gravação deste capítulo chegou ao mesmo tempo.')
  } catch (e) {
    await rm(chegou, { force: true })
    throw e
  }
  await comTranca(dir, async () => {
    const cap = await lerJson(join(dir, 'cap.json'), null)
    if (cap?.chegando?.arquivo) await rm(join(dir, cap.chegando.arquivo), { force: true })
    await gravarJson(join(dir, 'cap.json'), { titulo: s.titulo, textoHash: s.textoHash, ...cap, erro: '', chegando: { arquivo: chegou.slice(dir.length + 1), nome, hash: resumo.digest('hex').slice(0, 16), complemento, em: new Date().toISOString() } })
  })
  await registrarAtividade(id, formato, video, `Gravação recebida em "${s.titulo}": ${nome}${complemento ? ' (complemento)' : ''}`, 'ok', pasta)
  await voltar()
  comecar(id, formato, video, dir, s.titulo, pasta)
  return verGravacao(id, formato, video, pasta)
}

// Repetir o que falhou, ou cortar de novo a gravação que já existe (roteiro mudou).
export async function prepararDeNovo(id, formato, video, n, pasta = PASTA_CANAIS) {
  const { voltar } = await podeMexer(id, formato, video, pasta)
  const s = await exigirCapitulo(id, video, n, pasta, { comAudio: false })
  exigirSolto(s)
  if (!s.cap) throw new ErroDeCanal('Esse capítulo ainda não tem gravação.')
  if (andamento.has(s.dir)) return verGravacao(id, formato, video, pasta)
  await comTranca(s.dir, async () => {
    const cap = await lerJson(join(s.dir, 'cap.json'), null)
    await gravarJson(join(s.dir, 'cap.json'), { ...cap, erro: '', chegando: cap.chegando ?? { recortar: true } })
  })
  await voltar()
  comecar(id, formato, video, s.dir, s.titulo, pasta)
  return verGravacao(id, formato, video, pasta)
}

// O envio que falhou é esquecido; a gravação que já valia continua.
export async function descartarEnvio(id, formato, video, n, pasta = PASTA_CANAIS) {
  await podeMexer(id, formato, video, pasta)
  const s = await exigirCapitulo(id, video, n, pasta, { comAudio: false })
  if (!s.cap || andamento.has(s.dir)) throw new ErroDeCanal('Não há envio com erro neste capítulo.')
  await comTranca(s.dir, async () => {
    const cap = await lerJson(join(s.dir, 'cap.json'), null)
    for (const a of [cap.chegando?.arquivo, cap.chegando?.audio]) if (a) await rm(join(s.dir, a), { force: true })
    if (!cap.pedacos) return rm(s.dir, { recursive: true, force: true })
    await gravarJson(join(s.dir, 'cap.json'), { ...cap, erro: '', chegando: undefined })
  })
  return verGravacao(id, formato, video, pasta)
}

// ---------------------------------------------------------------- preparo: extrair, ouvir, cortar e conferir
function comecar(id, formato, video, dir, titulo, pasta) {
  const item = { video: `${id}/${video}`, etapa: 'Na fila', desde: Date.now() }
  andamento.set(dir, item)
  mostrarNoCard(id, video)
  const andar = (texto) => { item.etapa = texto; mostrarNoCard(id, video) }
  item.trabalho = preparar({ id, formato, video, dir, titulo, pasta, andar })
    .catch(async (e) => {
      const motivo = String(e.message).split('\n')[0].slice(0, 300)
      await comTranca(dir, async () => { const cap = await lerJson(join(dir, 'cap.json'), null); if (cap) await gravarJson(join(dir, 'cap.json'), { ...cap, erro: motivo }) })
      await registrarAtividade(id, formato, video, `Gravação de "${titulo}": ${motivo}`, 'erro', pasta)
    })
    .catch((e) => console.error(`gravação ${id}/${video}: ${e.message}`))
    .finally(() => { andamento.delete(dir); mostrarNoCard(id, video) })
}

async function preparar({ id, formato, video, dir, titulo, pasta, andar }) {
  const arq = join(dir, 'cap.json')
  const s = (await capitulosDe(id, video, pasta)).find((x) => x.dir === dir)
  if (!s) throw new Error('O capítulo desta gravação saiu do roteiro.')
  let cap = s.cap
  const chegando = cap.chegando
  if (!chegando) return
  const nova = !chegando.recortar
  // 1. Do vídeo só fica o áudio. Feito antes de entrar na fila: não usa a placa.
  if (nova && !chegando.audio) {
    andar('Tirando o áudio do arquivo')
    const audio = `fonte-${chegando.hash}.flac`
    const duracao = await comTarefa({ nome: `Extrair o áudio: ${titulo}`, canal: id, tipo: 'voz' }, async (t) => {
      t.etapa('Tirando o áudio, sem perda')
      const provisorio = join(dir, `.${audio}`)
      const d = await extrairAudio(join(dir, chegando.arquivo), provisorio)
      await trocar(provisorio, join(dir, audio))
      return d
    })
    Object.assign(chegando, { audio, duracao })
    await comTranca(dir, () => gravarJson(arq, { ...cap, chegando }))
    await rm(join(dir, chegando.arquivo), { force: true })
  }
  andar('Esperando a vez na fila')
  await enfileirar(async (fila) => {
    const passo = (texto, pct) => { fila.etapa(texto, pct); andar(texto) }
    await esperarMemoria((texto) => fila.etapa(texto, null))
    const ouvir = async (audio) => {
      const saida = join(dir, `.ouvido-${randomUUID().slice(0, 8)}.json`)
      try { await transcrever([{ audio, saida }]); return await lerJson(saida, null) } finally { await rm(saida, { force: true }) }
    }
    // 2. O que foi falado, com o tempo de cada palavra.
    let { ouvidas, original, duracao, fontes = [] } = cap
    const antes = cap.pedacos && chegando.complemento ? { pedacos: cap.pedacos, frases: cap.frases, ouvidas: cap.ouvidas } : null
    let desde = 0
    if (nova) {
      passo('Ouvindo a gravação', 10)
      const ouvido = await ouvir(join(dir, chegando.audio))
      if (!ouvido?.palavras?.length) throw new Error('Não ouvi nenhuma fala nessa gravação.')
      const fonte = { arquivo: chegando.audio, nome: chegando.nome, duracao: chegando.duracao, em: chegando.em }
      if (chegando.complemento) {
        desde = duracao + 1
        const juntas = `fonte-${sha(`${original}|${chegando.audio}`)}.flac`
        const total = await emendarNoFim(join(dir, original), join(dir, chegando.audio), join(dir, juntas))
        ouvidas = [...ouvidas, ...ouvido.palavras.map((w) => ({ ...w, i: w.i + desde, f: w.f + desde }))]
        fontes = [...fontes, { ...fonte, desde }]
        original = juntas
        duracao = total
      } else {
        ouvidas = ouvido.palavras
        fontes = [fonte]
        original = chegando.audio
        duracao = chegando.duracao
      }
    }
    passo('Medindo o volume e preparando a escuta', 40)
    const [{ nivel, limiar }] = await Promise.all([medirNivel(join(dir, original)), prepararEscuta(join(dir, original), join(dir, '.escuta-nova.flac'), duracao)])
    ouvidas = noComecoDaFala(ouvidas, nivel, limiar)
    // 3. O corte pelo roteiro.
    passo('Cortando pelo roteiro', 55)
    const corte = cortarPeloRoteiro(s.palavras, ouvidas, { nivel, limiar, duracao })
    const { frases } = corte
    let { pedacos } = corte
    // Complemento: o que ele já tinha ajustado fica; entram só as frases ditas agora e as que faltavam.
    if (antes && cap.textoHash === s.textoHash) {
      const velhas = situacao(antes, antes.pedacos).frases
      pedacos = antes.pedacos
      for (const f of frases) {
        const t = f.tomadas.find((x) => x.id === f.escolhida)
        const novas = f.tomadas.filter((x) => x.de >= desde && x.completa)
        if (novas.length) pedacos = usarTomada(pedacos, f.n, novas.at(-1))
        else if (t && t.de >= desde && velhas[f.n]?.estado !== 'ok') pedacos = usarTomada(pedacos, f.n, t)
      }
    }
    if (!pedacos.length) throw new Error('Nenhuma frase deste capítulo foi encontrada nessa gravação. Confira se o arquivo é mesmo deste capítulo.')
    // 4. Conferência: o Whisper ouve o áudio já cortado. Sobra que ele acha sai também; o resto vira aviso.
    const conferido = join(dir, '.conferir.flac')
    let conferencia = null
    let final = null
    let limpas = 0
    for (let volta = 0; volta < 2; volta++) {
      passo(volta ? 'Conferindo de novo, sem as sobras' : 'Conferindo o áudio cortado', volta ? 88 : 70)
      const total = await gravarCorte(join(dir, original), pedacos, conferido)
      const ouvido = await ouvir(conferido)
      final = { hash: hashDosPedacos(pedacos), duracao: total, palavras: ouvido?.palavras ?? [] }
      const r = limparSobras({ frases, ouvidas, nivel, limiar, duracao, palavras: s.palavras }, pedacos, final.palavras)
      conferencia = { sobras: r.sobras, faltas: r.faltas, limpas: limpas += r.limpas }
      if (!r.limpas) break
      ouvidas = r.ouvidas
      pedacos = r.pedacos
      final = null // o áudio mudou: o que foi ouvido não vale mais para ele
    }
    await rm(conferido, { force: true })
    passo('Guardando', 97)
    await comTranca(dir, async () => {
      await trocar(join(dir, '.escuta-nova.flac'), join(dir, 'escuta.flac'))
      await gravarJson(join(dir, 'nivel.json'), { nivel })
      await gravarJson(join(dir, 'final.json'), final)
      await gravarJson(join(dir, 'passado.json'), antes ? [...(await lerJson(join(dir, 'passado.json'), [])), antes.pedacos] : [])
      await gravarJson(arq, { titulo: s.titulo, textoHash: s.textoHash, original, fontes, duracao, limiar, ouvidas, frases, automatico: antes ? corte.pedacos : pedacos, pedacos, conferencia, revisao: (cap.revisao ?? 0) + 1, aprovado: null, em: new Date().toISOString(), anteriores: nova && !chegando.complemento && cap.fontes ? [...(cap.anteriores ?? []), ...cap.fontes].slice(-20) : cap.anteriores })
    })
    const sit = situacao({ frases, ouvidas }, pedacos)
    await registrarAtividade(id, formato, video, `Gravação de "${s.titulo}" cortada pelo roteiro: ${Math.round(duracao)} s viraram ${Math.round(duracaoDe(pedacos))} s${sit.faltam ? `; ${sit.faltam} ${sit.faltam === 1 ? 'frase não foi gravada' : 'frases não foram gravadas'}` : ''}. Ouça e aprove`, sit.faltam || conferencia.sobras.length ? 'aviso' : 'ok', pasta)
  }, { nome: `Cortar a gravação: ${titulo}`, canal: id, tipo: 'voz' })
}

// O que o segundo Whisper ouviu a mais: se não é palavra do roteiro, sai do áudio e aparece na tela como cortado. Se cai em cima de fala do
// roteiro, só avisa: pode ser o Whisper se enganando, e cortar comeria a frase.
export function limparSobras({ frases, ouvidas, nivel, limiar, duracao, palavras }, pedacos, ouvido) {
  const { sobras, faltas } = conferirCorte(palavras, ouvido)
  const doRoteiro = new Set(frases.flatMap((f) => f.tomadas.flatMap((t) => t.palavras.flat())))
  const novas = [...ouvidas]
  const ficam = []
  let limpas = 0
  let saida = pedacos
  for (const x of sobras) {
    const de = naGravacao(pedacos, x.de + 0.02)
    const ate = Math.max(de + 0.05, naGravacao(pedacos, x.ate - 0.02))
    const noLugar = ouvidas.map((w, k) => ({ ...w, k })).filter((w) => w.f > de && w.i < ate)
    const toca = noLugar.some((w) => doRoteiro.has(w.k) && Math.min(w.f, ate) - Math.max(w.i, de) > Math.min(0.12, (w.f - w.i) * 0.4))
    if (toca || ate - de > 12) { ficam.push({ texto: x.texto, de, ate }); continue }
    const antes = Math.max(0, ...ouvidas.filter((w) => w.f <= de + 0.12).map((w) => w.f))
    const depois = Math.min(duracao, ...ouvidas.filter((w) => w.i >= ate - 0.12).map((w) => w.i))
    saida = tirar(saida, bordaInicial(nivel, limiar, de, Math.min(antes, de)), bordaFinal(nivel, limiar, ate, Math.max(depois, ate), duracao, 0.05))
    if (!noLugar.length) for (const k of x.indices) novas.push({ p: ouvido[k].p, i: naGravacao(pedacos, ouvido[k].i), f: naGravacao(pedacos, ouvido[k].f) })
    limpas++
  }
  return { pedacos: saida, ouvidas: novas, sobras: ficam, faltas: faltas.map((f) => f.texto), limpas }
}

// ---------------------------------------------------------------- edição e aprovação
async function mudarEdicao(id, formato, video, n, pasta, mudar) {
  const { voltar } = await podeMexer(id, formato, video, pasta)
  const s = await exigirCapitulo(id, video, n, pasta)
  exigirSolto(s)
  const { dir } = s
  if (andamento.has(dir)) throw new ErroDeCanal('Essa gravação está sendo preparada. Espere terminar.')
  await comTranca(dir, async () => {
    const cap = await lerJson(join(dir, 'cap.json'), null)
    const passado = await lerJson(join(dir, 'passado.json'), [])
    const pedacos = mudar(cap, passado)
    await gravarJson(join(dir, 'passado.json'), passado.slice(-DESFAZER_MAXIMO))
    await gravarJson(join(dir, 'cap.json'), { ...cap, pedacos, revisao: cap.revisao + 1 })
  })
  await voltar()
  // Só o que muda numa edição: o resto (volume, palavras) a tela já tem.
  const { pedacos, revisao, aprovado, desfazer, automatico } = await verGravacaoDoCapitulo(id, formato, video, n, pasta)
  return { pedacos, revisao, aprovado, desfazer, automatico }
}

// A lista inteira de pedaços vem da tela. `revisao` é a que ela tinha: edição feita sobre dado velho não apaga a mais nova.
export const editarGravacao = (id, formato, video, n, { pedacos, revisao }, pasta = PASTA_CANAIS) => mudarEdicao(id, formato, video, n, pasta, (cap, passado) => {
  if (revisao !== cap.revisao) throw new ErroDeCanal('Esse áudio mudou em outra janela. A tela foi atualizada: faça de novo.')
  const lista = conferirPedacos(pedacos, cap.duracao)
  if (!lista) throw new ErroDeCanal('Esse corte não é válido.')
  if (!lista.length) throw new ErroDeCanal('O capítulo ficaria sem áudio nenhum.')
  passado.push(cap.pedacos)
  return lista
})

export const desfazerGravacao = (id, formato, video, n, pasta = PASTA_CANAIS) => mudarEdicao(id, formato, video, n, pasta, (_, passado) => {
  if (!passado.length) throw new ErroDeCanal('Não há o que desfazer.')
  return passado.pop()
})

export const voltarAoAutomatico = (id, formato, video, n, pasta = PASTA_CANAIS) => mudarEdicao(id, formato, video, n, pasta, (cap, passado) => {
  passado.push(cap.pedacos)
  return cap.automatico
})

export async function aprovarGravacao(id, formato, video, n, { aprovar = true, mesmoFaltando = false, revisao = null } = {}, pasta = PASTA_CANAIS) {
  const { voltar } = await podeMexer(id, formato, video, pasta)
  const s = await exigirCapitulo(id, video, n, pasta)
  exigirSolto(s)
  if (andamento.has(s.dir) || s.cap.chegando) throw new ErroDeCanal('Há uma gravação nova chegando neste capítulo. Espere terminar ou descarte o envio.')
  if (s.cap.textoHash !== s.textoHash) throw new ErroDeCanal('O roteiro deste capítulo mudou depois da gravação. Corte de novo antes de aprovar.')
  await comTranca(s.dir, async () => {
    const cap = await lerJson(join(s.dir, 'cap.json'), null)
    if (aprovar && revisao !== null && revisao !== cap.revisao) throw new ErroDeCanal('Esse áudio mudou em outra janela. Ouça de novo antes de aprovar.')
    const { faltam } = situacao(cap, cap.pedacos)
    if (aprovar && faltam && !mesmoFaltando) throw new ErroDeCanal(faltam === 1 ? 'Falta 1 frase do roteiro neste áudio.' : `Faltam ${faltam} frases do roteiro neste áudio.`)
    await gravarJson(join(s.dir, 'cap.json'), { ...cap, aprovado: aprovar ? hashDaEdicao(cap) : null })
  })
  await registrarAtividade(id, formato, video, aprovar ? `Áudio de "${s.titulo}" aprovado` : `Aprovação do áudio de "${s.titulo}" desfeita`, aprovar ? 'ok' : 'aviso', pasta)
  if (!aprovar) await voltar()
  return verGravacao(id, formato, video, pasta)
}

// ---------------------------------------------------------------- para a ressincronização (nucleo/edicao)
// O áudio final de cada capítulo aprovado: [{ n, titulo, textoHash, hash, arquivo, caminho, duracao, palavras, ouvido }]. `ouvido` é o que o Whisper já
// ouviu exatamente deste áudio (sem edição depois da conferência), ou null.
// `soAprovadas`: os capítulos já aprovados, para adiantar o render deles enquanto o Felipe revisa os outros.
export async function prepararGravadas(id, video, pasta = PASTA_CANAIS, { soAprovadas = false } = {}) {
  const todos = await capitulosDe(id, video, pasta)
  const lista = soAprovadas ? todos.filter(aprovada) : todos
  if (!soAprovadas && (!lista.length || !lista.every(aprovada))) throw new ErroDeCanal('Falta aprovar o áudio de algum capítulo.')
  const guardadas = await gravadasDe(id, video, pasta)
  return Promise.all(lista.map(async ({ n, titulo, textoHash, palavras, dir, cap }) => {
    const hash = hashDaEdicao(cap)
    const arquivo = `gravada-${hash}.flac`
    const caminho = join(dirVoz(id, video, pasta), arquivo)
    let duracao = guardadas.find((g) => g.hash === hash)?.duracao
    if (!duracao || !existsSync(caminho)) {
      const provisorio = join(dirVoz(id, video, pasta), `.${arquivo}`)
      duracao = await gravarCorte(join(dir, cap.original), cap.pedacos, provisorio)
      await trocar(provisorio, caminho)
    }
    const final = await lerJson(join(dir, 'final.json'), null)
    return { n, titulo, textoHash, hash, arquivo, caminho, duracao, palavras, ouvido: final?.hash === hashDosPedacos(cap.pedacos) && final.palavras.length ? final.palavras : null }
  }))
}

// A partir daqui a voz do vídeo é a do Felipe. É a última escrita da ressincronização: antes dela, o vídeo segue com a voz que tinha.
// `manter`: entram só estes capítulos; os que já estavam com a voz dele continuam com ela.
export async function usarGravadas(id, video, gravadas, pasta = PASTA_CANAIS, { manter = false } = {}) {
  const dir = dirVoz(id, video, pasta)
  const arq = join(dir, 'voz.json')
  const dados = await lerJson(arq, { capitulos: [] })
  const novas = gravadas.map(({ textoHash, hash, arquivo, duracao }) => ({ texto: textoHash, hash, arquivo, duracao }))
  const ficam = manter ? (dados.gravadas ?? []).filter((v) => !novas.some((g) => g.texto === v.texto)) : []
  await gravarJson(arq, { ...dados, gravadas: [...ficam, ...novas] })
  const valem = new Set([...ficam, ...novas].map((g) => g.arquivo))
  for (const a of await readdir(dir)) if (/^gravada-.*\.flac$/.test(a) && !valem.has(a)) await rm(join(dir, a), { force: true }).catch(() => {}) // refeito do original quando preciso
}

// A voz gravada que vale para um capítulo do roteiro de agora, se houver.
export function gravadaDaSecao(dados, dir, s) {
  const g = dados.gravadas?.find((x) => x.texto === hashDoTexto(s))
  return g && existsSync(join(dir, g.arquivo)) ? { hash: g.hash, arquivo: join(dir, g.arquivo) } : null
}

// ---------------------------------------------------------------- esteira
// O card só sai da Gravação com todos os capítulos aprovados.
antesDeSair('gravacao', async (id, formato, video, pasta) => formato === 'vertical' || gravacaoAprovada(id, video, pasta))

// Roteiro mudou depois da gravação: o corte é refeito sozinho sobre o mesmo original (o Felipe ouve e aprova de novo).
aoEntrarNoPasso('gravacao', async (id, formato, video, pasta) => {
  for (const s of await capitulosDe(id, video, pasta)) {
    if (!s.cap?.pedacos || s.cap.chegando || s.cap.textoHash === s.textoHash || andamento.has(s.dir)) continue
    await prepararDeNovo(id, formato, video, s.n, pasta)
  }
})

// Ao ligar: a gravação que estava sendo preparada continua; resto de envio pela metade sai.
export async function retomarGravacoes(pasta = PASTA_CANAIS) {
  for (const canal of await listar(pasta)) {
    if (canal.erro) continue
    for (const e of await pastasDeVideos(canal.id, pasta)) {
      const { formato } = await lerJson(join(e.dir, 'video.json'), {})
      if (formato !== 'horizontal') continue
      const raiz = join(e.dir, 'voz', 'gravacao')
      for (const c of (await readdir(raiz, { withFileTypes: true }).catch(() => [])).filter((x) => x.isDirectory())) {
        const dir = join(raiz, c.name)
        const cap = await lerJson(join(dir, 'cap.json'), null)
        for (const a of await readdir(dir)) if (/^\./.test(a) && a !== cap?.chegando?.arquivo) await rm(join(dir, a), { force: true })
        if (cap?.chegando && !cap.erro) comecar(canal.id, formato, e.name, dir, cap.titulo, pasta)
      }
    }
  }
}
