// Bancos gratuitos de foto e vídeo (Pexels e Pixabay), pela API oficial de cada um. Cobrem o genérico (lugar, objeto, clima, gesto);
// pessoa, carro ou evento específico quase nunca está neles, por isso quem chama sempre confere a imagem ou os quadros.
// Regras deles que o código cumpre: limite de pedidos contado aqui e pelos cabeçalhos, resposta guardada por 24 h (o Pixabay exige),
// baixar só o que vai ser usado (nada de link direto na tela) e guardar a página e o autor. A chave nunca entra em erro, log ou cache.
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { criarTranca, gravarJson, lerJson, sha } from '@studio/base'

export const local = { dir: fileURLToPath(new URL('../../dados/bancos/', import.meta.url)) } // o teste troca por uma pasta temporária
const AGENTE = 'video-search/1.0'
const UM_DIA = 24 * 3600_000
const ESPERA_MAXIMA = 65_000 // o minuto do Pixabay vale esperar; a hora do Pexels, não: a busca segue sem ele
const LARGURA_MINIMA = 1000
const DURACAO = { minima: 2, maxima: 300 }
const BYTES_MAXIMOS = 400 * 1024 ** 2

const https = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : null)
const limpo = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const ladoMenor = (v) => Math.min(v.width ?? 0, v.height ?? 0)
// A maior versão de 720p a 1080p; 4K fica de fora, o vídeo final é 1080p.
const versaoDe = (versoes) => versoes.filter((v) => https(v.url) && ladoMenor(v) >= 720 && ladoMenor(v) <= 1080).sort((a, b) => ladoMenor(b) - ladoMenor(a) || (b.fps ?? 0) - (a.fps ?? 0))[0]
const duracaoServe = (s) => s >= DURACAO.minima && s <= DURACAO.maxima
// O vídeo do Pexels não tem título: o endereço da página traz a descrição.
const nomeDaPagina = (url) => limpo(decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).at(-1) ?? '').replace(/-?\d+$/, '').replace(/-/g, ' '), 120)

const BANCOS = {
  pexels: {
    nome: 'Pexels', chave: 'PEXELS_API_KEY', maximo: 180, janela: 3600_000, // o limite é 200 por hora e 20.000 por mês
    credito: { fonte: 'Pexels', licenca: 'Licença Pexels', licencaUrl: 'https://www.pexels.com/license/' },
    pedir: (tipo, termos, { chave, vertical, idioma }) => ({
      url: `https://api.pexels.com/v1/${tipo === 'video' ? 'videos/' : ''}search?${new URLSearchParams({ query: termos, per_page: '15', orientation: vertical ? 'portrait' : 'landscape', locale: idioma === 'pt' ? 'pt-BR' : 'en-US' })}`,
      headers: { authorization: chave },
    }),
    ler: (tipo, d) => (tipo === 'video' ? d.videos : d.photos)?.map((x) => {
      if (tipo === 'imagem') return { url: https(x.src?.original), previa: https(x.src?.medium), pagina: x.url, titulo: limpo(x.alt, 160), largura: x.width, altura: x.height, autor: x.photographer }
      const v = versaoDe((x.video_files ?? []).filter((f) => f.file_type === 'video/mp4').map((f) => ({ ...f, url: f.link })))
      return v && duracaoServe(x.duration) && { url: v.url, pagina: x.url, titulo: nomeDaPagina(x.url), duracao: x.duration, largura: v.width, altura: v.height, autor: x.user?.name }
    }),
    volta: (reset) => reset * 1000, // hora marcada (a do mês)
  },
  pixabay: {
    nome: 'Pixabay', chave: 'PIXABAY_API_KEY', maximo: 90, janela: 60_000, // o limite é 100 por minuto
    credito: { fonte: 'Pixabay', licenca: 'Licença de Conteúdo do Pixabay', licencaUrl: 'https://pixabay.com/service/license-summary/' },
    // A API só aceita a chave no endereço: ele nunca é mostrado nem gravado.
    pedir: (tipo, termos, { chave, vertical, idioma }) => ({
      url: `https://pixabay.com/api/${tipo === 'video' ? 'videos/' : ''}?${new URLSearchParams({ key: chave, q: termos.slice(0, 100), lang: idioma, per_page: '15', safesearch: 'true', ...(tipo === 'video' ? { video_type: 'film' } : { image_type: 'photo', orientation: vertical ? 'vertical' : 'horizontal' }) })}`,
      headers: {},
    }),
    ler: (tipo, d) => d.hits?.map((x) => {
      if (x.isAiGenerated) return null // imagem gerada não é registro de nada
      if (tipo === 'imagem') return { url: https(x.imageURL) ?? https(x.fullHDURL) ?? https(x.largeImageURL), previa: https(x.webformatURL), pagina: x.pageURL, titulo: limpo(x.tags, 160), largura: x.imageWidth, altura: x.imageHeight, autor: x.user }
      const v = versaoDe(Object.values(x.videos ?? {}))
      return v && duracaoServe(x.duration) && { url: v.url, pagina: x.pageURL, titulo: limpo(x.tags, 160), duracao: x.duration, largura: v.width, altura: v.height, autor: x.user }
    }),
    volta: (reset) => Date.now() + reset * 1000, // segundos que faltam
  },
}

