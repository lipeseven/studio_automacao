// Ferramenta de capa. O tipo sai do roteiro: catálogo sequencial (capítulos explícitos) vira grade (um círculo por capítulo,
// com a arte do acervo e o nome embaixo); história corrida vira thumb (ver thumb.mjs). O canal só força o tipo se declarar
// tipo = "grade" | "thumb" em [capa] ou [capa.<formato>]; o estilo da thumb vem das mesmas tabelas.
// Núcleo sem assunto: o estilo (fonte, cores, colunas) vem do [capa] do canal.toml e a arte vem do acervo do canal.
// Guardado em dados/videos/<video>/capa/: capa.json (itens e ajustes) e capa.png. A aprovação mora no estado do roteiro.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { apagarNaoAprovados, caminhoDoItem, listarAcervo } from '@studio/acervo'
import { criarTranca, gravarJson, lerJson, semAcento, semAcento as sem } from '@studio/base'
import { ErroDeCanal, FORMATOS, ler, PASTA_CANAIS, pastaDoVideo } from '@studio/canais'
import { comTarefa, enfileirar } from '@studio/fila'
import { definirCapa, secoesDoRoteiro, verRoteiro } from '@studio/roteiro'
import { limparRodando, marcarRodando, registrarAtividade, verVideo } from '@studio/videos'
import sharp from 'sharp'
import { circulo, desenharCapa, layout } from './desenho.mjs'
import { CORES_DA_PALAVRA, desenharThumb, ESTILOS, MARCAS, motor, VISTAS } from './thumb.mjs'
import { verCorrecao } from './correcao.mjs'

export { motor } from './thumb.mjs'
export { decidirImagem, esperarCorrecoes, pedirCorrecao } from './correcao.mjs'

const dirDe = (id, video, pasta) => join(pastaDoVideo(id, video, pasta), 'capa')

const comTranca = criarTranca()

// O formato pode ter capa própria ([capa.horizontal]); o que ele não diz vem do [capa] do canal.
export const estiloDaCapa = (canal, formato) => ({ ...canal.capa, ...canal.capa?.[formato] })

// A letra dos nomes da grade: a de [capa]; com o arquivo declarado sem a família, vale a família de [video].
const letraDaGrade = (canal) => ({ fonte: canal.capa?.fonte, familia: canal.capa?.familia ?? canal.video?.familia })

// Títulos que são parte de uma história, não item de catálogo.
const GENERICOS = /^(introducao|intro|abertura|prologo|contexto|conclusao|encerramento|final|epilogo|outro|consideracoes finais|resumo|(parte|ato|capitulo)\s+\S+)$/

// Catálogo sequencial: dois ou mais capítulos com nome de item (curto antes da vírgula), e eles são a maioria dos títulos.
export function ehCatalogo(texto) {
  const titulos = secoesDoRoteiro(texto).map((s) => s.titulo).filter(Boolean)
  const itens = titulos.filter((t) => { const nome = semAcento(t.split(',')[0]).trim(); return !GENERICOS.test(nome) && nome.split(/\s+/).length <= 4 })
  return itens.length >= 2 && itens.length * 2 > titulos.length
}

export function tipoDaCapa(canal, formato, texto) {
  const { tipo } = estiloDaCapa(canal, formato)
  return tipo === 'grade' || tipo === 'thumb' ? tipo : ehCatalogo(texto) ? 'grade' : 'thumb'
}

// O mesmo, lendo o vídeo do disco. null enquanto não há roteiro.
export async function tipoDoVideo(id, video, pasta = PASTA_CANAIS) {
  const dir = pastaDoVideo(id, video, pasta)
  const texto = await readFile(join(dir, 'roteiro', 'roteiro.md'), 'utf8').catch(() => '')
  if (!texto.trim()) return null
  const { formato } = await lerJson(join(dir, 'video.json'), {})
  return tipoDaCapa(await ler(id, pasta), formato ?? 'horizontal', texto)
}

