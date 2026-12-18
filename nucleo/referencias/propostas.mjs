// Propostas de estilo: o que as análises de referência sugerem adotar. O Felipe decide; só o adotado
// entra na folha_estilo.md (repertório do canal). Nada aqui conhece canal: recebe a pasta `referencias/`.
//
// Cada análise grava <ref>/propostas.json: [{ "secao", "titulo", "texto" }]. O sistema junta tudo em
// <refs>/propostas.json, que guarda a decisão de cada item. Item descartado não volta a ser proposto.
import { createHash } from 'node:crypto'
import { readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ErroDeCanal } from '@studio/canais'

export const ESTADOS = ['pendente', 'adotada', 'descartada', 'depois']

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
export const idDe = (titulo) => createHash('sha1').update(norm(titulo)).digest('hex').slice(0, 10)
const limpo = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

// Uma tarefa por vez em cada pasta, para duas decisões seguidas não se atropelarem.
const filas = new Map()
const exclusivo = (raiz, tarefa) => {
  const pronta = (filas.get(raiz) ?? Promise.resolve()).then(tarefa)
  filas.set(raiz, pronta.catch(() => {}))
  return pronta
}

const arquivo = (raiz) => join(raiz, 'propostas.json')

async function ler(raiz) {
  try {
    return JSON.parse(await readFile(arquivo(raiz), 'utf8'))
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
}

async function gravar(raiz, dados) {
  const novo = `${arquivo(raiz)}.novo`
  await writeFile(novo, JSON.stringify(dados, null, 2) + '\n')
  for (let i = 1; ; i++) {
    try {
      return await rename(novo, arquivo(raiz))
    } catch (e) {
      if (i > 5) throw e
      await new Promise((ok) => setTimeout(ok, 40 * i))
    }
  }
}

// Lê a folha_estilo.md antiga (um item por linha, com [REF id]) e devolve propostas.
export function lerFolha(texto) {
  const itens = []
  let secao = 'Geral'
  let refDaSecao = []
  const refsDe = (linha) => [...linha.matchAll(/\[REF ([\w-]{11})\]/g)].map((m) => m[1])
  for (const linha of texto.split(/\r?\n/)) {
    const h = linha.match(/^##\s+(.+)/)
    if (h) {
      secao = h[1].trim()
      refDaSecao = []
      continue
    }
    const item = linha.match(/^-\s+\*\*(.+?)\*\*\s*(.*)$/)
    if (!item) {
      if (linha.trim() && !linha.startsWith('#') && secao !== 'Geral') refDaSecao = refsDe(linha).length ? refsDe(linha) : refDaSecao
      continue
    }
    const titulo = limpo(item[1].replace(/[.:]\s*$/, ''), 160)
    const resto = item[2].replace(/\s*\[REF [\w-]{11}\]/g, '')
    const refs = refsDe(linha)
    itens.push({ secao, titulo, texto: limpo(resto, 1200), refs: refs.length ? refs : refDaSecao })
  }
  return itens
}

// Momentos de vídeo: no máximo 3 por técnica e por vídeo, de 2 a 10 s cada.
function momentosValidos(lista, ref) {
  return (Array.isArray(lista) ? lista : [])
    .map((m) => ({ ref, inicio: Math.round(Number(m?.inicio) * 10) / 10, fim: Math.round(Number(m?.fim) * 10) / 10 }))
    .filter((m) => m.inicio >= 0 && m.fim - m.inicio >= 2)
    .map((m) => ({ ...m, fim: Math.min(m.fim, m.inicio + 10) }))
    .slice(0, 3)
}

function juntar(dados, novas, ref) {
  let achou = 0
  for (const n of novas) {
    const titulo = limpo(n.titulo, 160)
    if (!titulo) continue
    const id = idDe(titulo)
    const refs = [...new Set([...(n.refs ?? []), ...(ref ? [ref] : [])])]
    const momentos = ref ? momentosValidos(n.momentos, ref) : []
    const igual = dados.itens.find((i) => i.id === id)
    if (igual) {
      // Vídeo novo trouxe de volta o que o Felipe descartou: volta para decidir, lembrando do descarte.
      if (igual.estado === 'descartada' && ref && !igual.refs.includes(ref)) {
        igual.reaparecida = { descartadaCom: [...igual.refs], novoEm: ref }
        igual.estado = 'pendente'
        achou++
      }
      igual.refs = [...new Set([...igual.refs, ...refs])]
      if (momentos.length) igual.momentos = [...(igual.momentos ?? []).filter((m) => m.ref !== ref), ...momentos]
      continue
    }
    dados.itens.push({ id, secao: limpo(n.secao, 80) || 'Geral', titulo, texto: limpo(n.texto, 1200), refs, momentos, estado: 'pendente', criado: new Date().toISOString() })
    achou++
  }
  return achou
}

function escreverFolha(itens) {
  const secoes = new Map()
  for (const i of itens.filter((x) => x.estado === 'adotada')) secoes.set(i.secao, [...(secoes.get(i.secao) ?? []), i])
  const partes = [
    '# Folha de estilo',
    '',
    'Repertório aprovado pelo Felipe, não regra. Daqui o diretor tira ideias; só o que ele promover vai para `regras.md`.',
    'Siga a intenção de cada técnica, não o detalhe: o diretor tem liberdade para variar (inverter a direção, trocar o efeito, combinar, criar algo novo) e deve variar, para o vídeo não ficar repetitivo nem previsível. A observação do Felipe em um item vale à risca.',
    'Cada item traz a etiqueta da referência de onde veio. A análise completa fica em `<id>/analise.md`.',
  ]
  for (const [secao, lista] of secoes) {
    partes.push('', `## ${secao}`)
    for (const i of lista) {
      const titulo = /[.:!?]$/.test(i.titulo) ? i.titulo : `${i.titulo}.`
      const nota = i.nota ? ` _Obs. do Felipe: ${i.nota}_` : ''
      partes.push(`- **${titulo}** ${i.texto}${nota}${i.refs.length ? ` [REF ${i.refs.join(', ')}]` : ''}`.trimEnd())
    }
  }
  return partes.join('\n') + '\n'
}

// Traz para o arquivo central o que as análises propuseram e ainda não entrou; na primeira vez,
// converte a folha_estilo.md que já existia em propostas para o Felipe decidir.
async function sincronizar(raiz) {
  let dados = await ler(raiz)
  let mudou = false
  if (!dados) {
    dados = { itens: [], importadas: [] }
    const folha = await readFile(join(raiz, 'folha_estilo.md'), 'utf8').catch(() => '')
    const antigas = lerFolha(folha)
    if (antigas.length) {
      juntar(dados, antigas)
      await writeFile(join(raiz, 'folha_estilo.md'), escreverFolha([]))
    }
    mudou = true
  }
  const entradas = await readdir(raiz, { withFileTypes: true }).catch(() => [])
  for (const e of entradas.filter((x) => x.isDirectory() && !dados.importadas.includes(x.name))) {
    const novas = await readFile(join(raiz, e.name, 'propostas.json'), 'utf8')
      .then((t) => JSON.parse(t))
      .catch(() => null)
    if (!Array.isArray(novas)) continue
    juntar(dados, novas, e.name)
    dados.importadas.push(e.name)
    mudou = true
  }
  if (mudou) await gravar(raiz, dados)
  return dados
}

const nomeDoClipe = (item, ref, k) => `${item.id}_${k}.mp4`
const pastaDeClipes = (raiz, ref) => join(raiz, ref, 'clipes')
const momentosDoItem = (item) => {
  const contagem = {}
  return (item.momentos ?? []).map((m) => ({ ...m, arquivo: nomeDoClipe(item, m.ref, (contagem[m.ref] = (contagem[m.ref] ?? -1) + 1)) }))
}

async function apagarClipes(raiz, item) {
  for (const m of momentosDoItem(item)) await rm(join(pastaDeClipes(raiz, m.ref), m.arquivo), { force: true })
}

export const listarPropostas = (raiz) =>
  exclusivo(raiz, async () => {
    const { itens } = await sincronizar(raiz)
    return Promise.all(
      itens.map(async (i) => {
        const clipes = []
        if (i.estado === 'pendente' || i.estado === 'depois') {
          for (const m of momentosDoItem(i)) {
            if ((await stat(join(pastaDeClipes(raiz, m.ref), m.arquivo)).catch(() => null))?.size > 0) clipes.push(m)
          }
        }
        return { ...i, clipes }
      }),
    )
  })

// Momentos de vídeo de uma referência que ainda precisam de clipe (só de propostas ainda abertas).
export const momentosPendentes = (raiz, ref) =>
  exclusivo(raiz, async () => {
    const { itens } = await sincronizar(raiz)
    const faltam = []
    for (const i of itens.filter((x) => x.estado === 'pendente' || x.estado === 'depois')) {
      for (const m of momentosDoItem(i).filter((x) => x.ref === ref)) {
        if (!(await stat(join(pastaDeClipes(raiz, ref), m.arquivo)).catch(() => null))) faltam.push(m)
      }
    }
    return faltam
  })

// [{ titulo, momentos: [{ inicio, fim }] }] de uma referência, casando com as propostas pelo título.
export const registrarMomentos = (raiz, ref, lista) =>
  exclusivo(raiz, async () => {
    const dados = await sincronizar(raiz)
    for (const n of Array.isArray(lista) ? lista : []) {
      const item = dados.itens.find((i) => i.id === idDe(n?.titulo ?? ''))
      const momentos = momentosValidos(n?.momentos, ref)
      if (item && momentos.length) item.momentos = [...(item.momentos ?? []).filter((m) => m.ref !== ref), ...momentos]
    }
    await gravar(raiz, dados)
  })

export const contarPropostas = (raiz) => listarPropostas(raiz).then((itens) => itens.filter((i) => i.estado === 'pendente').length)

// Observação curta do Felipe sobre a proposta; vai junto para a folha quando ela é adotada.
export const anotarProposta = (raiz, id, nota) =>
  exclusivo(raiz, async () => {
    const dados = await sincronizar(raiz)
    const item = dados.itens.find((i) => i.id === id)
    if (!item) throw new ErroDeCanal('Essa proposta não existe mais.')
    const limpa = limpo(nota, 200)
    if (limpa) item.nota = limpa
    else delete item.nota
    await gravar(raiz, dados)
    if (item.estado === 'adotada') await writeFile(join(raiz, 'folha_estilo.md'), escreverFolha(dados.itens))
  })

export const decidirProposta = (raiz, id, estado) =>
  exclusivo(raiz, async () => {
    if (!ESTADOS.includes(estado)) throw new ErroDeCanal('Decisão inválida.')
    const dados = await sincronizar(raiz)
    const item = dados.itens.find((i) => i.id === id)
    if (!item) throw new ErroDeCanal('Essa proposta não existe mais.')
    item.estado = estado
    if (estado !== 'pendente') delete item.reaparecida
    // Decidido o item, o vídeo dele não serve mais.
    if (estado === 'adotada' || estado === 'descartada') await apagarClipes(raiz, item)
    await gravar(raiz, dados)
    await writeFile(join(raiz, 'folha_estilo.md'), escreverFolha(dados.itens))
  })
