// Dados externos do vídeo: o canal declara no canal.toml um fornecedor (um módulo dele) e o núcleo cuida do resto, sem saber o assunto:
// pergunta ao Diretor o que o roteiro pede, busca com andamento na tela Fila, guarda na pasta do vídeo e entrega ao capítulo.
//   [dados.<formato>]  fornecedor = "caminho/dentro/do/canal.mjs"   (canal de um formato só pode usar [dados])
// O fornecedor exporta: nome, versao, instrucoes (texto para o Diretor), rotulo(pedido) e
//   buscar(pedido, { guardar, avisar(texto, pct) }) → { nome, dados, resumo, pecas }; sem o dado, falha com o motivo.
// Guardado em edicao/dados/: pedidos.json (o que o Diretor pediu), resultado.json, bruto/ (respostas da fonte, para retomar);
// o que a peça lê fica em public/dados/<nome>-<hash>.json, então o render não usa a internet.
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gravarJson, lerJson, semAcento, sha } from '@studio/base'
import { comTarefa } from '@studio/fila'

const MAX_PEDIDOS = 8

export async function fornecedorDoCanal(canal, formato, pasta) {
  const conf = canal.dados?.[formato] ?? (canal.formatos?.length === 1 ? canal.dados : null)
  if (!conf?.fornecedor) return null
  const raiz = resolve(pasta, canal.id)
  const arquivo = resolve(raiz, conf.fornecedor)
  const dentro = relative(raiz, arquivo)
  if (dentro.startsWith('..') || isAbsolute(dentro)) throw new Error('O fornecedor de dados precisa ficar dentro da pasta do canal.')
  if (!existsSync(arquivo)) throw new Error(`O fornecedor de dados "${conf.fornecedor}" não existe no canal.`)
  return import(pathToFileURL(arquivo).href)
}

function promptDosPedidos(fornecedor, capitulos, orientacao) {
  return `Você prepara o material de um vídeo. Há uma fonte de dados reais: ${fornecedor.nome}.

${fornecedor.instrucoes}

Leia os trechos e diga quais dados buscar. Só peça o que ajuda a mostrar o que a frase diz. É normal não pedir nada. No máximo ${MAX_PEDIDOS} pedidos; dois trechos que usam o mesmo dado repetem o mesmo pedido.
${orientacao ? `\nOrientação do vídeo:\n${orientacao}\n` : ''}
Trechos:
${JSON.stringify(capitulos.map((c) => ({ capitulo: c.n, titulo: c.titulo, trechos: c.takes.map((t) => ({ id: t.id, texto: t.texto, intencao: t.intencao })) })))}

Responda SOMENTE com JSON válido: {"pedidos":[{"capitulo":0,"trecho":"id do trecho","pedido":{...}}]} (lista vazia se nada servir).`
}

function lerPedidos(bruto, capitulos) {
  const i = bruto.indexOf('{')
  const f = bruto.lastIndexOf('}')
  if (i < 0 || f < i) throw new Error('O Diretor não devolveu os pedidos de dados.')
  const { pedidos } = JSON.parse(bruto.slice(i, f + 1))
  if (!Array.isArray(pedidos)) throw new Error('O Diretor não devolveu a lista de pedidos de dados.')
  return pedidos.filter((p) => p?.pedido && typeof p.pedido === 'object' && capitulos.some((c) => c.n === p.capitulo && c.takes.some((t) => t.id === p.trecho))).slice(0, MAX_PEDIDOS)
}

/**
 * Busca os dados que o roteiro pede. Nunca derruba a montagem: o que falhar volta em `erro`, com o motivo.
 * perguntar(prompt) → texto do Diretor; null quando o Claude não pode ser chamado (vale o que já foi pedido antes).
 * registrar(texto, tipo) → Atividade do vídeo. Devolve a lista [{ capitulo, trecho, pedido, arquivo, resumo, pecas } | { ..., erro }].
 */