// Títulos dos capítulos: os mesmos que dividem o roteiro em seções.
// O título da seção pode trazer epíteto depois da vírgula ("Viktor, o Arauto das Máquinas"): ele só vale para a voz. Na capa, na esfera e na página do capítulo vai só o nome.
// A ligação roteiro↔capa é pelo nome: se um item da capa ("Zoe") abre o título ("Zoe, o aspecto do crepúsculo"), a seção é o capítulo desse item. Sem item que case, o nome é o que vem antes da primeira vírgula.
export function nomeDoCapitulo(titulo, nomes = []) {
  const t = semAcento(titulo)
  const casa = [...nomes].filter(Boolean).sort((a, b) => b.length - a.length).find((n) => { const s = semAcento(n); return t === s || (t.startsWith(s) && /^[\s,;:\-–—(]/.test(t.slice(s.length))) })
  return casa ?? String(titulo ?? '').split(',')[0].trim()
}
export const capitulosDoTexto = (texto, nomes = []) => secoesDoRoteiro(texto).filter((x) => x.titulo).map((x) => nomeDoCapitulo(x.titulo, nomes))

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

const renderizar = (id, dir, itens, pasta) => comTarefa({ nome: 'Capa: desenhando a grade', canal: id, tipo: 'capa' }, () => renderizarInterno(id, dir, itens, pasta))
async function renderizarInterno(id, dir, itens, pasta) {
  const canal = await ler(id, pasta)
  const estilo = canal.capa ?? {}
  const prontos = await Promise.all(itens.map(async (it) => ({ ...it, arquivo: it.item ? (await caminhoDoItem(id, it.item, 'arquivo', pasta))?.caminho ?? null : null })))
  const png = await desenharCapa(prontos, {
    largura: estilo.largura, altura: estilo.altura, fundo: estilo.fundo, corBorda: estilo.cor_borda, corTexto: estilo.cor_texto,
    borda: estilo.borda, maxColunas: estilo.max_colunas, ...letraDaGrade(canal),
  })
  await writeFile(join(dir, 'capa.png'), png)
}

const ajustes = (it) => ({ nome: it.nome, item: it.item ?? null, zoom: it.zoom ?? 1, x: it.x ?? null, y: it.y ?? null, manual: !!it.manual, extra: !!it.extra, ...(it.aConfirmar && { aConfirmar: it.aConfirmar }) })

// Ver (e manter em dia) a capa do vídeo: acompanha os capítulos do roteiro, guardando o que o Felipe já escolheu.
export async function verCapa(id, formato, video, pasta = PASTA_CANAIS) {
  const dadosDoVideo = await verVideo(id, formato, video, pasta)
  const roteiro = await verRoteiro(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  if (!roteiro.texto) return { disponivel: false, motivo: 'A capa nasce do roteiro: envie ou gere o roteiro primeiro.', itens: [], aprovada: false }
  const canal = await ler(id, pasta)
  if (tipoDaCapa(canal, formato, roteiro.texto) === 'thumb') return verThumb({ id, formato, video, pasta, dir, canal, titulo: dadosDoVideo.titulo, roteiro })
  return comTranca(dir, async () => {
    await mkdir(dir, { recursive: true })
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    // Voltando de thumb: os círculos que ele tinha ajustado estão guardados à parte.
    const trocouDeTipo = dados.tipo === 'thumb'
    const anteriores = trocouDeTipo ? dados.grade ?? [] : dados.itens
    const guardados = new Map(anteriores.map((i) => [sem(i.nome), i]))
    const nomes = capitulosDoTexto(roteiro.texto, anteriores.map((i) => i.nome))
    const lista = nomes.map((n) => guardados.get(sem(n)) ?? { nome: n })
    for (const extra of anteriores.filter((i) => i.extra && !nomes.some((n) => sem(n) === sem(i.nome)))) lista.push(extra)
    let mudou = trocouDeTipo || JSON.stringify(lista.map((i) => i.nome)) !== JSON.stringify(dados.itens.map((i) => i.nome))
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
      await gravarJson(join(dir, 'capa.json'), { itens: lista.map(ajustes), ...(dados.thumb && { thumb: dados.thumb }) })
      if (lista.length) await renderizar(id, dir, lista, pasta)
      if (mudou && (dados.itens.length || trocouDeTipo) && roteiro.capa === 'aprovada') {
        await definirCapa(id, formato, video, 'pendente', pasta)
        await registrarAtividade(id, formato, video, 'Capa voltou a pendente: os capítulos do roteiro mudaram', 'aviso', pasta)
      } else if (mudou && lista.length) {
        await registrarAtividade(id, formato, video, `Capa montada com ${lista.length} ${lista.length === 1 ? 'item' : 'itens'}`, 'ok', pasta)
      }
    }
    const feita = await stat(join(dir, 'capa.png')).catch(() => null)
    const situacao = (await verRoteiro(id, formato, video, pasta)).capa
    return { disponivel: true, correcao: await verCorrecao(dir), itens: lista.map(ajustes), aprovada: situacao === 'aprovada', versao: feita ? Math.round(feita.mtimeMs) : 0, tem: !!feita && lista.length > 0 }
  })
}

// A esfera de um capítulo (o mesmo círculo da capa: arte, recorte e anel) em PNG com fundo vazado, para o vídeo reaproveitar. null se o capítulo não tem arte.
export async function esferaDoCapitulo(id, video, titulo, diametro = 512, pasta = PASTA_CANAIS) {
  const canal = await ler(id, pasta)
  if ((await tipoDoVideo(id, video, pasta)) === 'thumb') return null
  const dados = await lerJson(join(dirDe(id, video, pasta), 'capa.json'), { itens: [] })
  const it = dados.itens.find((i) => sem(i.nome) === sem(nomeDoCapitulo(titulo, dados.itens.map((x) => x.nome))))
  if (!it?.item) return null
  const arquivo = (await caminhoDoItem(id, it.item, 'arquivo', pasta))?.caminho
  if (!arquivo) return null
  const estilo = canal.capa ?? {}
  return circulo(arquivo, diametro, { zoom: it.zoom ?? 1, x: it.x ?? null, y: it.y ?? null }, estilo.borda ?? 0.04, estilo.cor_borda ?? '#111')
}

// Muda o item N: trocar a arte do acervo, ajustar zoom e posição, ou voltar à escolha automática.
export async function editarCapa(id, formato, video, n, mudanca, pasta = PASTA_CANAIS) {
  await soGrade(id, video, pasta)
  await verCapa(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    const it = dados.itens[n]
    if (!it) throw new ErroDeCanal('Esse item da capa não existe.')
    // Imagem da internet ainda não confirmada que sai do círculo é apagada.
    const sobra = it.aConfirmar && (mudanca.automatico || mudanca.item !== undefined) ? it.item : null
    if (sobra) delete it.aConfirmar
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
    if (sobra && !dados.itens.some((i) => i.item === sobra)) await apagarNaoAprovados(id, [sobra], pasta)
  })
  const roteiro = await verRoteiro(id, formato, video, pasta)
  if (roteiro.capa === 'aprovada') await definirCapa(id, formato, video, 'pendente', pasta)
  if (!mudanca.vivo) await registrarAtividade(id, formato, video, `Capa: item ${n + 1} ajustado`, 'info', pasta) // arrastar no editor manda muitos pedidos; só o último entra no diário
  return verCapa(id, formato, video, pasta)
}

