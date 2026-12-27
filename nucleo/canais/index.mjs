// Lê, valida e cria canais. Não sabe nada sobre o assunto de nenhum deles.
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, stringify } from 'smol-toml'

export const PASTA_CANAIS = fileURLToPath(new URL('../../canais/', import.meta.url))

export const FORMATOS = {
  horizontal: { largura: 1920, altura: 1080 },
  vertical: { largura: 1080, altura: 1920 },
}

// Nomes que colidiriam com rotas do servidor.
const RESERVADOS = new Set(['api', 'assets'])

export class ErroDeCanal extends Error {}

export function apelido(nome) {
  return nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function validar(config) {
  if (typeof config.nome !== 'string' || !config.nome.trim()) return 'falta o nome'
  const { formatos } = config
  if (!Array.isArray(formatos) || !formatos.length || !formatos.every((f) => Object.hasOwn(FORMATOS, f))) {
    return 'formatos precisa listar horizontal, vertical ou os dois'
  }
  if (config.fps !== 60) return 'fps precisa ser 60'
  // Vira link no painel: só endereço do YouTube.
  if (config.youtube !== undefined && !String(config.youtube).startsWith('https://www.youtube.com/')) {
    return 'youtube precisa começar com https://www.youtube.com/'
  }
  return null
}

const EXTENSOES_DE_LOGO = ['svg', 'png', 'webp', 'jpg', 'jpeg']

// A logo do formato vence a do canal. Devolve null quando não há nenhuma.
export async function acharLogo(id, formato, pasta = PASTA_CANAIS) {
  // id e formato vêm da URL: só nomes de canal e formatos conhecidos.
  if (apelido(id) !== id || !id || !Object.hasOwn(FORMATOS, formato)) return null
  for (const sub of [formato, '.']) {
    for (const ext of EXTENSOES_DE_LOGO) {
      const caminho = join(pasta, id, sub, `logo.${ext}`)
      const info = await stat(caminho).catch(() => null)
      if (info?.isFile()) return { caminho, versao: Math.round(info.mtimeMs) }
    }
  }
  return null
}

export async function ler(id, pasta = PASTA_CANAIS) {
  try {
    const config = parse(await readFile(join(pasta, id, 'canal.toml'), 'utf8'))
    const erro = validar(config)
    const logos = {}
    for (const formato of erro ? [] : config.formatos) {
      const logo = await acharLogo(id, formato, pasta)
      if (logo) logos[formato] = logo.versao
    }
    return { id, ...config, logos, erro }
  } catch (e) {
    return { id, nome: id, erro: `canal.toml ilegível: ${e.message.split('\n')[0]}` }
  }
}

// Um canal com defeito aparece marcado; não derruba os outros.
export async function listar(pasta = PASTA_CANAIS) {
  const entradas = await readdir(pasta, { withFileTypes: true })
  const ids = entradas
    .filter((e) => e.isDirectory() && !/^[_.]/.test(e.name))
    .map((e) => e.name)
    .sort()
  return Promise.all(ids.map((id) => ler(id, pasta)))
}

export async function criar({ nome, formato }, pasta = PASTA_CANAIS) {
  nome = String(nome ?? '').trim()
  const id = apelido(nome)
  if (!id) throw new ErroDeCanal('Dê um nome com letras ou números.')
  if (nome.length > 60) throw new ErroDeCanal('Nome longo demais (máximo 60).')
  if (RESERVADOS.has(id)) throw new ErroDeCanal(`"${id}" é um nome reservado.`)
  if (!Object.hasOwn(FORMATOS, formato)) throw new ErroDeCanal('Escolha o formato.')
  const destino = join(pasta, id)
  if (existsSync(destino)) throw new ErroDeCanal(`O canal "${id}" já existe.`)

  // Monta ao lado e renomeia: canal pela metade nunca aparece.
  const obra = join(pasta, `.montando-${id}`)
  try {
    await rm(obra, { recursive: true, force: true })
    await cp(join(pasta, '_modelo'), obra, { recursive: true })
    const modelo = parse(await readFile(join(obra, 'canal.toml'), 'utf8'))
    await writeFile(join(obra, 'canal.toml'), stringify({ ...modelo, nome, formatos: [formato] }) + '\n')
    const notas = await readFile(join(obra, 'CLAUDE.md'), 'utf8')
    await writeFile(join(obra, 'CLAUDE.md'), notas.replace('<Nome do canal>', () => nome))
    for (const sub of ['acervo/baixados', 'dados/videos', 'dados/publicados']) {
      await mkdir(join(obra, sub), { recursive: true })
    }
    await rename(obra, destino)
  } finally {
    await rm(obra, { recursive: true, force: true })
  }
  return ler(id, pasta)
}

// Excluir não apaga: a pasta inteira vai para canais/.lixeira (some da lista, que ignora nomes com ponto).
export async function excluir(id, pasta = PASTA_CANAIS) {
  if (!id || apelido(id) !== id || !(await stat(join(pasta, id)).catch(() => null))?.isDirectory()) throw new ErroDeCanal('Canal desconhecido.')
  const lixeira = join(pasta, '.lixeira')
  await mkdir(lixeira, { recursive: true })
  const destino = join(lixeira, `${id}-${new Date().toISOString().replace(/[:.]/g, '-')}`)
  try {
    await rename(join(pasta, id), destino)
  } catch (e) {
    throw new ErroDeCanal(['EPERM', 'EBUSY', 'EACCES'].includes(e.code) ? 'A pasta do canal está em uso (algum arquivo aberto). Feche o que estiver usando e tente de novo.' : e.message)
  }
  return { id }
}

// Onde ficam CLAUDE.md, regras.md e referencias/ do formato: na raiz do canal, ou na pasta do formato quando há mais de um.
export const pastaDoEstilo = (canal, formato, pasta = PASTA_CANAIS) => (canal.formatos?.length > 1 ? join(pasta, canal.id, formato) : join(pasta, canal.id))

// [video] do canal com o que o formato troca em [video.<formato>] (letra, letras extras, estilo).
export function estiloDoVideo(canal, formato) {
  const geral = Object.fromEntries(Object.entries(canal.video ?? {}).filter(([k]) => !Object.hasOwn(FORMATOS, k)))
  return { ...geral, ...canal.video?.[formato] }
}

// Cada card é uma pasta só. Canal com mais de um formato guarda os de cada um na pasta do formato
// (canais/<canal>/<formato>/dados/videos/<video>): os formatos só dividem o acervo. O mesmo vale para os publicados.
const AREAS = ['.', ...Object.keys(FORMATOS)]
const raizes = (id, pasta, area) => AREAS.map((f) => join(pasta, id, f, 'dados', area))
export const raizDoFormato = (canal, formato, pasta = PASTA_CANAIS, area = 'videos') => join(pastaDoEstilo(canal, formato, pasta), 'dados', area)
const achada = (id, video, pasta, area) => raizes(id, pasta, area).map((r) => join(r, video)).find((d) => existsSync(d))
// Onde está o card (o nome dele não se repete entre formatos). Sem pasta nenhuma, a da raiz do canal.
export const pastaDoVideo = (id, video, pasta = PASTA_CANAIS) => achada(id, video, pasta, 'videos') ?? join(pasta, id, 'dados', 'videos', video)
// O resumo do publicado fica ao lado de onde o card estava.
export const pastaDoPublicado = (id, video, pasta = PASTA_CANAIS) => achada(id, video, pasta, 'publicados') ?? join(dirname(dirname(pastaDoVideo(id, video, pasta))), 'publicados', video)
// Todas as pastas de card (ou de publicado) do canal, de todos os formatos.
export async function pastasDeVideos(id, pasta = PASTA_CANAIS, area = 'videos') {
  const listas = await Promise.all(raizes(id, pasta, area).map(async (raiz) =>
    (await readdir(raiz, { withFileTypes: true }).catch((e) => { if (e.code === 'ENOENT') return []; throw e }))
      .filter((e) => e.isDirectory()).map((e) => ({ name: e.name, dir: join(raiz, e.name) }))))
  return listas.flat()
}

// Para quem recebe canal e formato de fora (URL): só um canal válido que tenha esse formato.
export async function exigirCanal(id, formato, pasta = PASTA_CANAIS) {
  const canal = /^[a-z0-9-]+$/.test(id) ? await ler(id, pasta) : null
  if (!canal || canal.erro || !canal.formatos.includes(formato)) throw new ErroDeCanal('Canal ou formato desconhecido.')
  return canal
}
