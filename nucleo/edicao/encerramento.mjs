// Encerramento padrão do canal: um vídeo pronto (com o áudio dele) que entra no fim da versão final. Liga no canal.toml:
//   [encerramento] ou [encerramento.<formato>]
//   arquivo = "encerramento/encerramento.mp4"   (dentro da pasta do canal)
import { existsSync } from 'node:fs'
import { mkdir, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gravarJson, lerJson } from '@studio/base'
import { ErroDeCanal, PASTA_CANAIS } from '@studio/canais'

const RAIZ = join(import.meta.dirname, '..', '..')

export function arquivoDoEncerramento(canal, formato, pasta = PASTA_CANAIS) {
  const nome = canal.encerramento?.[formato]?.arquivo ?? canal.encerramento?.arquivo
  return nome ? join(pasta, canal.id, nome) : null
}

const assinaturaDe = async (arquivo) => {
  const s = await stat(arquivo)
  return `${s.size}-${Math.round(s.mtimeMs)}`
}

// Bloco de imagem no mesmo padrão dos capítulos (emenda sem recodificar). Feito uma vez e refeito só se o arquivo do canal mudar.
// Devolve { bloco, audio, assinatura }, ou null quando o formato não tem encerramento.
export async function prepararEncerramento(canal, formato, dirBlocos, pasta = PASTA_CANAIS) {
  const origem = arquivoDoEncerramento(canal, formato, pasta)
  if (!origem) return null
  if (!existsSync(origem)) throw new ErroDeCanal(`O encerramento do canal não foi encontrado: ${origem}`)
  const bloco = join(dirBlocos, 'encerramento.mp4')
  const marca = join(dirBlocos, 'encerramento.json')
  const assinatura = await assinaturaDe(origem)
  if ((await lerJson(marca, {})).assinatura !== assinatura || !existsSync(bloco)) {
    await mkdir(dirname(bloco), { recursive: true })
    await rm(marca, { force: true })
    const { normalizar } = await import(pathToFileURL(join(RAIZ, 'motores', 'comum', 'video.mjs')).href)
    await normalizar(origem, bloco)
    await gravarJson(marca, { assinatura })
  }
  return { bloco, audio: origem, assinatura }
}

// edicao/encerramento.json diz qual encerramento está no vídeo que existe agora.
const arqNoVideo = (dir) => join(dir, 'encerramento.json')
export const anotarEncerramento = (dir, fim) => (fim ? gravarJson(arqNoVideo(dir), { assinatura: fim.assinatura }) : rm(arqNoVideo(dir), { force: true }))

export async function faltaEncerramento(canal, formato, dir, pasta = PASTA_CANAIS) {
  const origem = arquivoDoEncerramento(canal, formato, pasta)
  if (!origem || !existsSync(origem)) return false
  return (await lerJson(arqNoVideo(dir), {})).assinatura !== (await assinaturaDe(origem))
}
