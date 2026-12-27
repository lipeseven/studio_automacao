// Freesound: procura e baixa sons pela API oficial, com a chave gratuita (FREESOUND_API_KEY no .env).
// - A chave de token só dá acesso à prévia (ogg de uns 192 kbps); o arquivo original exige login OAuth2 e não é usado aqui.
// - Limites da API: 60 pedidos por minuto e 2000 por dia. São contados aqui, com folga, e guardados em disco.
// - Os termos da API dizem que o uso comercial dela é combinado caso a caso com o Freesound (UPF): https://freesound.org/help/tos_api/
// - Só passa CC0 e CC BY. NC, ND, SA, Sampling+ e áudio gerado por IA (etiqueta GenAI ou descrição) ficam de fora.
// A chave vai no cabeçalho e nunca entra em erro, registro ou arquivo.
import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { criarTranca, gravarJson, lerJson, semAcento } from '@studio/base'

export const local = { dir: fileURLToPath(new URL('../../dados/freesound/', import.meta.url)) } // o teste troca por uma pasta temporária
const API = 'https://freesound.org/apiv2'
const CAMPOS = 'id,name,tags,description,username,license,url,duration,previews'
const MINUTO = 60_000
const DIA = 24 * 3600_000
const MAXIMO = { minuto: 50, dia: 1800 }
const BYTES_MAXIMOS = 60 * 1024 ** 2
export const DURACAO = { efeito: [0.05, 60], musica: [20, 900] }

export const temChave = (env = process.env) => !!env.FREESOUND_API_KEY?.trim()
const limpo = (t, n) => String(t ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
const doFreesound = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)freesound\.org$/.test(x.hostname) ? x.href : null } catch { return null } }

// ---------------------------------------------------------------- o que pode entrar
// A API manda a licença como endereço ou como nome. O que não se reconhece fica de fora.
export function lerLicenca(licenca) {
  const t = String(licenca ?? '').trim()
  if (/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/i.test(t) || /^creative commons 0$/i.test(t)) return { licenca: 'CC0 1.0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' }
  const by = t.match(/^https?:\/\/creativecommons\.org\/licenses\/by\/(\d\.\d)\/?$/i)
  if (by) return { licenca: `CC BY ${by[1]}`, licencaUrl: `https://creativecommons.org/licenses/by/${by[1]}/` }
  if (/^attribution$/i.test(t)) return { licenca: 'CC BY', licencaUrl: '' } // sem a versão: a página do som, que vai no crédito, diz qual é
  return null
}

const ETIQUETA_DE_IA = /^(gen-?ai|generative-?ai|ai|ia|ai-?(generated|audio|music|sound|sfx)|generated-by-ai|artificial-?intelligence|text-to-(sound|audio|music|speech)|suno|udio|elevenlabs|eleven-labs|stable-?audio|audiogen|musicgen|audioldm)$/
const DESCRICAO_DE_IA = /\bgen-?ai\b|\b(ai|ia)[- ]?(generated|made|created|gerado|generado)\b|\b(generated|made|created|produced|gerad[oa]|generad[oa]|criad[oa]|creado|feito) (by|with|using|via|por|com|con|usando) (an? |uma? |una )?(ai|ia|artificial|inteligencia artificial|intelligence artificielle|suno|udio|eleven ?labs|stable audio|audiogen|musicgen|audioldm)\b|\btext[- ]to[- ](sound|audio|music|speech)\b|\b(suno|elevenlabs|stable audio|audiogen|musicgen|audioldm)\b/
export const feitoPorIA = ({ nome = '', etiquetas = [], descricao = '' }) =>
  etiquetas.some((t) => ETIQUETA_DE_IA.test(semAcento(t).replace(/[\s_]+/g, '-'))) || DESCRICAO_DE_IA.test(semAcento(`${nome} . ${descricao}`))

// Um som da resposta vira candidato, ou null se não pode ser usado.
export function lerSomDaApi(d) {
  const licenca = lerLicenca(d?.license)
  const link = doFreesound(d?.url)
  const previa = doFreesound(d?.previews?.['preview-hq-ogg']) ?? doFreesound(d?.previews?.['preview-hq-mp3'])
  const som = { freesound: d?.id, nome: limpo(d?.name, 120), autor: limpo(d?.username, 80), link, ...licenca, duracao: Number(d?.duration), previa, etiquetas: (d?.tags ?? []).map((t) => limpo(t, 40)).slice(0, 30), descricao: limpo(d?.description, 1500) }
  if (!Number.isInteger(som.freesound) || !licenca || !link || !previa || !som.autor || !(som.duracao > 0) || feitoPorIA(som)) return null
  return { ...som, descricao: som.descricao.slice(0, 200) }
}