// Os bancos que o canal usa (sem declarar, os dois; [] desliga), separados pelos que têm chave no .env.
export function bancosDoCanal(opcoes, env = process.env) {
  const pedidos = (Array.isArray(opcoes.bancos) ? opcoes.bancos : Object.keys(BANCOS)).filter((b) => Object.hasOwn(BANCOS, b))
  return { prontos: pedidos.filter((b) => env[BANCOS[b].chave]?.trim()), semChave: pedidos.filter((b) => !env[BANCOS[b].chave]?.trim()).map((b) => BANCOS[b].chave) }
}

// ---------------------------------------------------------------- limite de uso
const umPorBanco = criarTranca()
const hora = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

// Reserva um pedido na janela do banco: espera se a volta é logo; senão, avisa quando volta.
async function reservar(banco, arquivo, esperar) {
  const b = BANCOS[banco]
  for (;;) {
    const agora = Date.now()
    const uso = await lerJson(arquivo, {})
    const pedidos = (uso.pedidos ?? []).filter((t) => t > agora - b.janela)
    const volta = Math.max(uso.volta ?? 0, pedidos.length >= b.maximo ? pedidos[0] + b.janela : 0)
    if (volta <= agora) return gravarJson(arquivo, { pedidos: [...pedidos, agora] })
    if (volta - agora > ESPERA_MAXIMA) throw new Error(`limite de uso do ${b.nome} atingido, volta ${volta - agora > UM_DIA ? `em ${new Date(volta).toLocaleDateString('pt-BR')}` : `às ${hora(volta)}`}`)
    await esperar(volta - agora + 200)
  }
}

const bloquear = async (arquivo, volta) => gravarJson(arquivo, { ...(await lerJson(arquivo, {})), volta })

async function limparVelhos(dir) {
  for (const n of await readdir(dir).catch(() => [])) {
    if (!n.startsWith('busca-')) continue
    const info = await stat(join(dir, n)).catch(() => null)
    if (info && Date.now() - info.mtimeMs > UM_DIA) await rm(join(dir, n), { force: true }).catch(() => {})
  }
}