// Acrescenta (ou tira) um item à mão, para o que o roteiro não nomeia como capítulo.
export async function mudarItensDaCapa(id, formato, video, { adicionar, remover }, pasta = PASTA_CANAIS) {
  await soGrade(id, video, pasta)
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
      const [fora] = dados.itens.splice(remover, 1)
      if (fora.aConfirmar && !dados.itens.some((i) => i.item === fora.item)) await apagarNaoAprovados(id, [fora.item], pasta)
    }
    await gravarJson(join(dir, 'capa.json'), dados)
    if (dados.itens.length) await renderizar(id, dir, dados.itens, pasta)
  })
  await definirCapa(id, formato, video, 'pendente', pasta)
  return verCapa(id, formato, video, pasta)
}

export async function aprovarCapa(id, formato, video, aprovar = true, pasta = PASTA_CANAIS) {
  const capa = await verCapa(id, formato, video, pasta)
  if (aprovar && capa.renderizando) throw new ErroDeCanal('A capa ainda está sendo renderizada.')
  if (!capa.disponivel || (aprovar && !capa.tem)) throw new ErroDeCanal('Ainda não há capa para aprovar.')
  if (aprovar && (capa.thumb?.aConfirmar || capa.itens.some((i) => i.aConfirmar))) throw new ErroDeCanal('Há imagem da internet esperando você confirmar ou descartar.')
  await definirCapa(id, formato, video, aprovar ? 'aprovada' : 'pendente', pasta)
  await registrarAtividade(id, formato, video, aprovar ? 'Capa aprovada' : 'Aprovação da capa desfeita', aprovar ? 'ok' : 'info', pasta)
  return verCapa(id, formato, video, pasta)
}

// Uso do pedido de correção (correcao.mjs): muda os itens da grade sob a mesma tranca e redesenha.
export async function mexerNaGrade(id, formato, video, mexer, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
    await mexer(dados.itens)
    await gravarJson(join(dir, 'capa.json'), dados)
    if (dados.itens.length) await renderizar(id, dir, dados.itens, pasta)
  })
  if ((await verRoteiro(id, formato, video, pasta)).capa === 'aprovada') await definirCapa(id, formato, video, 'pendente', pasta)
}

export const pastaDaCapa = dirDe

// A marca de "a confirmar" da thumb (posta pela correção; tirada ao confirmar ou descartar).
export async function mexerNaThumb(id, formato, video, mexer, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'))
    await mexer(dados.thumb)
    await gravarJson(join(dir, 'capa.json'), dados)
  })
  return verCapa(id, formato, video, pasta)
}

// ---------------------------------------------------------------- thumb

async function soGrade(id, video, pasta) {
  if ((await tipoDoVideo(id, video, pasta)) === 'thumb') throw new ErroDeCanal('A capa deste formato é uma thumb: não tem itens por capítulo.')
}

const sha = (t) => createHash('sha1').update(t).digest('hex').slice(0, 16)
const emRender = new Map() // arquivo do render -> promessa em andamento
const falhas = new Map() // arquivo do render -> motivo

export async function modelosDaCapa(id, estilo, pasta = PASTA_CANAIS) {
  if (!estilo.modelos) return []
  const dir = join(pasta, id, 'acervo', estilo.modelos)
  const nomes = await readdir(dir).catch(() => [])
  return nomes.filter((n) => /\.(glb|gltf)$/i.test(n)).sort().map((n) => ({ id: n, nome: parse(n).name.replace(/_/g, ' '), arquivo: join(dir, n) }))
}