// ---------------------------------------------------------------- pedidos
const umPorVez = criarTranca()
async function reservar(arq, esperar) {
  for (;;) {
    const agora = Date.now()
    const uso = await lerJson(arq, {})
    const pedidos = (uso.pedidos ?? []).filter((t) => t > agora - DIA)
    const noMinuto = pedidos.filter((t) => t > agora - MINUTO)
    if (pedidos.length >= MAXIMO.dia) throw new Error('limite diário do Freesound atingido; volta em até 24 h')
    const volta = Math.max(uso.volta ?? 0, noMinuto.length >= MAXIMO.minuto ? noMinuto[0] + MINUTO : 0)
    if (volta <= agora) return gravarJson(arq, { pedidos: [...pedidos, agora] })
    if (volta - agora > MINUTO + 5000) throw new Error('limite de uso do Freesound atingido; tente mais tarde')
    await esperar(volta - agora + 100)
  }
}

async function pedir(caminho, { buscar = fetch, env = process.env, dir = local.dir, esperar = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  if (!temChave(env)) throw new Error('falta a FREESOUND_API_KEY no .env')
  const arq = join(dir, 'uso.json')
  await umPorVez(dir, async () => { await mkdir(dir, { recursive: true }); await reservar(arq, esperar) })
  const r = await buscar(`${API}${caminho}`, { headers: { authorization: `Token ${env.FREESOUND_API_KEY.trim()}` }, signal: AbortSignal.timeout(30_000) }).catch(() => null)
  if (!r) throw new Error('o Freesound não respondeu')
  if (r.status === 429) {
    const porDia = /day/i.test((await r.json().catch(() => null))?.detail ?? '')
    await umPorVez(dir, async () => gravarJson(arq, { ...(await lerJson(arq, {})), volta: Date.now() + (porDia ? 3600_000 : MINUTO) }))
    throw new Error('limite de uso do Freesound atingido; tente mais tarde')
  }
  if (r.status === 401 || r.status === 403) throw new Error('o Freesound recusou a chave (FREESOUND_API_KEY no .env)')
  if (r.status === 404) throw new Error('esse som não existe mais no Freesound')
  const dados = r.ok ? await r.json().catch(() => null) : null
  if (!dados) throw new Error(`o Freesound respondeu com erro (${r.status})`)
  return dados
}

// Candidatos na ordem do Freesound. Nada é baixado aqui.
export async function procurarNoFreesound(texto, { tipo = 'efeito', maxima, ...opcoes } = {}) {
  const [de, ate] = DURACAO[tipo] ?? DURACAO.efeito
  const q = new URLSearchParams({
    query: limpo(texto, 100), fields: CAMPOS, page_size: '40',
    filter: `duration:[${de} TO ${Math.min(ate, maxima ?? ate)}] license:("Attribution" OR "Creative Commons 0")`,
  })
  const d = await pedir(`/search/?${q}`, opcoes)
  return (Array.isArray(d.results) ? d.results : []).map(lerSomDaApi).filter(Boolean)
}

// A licença vale a do próprio som, lida de novo na hora de usar, não a do resultado da busca.
export async function somDoFreesound(id, opcoes) {
  if (!Number.isInteger(id) || id <= 0) throw new Error('som inválido')
  const som = lerSomDaApi(await pedir(`/sounds/${id}/?fields=${CAMPOS}`, opcoes))
  if (!som) throw new Error('esse som não pode ser usado: a licença não é CC0 nem CC BY, ou ele foi feito por IA')
  return som
}

export async function baixarPrevia(som, destino, { buscar = fetch, aoProgresso = () => {} } = {}) {
  await mkdir(dirname(destino), { recursive: true })
  const r = await buscar(som.previa, { signal: AbortSignal.timeout(3 * MINUTO) }).catch(() => null)
  if (!r?.ok || !/^(audio\/|application\/(ogg|octet-stream))/.test(r.headers.get('content-type') ?? '')) {
    await r?.body?.cancel().catch(() => {})
    throw new Error(r && !r.ok ? `o Freesound recusou o download (${r.status})` : 'o Freesound não entregou o áudio')
  }
  const total = Number(r.headers.get('content-length'))
  let veio = 0
  await pipeline(Readable.fromWeb(r.body), new Transform({
    transform(parte, _, ok) {
      veio += parte.length
      if (total > 0) aoProgresso(Math.min(99, Math.round((veio / total) * 100)))
      ok(veio > BYTES_MAXIMOS ? new Error('áudio grande demais') : null, parte)
    },
  }), createWriteStream(destino))
}
