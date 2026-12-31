// Chat da Oficina (botão flutuante). Quem conversa é o Sonnet, sem ferramentas; quando o pedido é uma correção do vídeo aberto,
// ele só a descreve e o Felipe confirma no botão: aí o Diretor (Opus) aplica no vídeo inteiro (corrigirVideo).
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gravarJson, lerJson } from '@studio/base'
import { ErroDeCanal, exigirCanal, PASTA_CANAIS, pastaDoVideo } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar } from '@studio/fila'
import { verVideo } from '@studio/videos'
import { corrigirVideo, desfazerCorrecaoDoChat } from './index.mjs'
import { numerarCenas } from './cartoes.mjs'

const PASTA_DO_CHAT = join(fileURLToPath(new URL('../../', import.meta.url)), 'dados', 'chat')
const vivos = new Set() // respostas e correções em andamento neste servidor
let fila = Promise.resolve()

function onde({ canal = '', formato = '', video = '' }) {
  for (const v of [canal, formato, video]) if (!/^[a-z0-9-]*$/.test(v)) throw new ErroDeCanal('Endereço do chat inválido.')
  return { canal, formato, video, chave: [canal || 'oficina', video || 'geral'].join('--') }
}

// Leitura e gravação da conversa uma de cada vez.
function mudar(pasta, chave, fazer) {
  const vez = fila.then(async () => {
    const arq = join(pasta, `${chave}.json`)
    const conversa = await lerJson(arq, { mensagens: [] })
    const r = await fazer(conversa)
    await mkdir(dirname(arq), { recursive: true })
    await gravarJson(arq, { mensagens: conversa.mensagens.slice(-60) })
    return r
  })
  fila = vez.catch(() => {})
  return vez
}
const trocar = (pasta, chave, id, campos) => mudar(pasta, chave, (c) => Object.assign(c.mensagens.find((m) => m.id === id) ?? {}, campos))
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export async function verChat(alvo, { pasta = PASTA_DO_CHAT } = {}) {
  const { chave } = onde(alvo)
  const { mensagens } = await lerJson(join(pasta, `${chave}.json`), { mensagens: [] })
  // Oficina fechada no meio: o que estava rodando não volta sozinho.
  return { mensagens: mensagens.map((m) => (['pensando', 'aplicando'].includes(m.estado) && !vivos.has(m.id) ? { ...m, estado: 'erro', texto: m.texto || 'A Oficina fechou no meio. Peça de novo.' } : m)) }
}