// O modelo que o título (vale mais) e o roteiro mais citam.
export function escolherModelo(modelos, titulo, texto) {
  const t = semAcento(titulo ?? '')
  const corpo = semAcento(texto ?? '')
  const pontos = (m) => semAcento(m.nome).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !/^\d+$/.test(p)).reduce((s, p) => s + (t.includes(p) ? 100 : 0) + corpo.split(p).length - 1, 0)
  return [...modelos].sort((a, b) => pontos(b) - pontos(a))[0]?.id ?? null
}

export function palavraDoTitulo(titulo) {
  const t = String(titulo ?? '').trim()
  if (/^por ?qu[eê](\s|$|\?)/i.test(t)) return 'POR QUÊ?'
  const palavras = t.split(/\s+/).map((p) => p.replace(/[^\p{L}\p{N}-]/gu, '')).filter((p) => p.length > 3)
  return (palavras.at(-1) ?? t).toUpperCase().slice(0, 24)
}

async function thumbAutomatica(id, estilo, titulo, texto, pasta) {
  const modelos = await modelosDaCapa(id, estilo, pasta)
  const nome = ESTILOS[estilo.estilo] ? estilo.estilo : 'perfil'
  // Sem modelo 3D no canal: a melhor imagem do acervo para alguma palavra do título (ou nenhuma, e a thumb sai só com a palavra).
  let item = null
  if (!modelos.length) {
    for (const p of String(titulo).split(/[^\p{L}\p{N}-]+/u).filter((x) => x.length > 3).reverse()) {
      if ((item = await escolherArte(id, p, new Set(), pasta))) break
    }
  }
  return { estilo: nome, palavra: palavraDoTitulo(titulo), rotulo: '', figura: modelos.length ? 'modelo' : 'acervo', modelo: escolherModelo(modelos, titulo, texto), item, vista: ESTILOS[nome].vista, virar: false, tamanho: 1, tamanhoTexto: 1, carro: { x: 0, y: 0 }, texto: { x: 0, y: 0 }, destaque: estilo.destaque ?? '#1dff4a', marcas: [] }
}

// De onde vem a figura: a imagem do acervo, ou o render do modelo (guardado pela combinação modelo + vista + luz).
async function figuraDaThumb(id, thumb, estilo, dir, pasta) {
  if (thumb.figura === 'acervo') {
    const arquivo = thumb.item ? (await caminhoDoItem(id, thumb.item, 'arquivo', pasta))?.caminho ?? null : null
    if (!arquivo || !(thumb.recorte ?? ESTILOS[thumb.estilo]?.recortar) || !(await sharp(arquivo).stats()).isOpaque) return { arquivo }
    const info = await stat(arquivo)
    const saida = join(dir, 'render', `recorte-${sha(JSON.stringify([thumb.item, info.size, info.mtimeMs]))}.png`)
    return { arquivo: saida, pedido: { entrada: await lidaEmPng(arquivo, saida), saida }, nome: 'arte', recorte: true }
  }
  const modelo = (await modelosDaCapa(id, estilo, pasta)).find((m) => m.id === thumb.modelo)
  if (!modelo) return { arquivo: null }
  const escuro = !!ESTILOS[thumb.estilo]?.escuro
  const info = await stat(modelo.arquivo)
  const script = await stat(new URL('./render3d.py', import.meta.url))
  const arquivo = join(dir, 'render', `${sha(JSON.stringify([modelo.id, info.size, info.mtimeMs, script.size, thumb.vista, !!thumb.virar, escuro]))}.png`)
  const pedido = { modelo: modelo.arquivo, saida: arquivo, vista: thumb.vista, virar: !!thumb.virar, escuro, largura: 2400, altura: 1350, amostras: 96 }
  return { arquivo, pedido, nome: modelo.nome }
}

// O Python não lê todo formato do acervo (avif): a entrada do recorte vai sempre em PNG.
async function lidaEmPng(arquivo, saida) {
  const entrada = saida.replace(/\.png$/, '.entrada.png')
  if (!(await stat(entrada).catch(() => null))) {
    await mkdir(join(entrada, '..'), { recursive: true })
    await sharp(await readFile(arquivo)).rotate().png().toFile(entrada)
  }
  return entrada
}

// O número sobe quando o desenho muda, para as thumbs já montadas serem refeitas.
const chaveDaThumb = (thumb, estilo) => sha(JSON.stringify([5, thumb, estilo.fonte, estilo.familia, estilo.largura, estilo.altura]))

async function compor(dir, dados, figura, estilo) {
  const caixas = {}
  const png = await desenharThumb(dados.thumb, figura, { fonte: estilo.fonte, familia: estilo.familia, largura: estilo.largura, altura: estilo.altura, caixas })
  await writeFile(join(dir, 'capa.png'), png)
  await gravarJson(join(dir, 'capa.json'), { ...dados, caixas, feita: chaveDaThumb(dados.thumb, estilo) })
  return caixas
}

