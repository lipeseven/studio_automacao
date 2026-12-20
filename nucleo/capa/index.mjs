// Ferramenta de capa em grade: um círculo por capítulo do roteiro, com a arte do acervo e o nome embaixo.
// Núcleo sem assunto: o estilo (fonte, cores, colunas) vem do [capa] do canal.toml e a arte vem do acervo do canal.
// Guardado em dados/videos/<video>/capa/: capa.json (itens e ajustes) e capa.png. A aprovação mora no estado do roteiro.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { caminhoDoItem, listarAcervo } from '@studio/acervo'
import { ErroDeCanal, ler, PASTA_CANAIS } from '@studio/canais'
import { comTarefa } from '@studio/fila'
import { definirCapa, secoesDoRoteiro, verRoteiro } from '@studio/roteiro'
import { registrarAtividade, verVideo } from '@studio/videos'
import sharp from 'sharp'
import { circulo, desenharCapa, layout } from './desenho.mjs'

const dirDe = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video, 'capa')
const lerJson = (arquivo, padrao) => readFile(arquivo, 'utf8').then((t) => JSON.parse(t)).catch(() => padrao)
const gravarJson = (arquivo, dados) => writeFile(arquivo, JSON.stringify(dados, null, 2) + '\n')

const trancas = new Map()
const comTranca = (chave, tarefa) => {
  const vez = (trancas.get(chave) ?? Promise.resolve()).then(tarefa)
  trancas.set(chave, vez.catch(() => {}))
  return vez
}

// Títulos dos capítulos: os mesmos que dividem o roteiro em seções.
// O título da seção pode trazer epíteto depois da vírgula ("Viktor, o Arauto das Máquinas"): ele só vale para a voz. Na capa, na esfera e na página do capítulo vai só o nome.
// A ligação roteiro↔capa é pelo nome: se um item da capa ("Zoe") abre o título ("Zoe, o aspecto do crepúsculo"), a seção é o capítulo desse item. Sem item que case, o nome é o que vem antes da primeira vírgula.
const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function nomeDoCapitulo(titulo, nomes = []) {
  const t = semAcento(titulo)
  const casa = [...nomes].filter(Boolean).sort((a, b) => b.length - a.length).find((n) => { const s = semAcento(n); return t === s || (t.startsWith(s) && /^[\s,;:\-–—(]/.test(t.slice(s.length))) })
  return casa ?? String(titulo ?? '').split(',')[0].trim()
}
export const capitulosDoTexto = (texto, nomes = []) => secoesDoRoteiro(texto).filter((x) => x.titulo).map((x) => nomeDoCapitulo(x.titulo, nomes))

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

const renderizar = (id, dir, itens, pasta) => comTarefa({ nome: 'Capa: desenhando a grade', canal: id, tipo: 'capa' }, () => renderizarInterno(id, dir, itens, pasta))
async function renderizarInterno(id, dir, itens, pasta) {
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
    const nomes = capitulosDoTexto(roteiro.texto, dados.itens.map((i) => i.nome))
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

// A esfera de um capítulo (o mesmo círculo da capa: arte, recorte e anel) em PNG com fundo vazado, para o vídeo reaproveitar. null se o capítulo não tem arte.
export async function esferaDoCapitulo(id, video, titulo, diametro = 512, pasta = PASTA_CANAIS) {
  const canal = await ler(id, pasta)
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

// Dados e imagem da câmera da capa (abertura e transição de capítulos): a capa em alta resolução e, por item, onde a câmera fecha.
// x, y: centro do círculo + nome, em fração da imagem; alto: altura do conjunto em fração da imagem; zoom: o mesmo em todos os itens (o conjunto ocupa a altura da tela com 8 px de margem).
export async function cameraDaCapa(id, video, pasta = PASTA_CANAIS) {
  const canal = await ler(id, pasta)
  const estilo = canal.capa ?? {}
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'capa.json'), { itens: [] })
  if (!dados.itens.length) return null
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
    const png = await comTarefa({ nome: 'Capa: desenhando a câmera em alta', canal: id, tipo: 'capa' }, () => desenharCapa(prontos, { largura: L * escala, altura: A * escala, fundo: estilo.fundo, corBorda: estilo.cor_borda, corTexto: estilo.cor_texto, borda: estilo.borda, maxColunas, fonte: estilo.fonte }))
    await writeFile(arquivo, png)
  }
  // Mede o que está de fato desenhado (do topo do círculo ao pé das letras do nome): a câmera enquadra isso, com 8 px de margem em cima e embaixo.
  const folgaDeMedida = Math.round(alto * 0.15)
  const medidas = await Promise.all(g.posicoes.map(async (p) => {
    const top = Math.max(0, p.y - folgaDeMedida)
    const altura = Math.min(A * escala - top, alto + folgaDeMedida * 2)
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