async function cenasDoVideo(canal, video, raiz) {
  const dir = pastaDoVideo(canal, video, raiz)
  const direcao = await lerJson(join(dir, 'direcao', 'direcao.json'), null)
  const capitulos = await Promise.all((direcao?.capitulos ?? []).map(async (c) => {
    const linha = await lerJson(join(dir, 'edicao', `cap-${String(c.n + 1).padStart(2, '0')}`, 'linha.json'), null)
    return { n: c.n, titulo: c.titulo, cenas: linha?.cenas ?? [] }
  }))
  const numeros = numerarCenas(capitulos)
  return capitulos.map((c) => `${c.n + 1}. ${c.titulo}: ${c.cenas.length ? [...c.cenas].sort((a, b) => a.inicio - b.inicio).map((x) => `#${numeros.get(`${c.n}-${x.id}`)} ${x.peca}`).join(', ') : 'ainda não montado'}`).join('\n')
}

async function contexto({ canal, formato, video }, raiz) {
  if (!video) return `O Felipe está ${canal ? `no canal "${canal}", fora de um vídeo` : 'fora de um canal'}. Correção de vídeo só dá para aplicar com o vídeo aberto.`
  const v = await verVideo(canal, formato, video, raiz)
  return `Vídeo aberto: "${v.titulo}" (canal ${canal}, ${formato}), no passo ${v.passos[v.atual]?.nome ?? 'final'}.\nCapítulos e peças de cada cena, em ordem:\n${(await cenasDoVideo(canal, video, raiz)) || 'sem montagem ainda'}`
}

const PEDIDO = (ctx, conversa) => `Você é o assistente do chat da Oficina, o estúdio local de vídeos do Felipe. Fale em português, curto e direto. Você não executa nada nem vê a imagem do vídeo.

${ctx}

Se o Felipe pedir uma correção na montagem do vídeo aberto (algo que se vê nas cenas: texto, posição, cor, efeito, peça), escreva em "correcao" a instrução completa e sem ambiguidade para o Diretor de edição, que vai aplicá-la no vídeo inteiro depois que o Felipe confirmar no botão. Se não der para saber o que ele quer mudar, pergunte e deixe "correcao" vazio. Nunca diga que já mudou alguma coisa. As cenas têm o número (#N) que o Felipe vê no Storyboard: quando ele citar uma, mantenha o número na instrução.

Conversa até aqui:
${conversa}

Responda SOMENTE com JSON válido: {"resposta":"...","correcao":""}`

export async function falarNoChat(alvo, texto, { raiz = PASTA_CANAIS, pasta = PASTA_DO_CHAT, pedir = pedirAoClaude } = {}) {
  const lugar = onde(alvo)
  texto = String(texto ?? '').trim().slice(0, 2000)
  if (!texto) throw new ErroDeCanal('Escreva a mensagem.')
  if (lugar.canal) await exigirCanal(lugar.canal, lugar.formato, raiz)
  const id = novoId()
  vivos.add(id)
  const conversa = await mudar(pasta, lugar.chave, (c) => {
    c.mensagens.push({ id: novoId(), de: 'eu', texto }, { id, de: 'claude', texto: '', estado: 'pensando' })
    return c.mensagens.filter((m) => m.texto).slice(-12).map((m) => `${m.de === 'eu' ? 'Felipe' : 'Você'}: ${m.texto}`).join('\n')
  })
  const tarefa = acompanhar({ nome: `Chat: ${texto.slice(0, 50)}`, canal: lugar.canal, tipo: 'pedido' })
  const fim = (async () => {
    try {
      const bruto = await pedir(PEDIDO(await contexto(lugar, raiz), conversa), { tarefa: 'chat', modelo: 'sonnet', simples: true, minutos: 5 })
      let dados = { resposta: bruto.trim(), correcao: '' }
      try { dados = JSON.parse(bruto.slice(bruto.indexOf('{'), bruto.lastIndexOf('}') + 1)) } catch { /* resposta solta vale como texto */ }
      const correcao = lugar.video ? String(dados.correcao ?? '').trim() : ''
      await trocar(pasta, lugar.chave, id, { texto: String(dados.resposta ?? '').trim() || 'Sem resposta.', estado: correcao ? 'proposta' : '', ...(correcao && { correcao }) })
      tarefa.fim('')
    } catch (e) {
      await trocar(pasta, lugar.chave, id, { texto: `Não consegui responder: ${String(e.message).split('\n')[0]}`, estado: 'erro' })
      tarefa.fim(e.message)
    } finally {
      vivos.delete(id)
    }
  })()
  return { ...(await verChat(alvo, { pasta })), fim }
}

export async function aplicarDoChat(alvo, id, { raiz = PASTA_CANAIS, pasta = PASTA_DO_CHAT, corrigir = corrigirVideo } = {}) {
  const lugar = onde(alvo)
  const msg = (await verChat(alvo, { pasta })).mensagens.find((m) => m.id === id)
  if (!msg?.correcao || vivos.has(id)) throw new ErroDeCanal('Essa correção não está mais esperando.')
  vivos.add(id)
  let pronta
  try {
    // Recusa na hora (vídeo ocupado, nada montado) antes de mostrar "aplicando".
    pronta = await corrigir(lugar.canal, lugar.formato, lugar.video, msg.correcao, raiz, { etapa: (etapa) => trocar(pasta, lugar.chave, id, { etapa }) })
  } catch (e) {
    vivos.delete(id)
    throw e
  }
  await trocar(pasta, lugar.chave, id, { estado: 'aplicando', etapa: 'O Diretor está lendo o vídeo', desde: new Date().toISOString(), erro: '' })
  const fim = pronta.fim
    .then((r) => trocar(pasta, lugar.chave, id, { estado: 'aplicada', resultado: r.resumo, capitulos: r.capitulos }))
    .catch((e) => trocar(pasta, lugar.chave, id, { estado: 'proposta', erro: String(e.message).split('\n')[0] }))
    .finally(() => vivos.delete(id))
  return { ...(await verChat(alvo, { pasta })), fim }
}

export async function desfazerDoChat(alvo, id, { raiz = PASTA_CANAIS, pasta = PASTA_DO_CHAT } = {}) {
  const lugar = onde(alvo)
  await desfazerCorrecaoDoChat(lugar.canal, lugar.formato, lugar.video, raiz)
  await trocar(pasta, lugar.chave, id, { estado: 'proposta', resultado: '', erro: '' })
  return verChat(alvo, { pasta })
}