// O render é pesado: entra na fila única e a tela acompanha; quando acaba, a capa é montada com o que estiver escolhido.
function renderizarModelo({ id, formato, video, pasta, dir, estilo }, fig) {
  if (emRender.has(fig.arquivo)) return
  falhas.delete(fig.arquivo)
  const texto = fig.recorte ? 'Tirando o fundo da arte da thumb' : 'Renderizando o modelo 3D da thumb'
  marcarRodando(id, video, 'roteiro', texto)
  const tarefa = enfileirar(async ({ etapa }) => {
    etapa(fig.recorte ? 'Recortando' : 'Blender', null)
    await (fig.recorte ? motor.recorte : motor.render)(fig.pedido)
  }, { nome: fig.recorte ? 'Thumb: tirar o fundo' : `Thumb: render 3D (${fig.nome})`, canal: id, tipo: 'capa' })
    .then(() => comTranca(dir, async () => {
      const dados = await lerJson(join(dir, 'capa.json'), null)
      if (!dados?.thumb) return
      const agora = await figuraDaThumb(id, dados.thumb, estilo, dir, pasta)
      if (agora.arquivo !== fig.arquivo) return // ele já escolheu outra combinação
      await compor(dir, dados, agora.arquivo, estilo)
      await registrarAtividade(id, formato, video, 'Thumb renderizada', 'ok', pasta)
    }))
    .catch(async (e) => {
      falhas.set(fig.arquivo, e.message)
      await registrarAtividade(id, formato, video, `Thumb: o render falhou (${e.message})`, 'erro', pasta).catch(() => {})
    })
    .finally(() => {
      emRender.delete(fig.arquivo)
      limparRodando(id, video, texto)
    })
  emRender.set(fig.arquivo, tarefa)
}

// Para os testes: espera os renders em andamento.
export const esperarRenders = () => Promise.all(emRender.values())

// Estilo da thumb: o que o canal declarar, no tamanho do formato. Sem nada declarado, valem os padrões de thumb.mjs.
const estiloDaThumb = (canal, formato) => ({ ...estiloDaCapa(canal, formato), largura: FORMATOS[formato].largura, altura: FORMATOS[formato].altura })

async function verThumb(ctx) {
  const { id, formato, video, pasta, dir, canal, titulo, roteiro } = ctx
  const estilo = estiloDaThumb(canal, formato)
  return comTranca(dir, async () => {
    await mkdir(dir, { recursive: true })
    let dados = await lerJson(join(dir, 'capa.json'), null)
    if (!dados?.thumb || dados.tipo !== 'thumb') {
      // Primeira thumb, ou o roteiro deixou de ser catálogo: os círculos ficam guardados e a aprovação antiga cai.
      const grade = dados?.itens ?? []
      dados = { tipo: 'thumb', itens: [], grade, thumb: dados?.thumb ?? (ctx.inicial ? await ctx.inicial(estilo) : await thumbAutomatica(id, estilo, titulo, roteiro.texto, pasta)), feita: null }
      await gravarJson(join(dir, 'capa.json'), dados)
      await rm(join(dir, 'capa.png'), { force: true })
      if (grade.length && roteiro.capa === 'aprovada') {
        await definirCapa(id, formato, video, 'pendente', pasta)
        await registrarAtividade(id, formato, video, 'Capa voltou a pendente: o roteiro agora pede uma thumb', 'aviso', pasta)
      }
    }
    const fig = await figuraDaThumb(id, dados.thumb, estilo, dir, pasta)
    const falta = fig.pedido && !(await stat(fig.arquivo).catch(() => null))
    let imagem = await stat(join(dir, 'capa.png')).catch(() => null)
    if (falta) {
      if (!falhas.has(fig.arquivo)) renderizarModelo({ id, formato, video, pasta, dir, estilo }, fig)
    } else if (!imagem || !dados.caixas || dados.feita !== chaveDaThumb(dados.thumb, estilo)) {
      dados.caixas = await comTarefa({ nome: 'Capa: montando a thumb', canal: id, tipo: 'capa' }, () => compor(dir, dados, fig.arquivo, estilo))
      dados.feita = chaveDaThumb(dados.thumb, estilo)
      imagem = await stat(join(dir, 'capa.png'))
    }
    const situacao = (await verRoteiro(id, formato, video, pasta)).capa
    return {
      disponivel: true, tipo: 'thumb', correcao: await verCorrecao(dir), itens: [], thumb: dados.thumb, caixas: dados.caixas ?? {}, aprovada: situacao === 'aprovada',
      versao: imagem ? Math.round(imagem.mtimeMs) : 0, temImagem: !!imagem, tem: !!imagem && !falta && dados.feita === chaveDaThumb(dados.thumb, estilo),
      renderizando: emRender.has(fig.arquivo), vazado: !!(dados.thumb.vazado ?? ESTILOS[dados.thumb.estilo]?.vazar), recortando: !!fig.recorte && emRender.has(fig.arquivo), recorte: !!(dados.thumb.recorte ?? ESTILOS[dados.thumb.estilo]?.recortar), cores: ESTILOS[dados.thumb.estilo]?.cor ? CORES_DA_PALAVRA : [], cor: dados.thumb.cor ?? ESTILOS[dados.thumb.estilo]?.cor ?? null, erro: (falta && falhas.get(fig.arquivo)) || '',
      estilos: Object.entries(ESTILOS).map(([k, v]) => ({ id: k, nome: v.nome })), vistas: VISTAS, tiposDeMarca: MARCAS,
      modelos: (await modelosDaCapa(id, estilo, pasta)).map(({ id: m, nome }) => ({ id: m, nome })),
    }
  })
}