export async function prepararDados({ canal, formato, pasta, dir, capitulos, orientacao = '', perguntar = null, registrar = async () => {}, avisar = () => {}, fornecedor: dado }) {
  const casa = join(dir, 'dados')
  let fornecedor
  let pedidos
  try {
    fornecedor = dado ?? (await fornecedorDoCanal(canal, formato, pasta))
    if (!fornecedor) return []
    await mkdir(casa, { recursive: true })
    await mkdir(join(dir, 'public', 'dados'), { recursive: true })
    const guardados = await lerJson(join(casa, 'pedidos.json'), null)
    const hash = sha(JSON.stringify([fornecedor.instrucoes, orientacao, capitulos.map((c) => [c.n, c.takes.map((t) => [t.id, t.texto])])]))
    pedidos = guardados?.pedidos ?? []
    if (perguntar && guardados?.hash !== hash) {
      avisar(`Vendo que dados o roteiro pede (${fornecedor.nome})`)
      pedidos = lerPedidos(await perguntar(promptDosPedidos(fornecedor, capitulos, orientacao)), capitulos)
      await gravarJson(join(casa, 'pedidos.json'), { hash, em: new Date().toISOString(), pedidos })
    }
  } catch (e) {
    await registrar(`Dados do vídeo: ${e.message}`, 'erro')
    return []
  }
  const antes = await lerJson(join(casa, 'resultado.json'), {})
  const prontos = {}
  for (const { pedido } of pedidos) {
    const chave = sha(JSON.stringify([fornecedor.versao, pedido]))
    if (prontos[chave]) continue
    if (antes[chave]?.arquivo && existsSync(join(dir, 'public', antes[chave].arquivo))) { prontos[chave] = antes[chave]; continue }
    const nome = `${fornecedor.nome}: ${fornecedor.rotulo(pedido)}`
    try {
      prontos[chave] = await comTarefa({ nome, canal: canal.id, tipo: 'dados' }, async (tarefa) => {
        const r = await fornecedor.buscar(pedido, { guardar: join(casa, 'bruto'), avisar: (texto, pct) => { tarefa.etapa(texto, pct); avisar(`${nome}. ${texto}`) } })
        const apelido = semAcento(r.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
        const arquivo = `dados/${apelido}-${sha(JSON.stringify(r.dados)).slice(0, 8)}.json` // o conteúdo no nome: dado novo é arquivo novo, e o render percebe
        await gravarJson(join(dir, 'public', arquivo), r.dados)
        return { arquivo, resumo: r.resumo, pecas: r.pecas ?? [] }
      })
      await registrar(`${nome}: dados guardados no vídeo`, 'info')
    } catch (e) {
      prontos[chave] = { erro: e.message }
      await registrar(`${nome}: sem dados. ${e.message}`, 'aviso')
    }
    await gravarJson(join(casa, 'resultado.json'), { ...antes, ...prontos })
  }
  return pedidos.map((p) => ({ ...p, ...prontos[sha(JSON.stringify([fornecedor.versao, p.pedido]))] }))
}

// O pedaço do prompt de um capítulo. Vazio quando o capítulo não tem pedido.
export function textoDosDados(dados, n) {
  const dele = dados.filter((d) => d.capitulo === n)
  if (!dele.length) return ''
  return `\nDados reais já buscados para este capítulo. Para mostrá-los, use uma das peças indicadas com o caminho do arquivo no campo "dados". Número na tela só o que está no resumo ou no arquivo (leia-o em public/ se precisar), e a fonte sempre aparece. Trecho sem dado não ganha gráfico: nunca invente nem estime.
${dele.map((d) => (d.arquivo ? `- Trecho ${d.trecho}: dados "${d.arquivo}" (peças: ${d.pecas.join(', ')})\n${d.resumo}` : `- Trecho ${d.trecho}: SEM DADO (${d.erro}). Não faça gráfico; mostre o trecho de outro jeito.`)).join('\n')}\n`
}

// Conferência da linha do tempo: arquivo de dados citado precisa existir em public/ do vídeo.
export function conferirDados(linha, pub) {
  const erros = []
  for (const c of linha?.cenas ?? []) {
    for (const v of Object.values(c.props ?? {})) {
      if (typeof v === 'string' && /^dados\//.test(v) && !(/^dados\/[a-z0-9-]+\.json$/.test(v) && existsSync(join(pub, v)))) erros.push(`A cena ${c.id} usa "${v}", que não existe em public/. Sem o dado não há gráfico: use outra peça.`)
    }
  }
  return erros
}