// ---------------------------------------------------------------- busca
// `tipo`: 'imagem' ou 'video'. Devolve candidatos { url, previa, pagina, titulo, credito, ... } na ordem do banco.
export function procurarNoBanco(banco, tipo, termos, { vertical = false, idioma = 'en', buscar = fetch, dir = local.dir, env = process.env, esperar = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const b = BANCOS[banco]
  // Um pedido por vez em cada banco: a conta do limite fica certa e a mesma busca, repetida, sai do que foi guardado.
  return umPorBanco(`${dir}|${banco}`, async () => {
    await mkdir(dir, { recursive: true })
    const guardada = join(dir, `busca-${sha(JSON.stringify([1, banco, tipo, termos.toLowerCase(), vertical, idioma]))}.json`)
    const antes = await lerJson(guardada, null)
    if (antes && Date.now() - antes.em < UM_DIA) return antes.achados
    const uso = join(dir, `uso-${banco}.json`)
    await reservar(banco, uso, esperar)
    const { url, headers } = b.pedir(tipo, termos, { chave: env[b.chave].trim(), vertical, idioma })
    const r = await buscar(url, { headers: { 'user-agent': AGENTE, ...headers }, signal: AbortSignal.timeout(30_000) }).catch(() => null) // o erro do fetch pode citar o endereço, que no Pixabay leva a chave
    if (!r) throw new Error(`o ${b.nome} não respondeu`)
    const [restam, reset] = ['x-ratelimit-remaining', 'x-ratelimit-reset'].map((c) => (r.headers.get(c) ? Number(r.headers.get(c)) : NaN))
    if (r.status === 429) {
      const volta = Number.isFinite(reset) ? b.volta(reset) : Date.now() + b.janela
      await bloquear(uso, volta)
      throw new Error(`limite de uso do ${b.nome} atingido, volta às ${hora(volta)}`)
    }
    if (r.ok && restam <= 0 && Number.isFinite(reset)) await bloquear(uso, b.volta(reset))
    if (r.status === 401 || r.status === 403 || (banco === 'pixabay' && r.status === 400 && /api key/i.test(await r.text().catch(() => '')))) throw new Error(`o ${b.nome} recusou a chave (${b.chave} no .env)`)
    const dados = r.ok ? await r.json().catch(() => null) : null
    if (!dados) throw new Error(`o ${b.nome} respondeu com erro (${r.status})`)
    const achados = (b.ler(tipo, dados) ?? []).filter((c) => c && c.url && https(c.pagina) && (tipo === 'video' || (c.previa && c.largura >= LARGURA_MINIMA)))
      .map(({ autor, ...c }) => ({ ...c, banco, credito: { ...b.credito, autor: limpo(autor, 120) || 'autor não informado', pagina: c.pagina } }))
    await limparVelhos(dir)
    await gravarJson(guardada, { em: Date.now(), achados })
    return achados
  })
}

// Os bancos ao mesmo tempo, resultados intercalados. Um que falha não impede o outro: `aoFalhar` recebe o motivo.
export async function procurarNosBancos(bancos, tipo, termos, { aoFalhar = () => {}, ...opcoes } = {}) {
  const listas = await Promise.all(bancos.map((b) => procurarNoBanco(b, tipo, termos, opcoes).catch(async (e) => (await aoFalhar(e.message), []))))
  return Array.from({ length: Math.max(0, ...listas.map((l) => l.length)) }, (_, i) => listas.map((l) => l[i])).flat().filter(Boolean)
}

// ---------------------------------------------------------------- arquivo
export async function baixarArquivo(url, destino, { tipo, maximo = BYTES_MAXIMOS, aoProgresso = () => {} }) {
  const r = await fetch(url, { headers: { 'user-agent': AGENTE }, signal: AbortSignal.timeout(10 * 60_000) }).catch(() => null)
  if (!r?.ok || !r.headers.get('content-type')?.startsWith(`${tipo}/`)) {
    await r?.body?.cancel().catch(() => {})
    throw new Error(r && !r.ok ? `o banco recusou o download (${r.status})` : `o banco não entregou o arquivo de ${tipo === 'image' ? 'imagem' : 'vídeo'}`)
  }
  const total = Number(r.headers.get('content-length'))
  let veio = 0
  await pipeline(Readable.fromWeb(r.body), new Transform({
    transform(parte, _, ok) {
      veio += parte.length
      if (total > 0) aoProgresso(Math.min(99, Math.round((veio / total) * 100)))
      ok(veio > maximo ? new Error('arquivo grande demais') : null, parte)
    },
  }), createWriteStream(destino))
}