const entre = (v, a, b, padrao) => (Number.isFinite(Number(v)) ? Math.min(Math.max(Number(v), a), b) : padrao)
const ponto = (p, atual) => (p ? { x: entre(p.x, -0.6, 0.6, atual?.x ?? 0), y: entre(p.y, -0.6, 0.6, atual?.y ?? 0) } : atual)

// Muda a thumb: estilo, palavra, rótulo, figura, posição, tamanho, marcas. { automatico: true } volta ao começo; { tentar: true } repete o render que falhou.
export async function editarThumb(id, formato, video, mudanca, pasta = PASTA_CANAIS, b = false) {
  const ver = b ? verCapaB : verCapa
  const antes = await ver(id, formato, video, pasta)
  if (antes.tipo !== 'thumb') throw new ErroDeCanal('A capa deste formato não é uma thumb.')
  const canal = await ler(id, pasta)
  const estilo = estiloDaThumb(canal, formato)
  const dir = b ? dirDaB(id, video, pasta) : dirDe(id, video, pasta)
  let mudou = false
  let sobra = null // imagem da internet não confirmada que deixou de ser a figura
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'capa.json'))
    if (mudanca.tentar) {
      falhas.delete((await figuraDaThumb(id, dados.thumb, estilo, dir, pasta)).arquivo)
      return
    }
    let t = { ...dados.thumb }
    if (mudanca.automatico) {
      const { titulo } = await verVideo(id, formato, video, pasta)
      const { texto } = await verRoteiro(id, formato, video, pasta)
      t = b ? await thumbB(id, estilo, titulo, texto, video, pasta) : await thumbAutomatica(id, estilo, titulo, texto, pasta)
    } else {
      if (mudanca.estilo !== undefined) {
        if (!ESTILOS[mudanca.estilo]) throw new ErroDeCanal('Estilo de thumb desconhecido.')
        // Estilo novo traz a vista e as posições dele; palavra e figura continuam.
        delete t.recorte
        delete t.vazado
        delete t.rotuloPos
        Object.assign(t, { estilo: mudanca.estilo, vista: ESTILOS[mudanca.estilo].vista, carro: { x: 0, y: 0 }, texto: { x: 0, y: 0 }, tamanho: 1, tamanhoTexto: 1 })
      }
      if (mudanca.palavra !== undefined) t.palavra = String(mudanca.palavra).slice(0, 24)
      if (mudanca.rotulo !== undefined) t.rotulo = String(mudanca.rotulo).slice(0, 30)
      if (mudanca.modelo !== undefined) {
        if (!(await modelosDaCapa(id, estilo, pasta)).some((m) => m.id === mudanca.modelo)) throw new ErroDeCanal('Esse modelo não está no acervo.')
        Object.assign(t, { modelo: mudanca.modelo, figura: 'modelo' })
      }
      if (mudanca.figura === 'modelo' || mudanca.figura === 'acervo') t.figura = mudanca.figura
      if (mudanca.item !== undefined) {
        if (mudanca.item && !(await caminhoDoItem(id, mudanca.item, 'arquivo', pasta))) throw new ErroDeCanal('Essa imagem não está mais no acervo.')
        Object.assign(t, { item: mudanca.item || null, figura: 'acervo', foco: null })
      }
      if (mudanca.vista !== undefined) {
        if (!VISTAS[mudanca.vista]) throw new ErroDeCanal('Vista desconhecida.')
        t.vista = mudanca.vista
      }
      if (mudanca.virar !== undefined) t.virar = !!mudanca.virar
      if (mudanca.recorte !== undefined) t.recorte = !!mudanca.recorte
      if (mudanca.vazado !== undefined) t.vazado = !!mudanca.vazado
      if (mudanca.espelhar !== undefined) t.espelhar = !!mudanca.espelhar
      if (mudanca.rotuloPos !== undefined) t.rotuloPos = mudanca.rotuloPos ? { x: entre(mudanca.rotuloPos.x, 0, 1, 0.5), y: entre(mudanca.rotuloPos.y, 0, 1, 0.2) } : null
      if (mudanca.tamanhoRotulo !== undefined) t.tamanhoRotulo = entre(mudanca.tamanhoRotulo, 0.5, 3, t.tamanhoRotulo ?? 1)
      if (/^#[0-9a-f]{6}$/i.test(mudanca.corRotulo ?? '')) t.corRotulo = mudanca.corRotulo
      if (CORES_DA_PALAVRA.includes(mudanca.cor)) t.cor = mudanca.cor
      if (mudanca.tamanho !== undefined) t.tamanho = entre(mudanca.tamanho, 0.5, 1.8, t.tamanho)
      if (mudanca.tamanhoTexto !== undefined) t.tamanhoTexto = entre(mudanca.tamanhoTexto, 0.5, 1.2, t.tamanhoTexto)
      t.carro = ponto(mudanca.carro, t.carro)
      t.texto = ponto(mudanca.texto, t.texto)
      if (mudanca.destaque !== undefined && /^#[0-9a-f]{6}$/i.test(mudanca.destaque)) t.destaque = mudanca.destaque
      if (mudanca.marcas !== undefined) {
        t.marcas = [].concat(mudanca.marcas).slice(0, 8).filter((m) => MARCAS[m?.tipo]).map((m) => ({ tipo: m.tipo, x: entre(m.x, 0, 1, 0.5), y: entre(m.y, 0, 1, 0.5), t: entre(m.t, 0.4, 2.5, 1), ...(m.giro && { giro: entre(m.giro, -180, 180, 0) }), ...(m.lx && { lx: entre(m.lx, 0.2, 5, 1) }), ...(m.ly && { ly: entre(m.ly, 0.2, 5, 1) }), ...(/^#[0-9a-f]{6}$/i.test(m.cor ?? '') && { cor: m.cor }) }))
      }
    }
    const antiga = dados.thumb
    if (antiga.aConfirmar && (mudanca.automatico || (mudanca.item !== undefined && t.item !== antiga.item))) {
      sobra = antiga.item
      delete t.aConfirmar
    }
    mudou = JSON.stringify(t) !== JSON.stringify(dados.thumb)
    if (mudou) await gravarJson(join(dir, 'capa.json'), { ...dados, thumb: t })
  })
  if (sobra) await apagarNaoAprovados(id, [sobra], pasta)
  if (mudou) {
    // A capa B é só do teste no YouTube: não mexe na aprovação da capa do vídeo.
    if (!b && (await verRoteiro(id, formato, video, pasta)).capa === 'aprovada') await definirCapa(id, formato, video, 'pendente', pasta)
    await registrarAtividade(id, formato, video, b ? 'Capa B ajustada' : 'Thumb ajustada', 'info', pasta)
  }
  return ver(id, formato, video, pasta)
}

export async function imagemDaCapa(id, video, pasta = PASTA_CANAIS, b = false) {
  return join(b ? dirDaB(id, video, pasta) : dirDe(id, video, pasta), 'capa.png')
}

// ---------------------------------------------------------------- capa B (teste A/B do YouTube)

const dirDaB = (id, video, pasta) => join(dirDe(id, video, pasta), 'b')

// Começa bem diferente da capa do vídeo: da grade sai uma thumb com o primeiro item em tela cheia; de uma thumb, outro estilo.
async function thumbB(id, estilo, titulo, texto, video, pasta) {
  const a = await lerJson(join(dirDe(id, video, pasta), 'capa.json'), { itens: [] })
  if (a.tipo === 'thumb' && a.thumb) {
    const nomes = Object.keys(ESTILOS)
    const outro = nomes[(nomes.indexOf(a.thumb.estilo) + 1) % nomes.length]
    const { aConfirmar, ...base } = a.thumb
    return { ...base, estilo: outro, vista: ESTILOS[outro].vista, carro: { x: 0, y: 0 }, texto: { x: 0, y: 0 }, tamanho: 1, tamanhoTexto: 1 }
  }
  const limpo = String(titulo).replace(/\([^)]*\)/g, ' ').replace(/(explicad[oa]s?|explicando|em \S+ minutos)/giu, ' ')
  const emCaixaAlta = limpo.split(/\s+/).find((p) => /^\p{Lu}{4,}$/u.test(p))
  const primeiro = a.itens.find((i) => i.item && !i.aConfirmar)
  return { ...(await thumbAutomatica(id, estilo, limpo, texto, pasta)), palavra: emCaixaAlta ?? palavraDoTitulo(limpo), ...(primeiro && { estilo: 'cartaz', vista: ESTILOS.cartaz.vista, figura: 'acervo', item: primeiro.item, foco: primeiro.x == null ? null : { x: primeiro.x, y: primeiro.y } }) }
}

export async function verCapaB(id, formato, video, pasta = PASTA_CANAIS) {
  const { titulo } = await verVideo(id, formato, video, pasta)
  const roteiro = await verRoteiro(id, formato, video, pasta)
  if (!roteiro.texto) throw new ErroDeCanal('A capa nasce do roteiro: este vídeo ainda não tem um.')
  const canal = await ler(id, pasta)
  return verThumb({ id, formato, video, pasta, dir: dirDaB(id, video, pasta), canal, titulo, roteiro, inicial: (estilo) => thumbB(id, estilo, titulo, roteiro.texto, video, pasta) })
}

// Dados e imagem da câmera da capa (abertura e transição de capítulos): a capa em alta resolução e, por item, onde a câmera fecha.
// x, y: centro do círculo + nome, em fração da imagem; alto: altura do conjunto em fração da imagem; zoom: o mesmo em todos os itens (o conjunto ocupa a altura da tela com 8 px de margem).
export async function cameraDaCapa(id, video, pasta = PASTA_CANAIS) {
  const canal = await ler(id, pasta)
  const estilo = canal.capa ?? {}
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
  if (!dados.itens.length || (await tipoDoVideo(id, video, pasta)) === 'thumb') return null
  const L = estilo.largura ?? 1920
  const A = estilo.altura ?? 1080
  const maxColunas = estilo.max_colunas ?? 5
  const nomes = dados.itens.map((i) => i.nome)
  const g1 = layout(dados.itens.length, { largura: L, altura: A, maxColunas, nomes })
  const zoom = (1 - 16 / A) / ((g1.d + g1.folga + g1.blocoNome) / A)
  const escala = Math.min(4, Math.max(2, Math.ceil(zoom * 1.15)))
  const g = layout(dados.itens.length, { largura: L * escala, altura: A * escala, maxColunas, nomes })
  const alto = g.d + g.folga + g.blocoNome
  const arquivo = join(dir, 'capa-camera.png')
  const origem = await stat(join(dir, 'capa.png')).catch(() => null)
  const feita = await stat(arquivo).catch(() => null)
  if (!feita || (origem && feita.mtimeMs < origem.mtimeMs)) {
    const prontos = await Promise.all(dados.itens.map(async (it) => ({ ...it, arquivo: it.item ? (await caminhoDoItem(id, it.item, 'arquivo', pasta))?.caminho ?? null : null })))
    const png = await comTarefa({ nome: 'Capa: desenhando a câmera em alta', canal: id, tipo: 'capa' }, () => desenharCapa(prontos, { largura: L * escala, altura: A * escala, fundo: estilo.fundo, corBorda: estilo.cor_borda, corTexto: estilo.cor_texto, borda: estilo.borda, maxColunas, ...letraDaGrade(canal) }))
    await writeFile(arquivo, png)
  }
  // Mede o que está de fato desenhado (do topo do círculo ao pé das letras do nome): a câmera enquadra isso, com 8 px de margem em cima e embaixo.
  // Com mais de uma linha, a janela não passa da metade do vão entre elas: pedaço da linha vizinha contava como parte do ícone e o zoom saía menor.
  const variasLinhas = new Set(g.posicoes.map((p) => p.y)).size > 1
  const folgaDeMedida = variasLinhas ? Math.floor(g.entreLinhas / 2) : Math.round(alto * 0.15)
  const medidas = await Promise.all(g.posicoes.map(async (p) => {
    const top = Math.max(0, p.y - folgaDeMedida)
    const altura = Math.min(A * escala, p.y + alto + folgaDeMedida) - top
    const esq = Math.max(0, Math.round(p.cx - g.celula / 2))
    const { data, info } = await sharp(arquivo).extract({ left: esq, top, width: Math.min(g.celula, L * escala - esq), height: altura }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    let primeira = -1
    let ultima = -1
    for (let y = 0; y < info.height; y++) {
      let achou = false
      for (let x = 0; x < info.width && !achou; x++) {
        const o = (y * info.width + x) * 3
        if (data[o] < 225 || data[o + 1] < 225 || data[o + 2] < 225) achou = true
      }
      if (achou) { if (primeira < 0) primeira = y; ultima = y }
    }
    if (primeira < 0) return { topo: p.y, fundo: p.y + alto }
    return { topo: top + primeira, fundo: top + ultima + 1 }
  }))
  const maior = Math.max(...medidas.map((m) => m.fundo - m.topo))
  const itens = dados.itens.map((it, i) => ({ nome: it.nome, tem: !!it.item, x: g.posicoes[i].cx / (L * escala), y: (medidas[i].topo + medidas[i].fundo) / 2 / (A * escala), alto: maior / (A * escala) }))
  const zoomFinal = (1 - 16 / A) / (maior / (A * escala))
  const versao = Math.round((await stat(arquivo)).mtimeMs)
  return { arquivo, itens, zoom: zoomFinal, escala, largura: L, altura: A, versao, nomes, fundo: estilo.fundo ?? '#ffffff' }
}
