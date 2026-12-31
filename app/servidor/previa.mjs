// Rotas da prévia ao vivo de uma cena (só leitura): os dados dela, a página que a desenha e os arquivos do vídeo que a página usa.
//   /api/canais/<canal>/previa/<formato>/<video>/<capitulo>/<cena>/(dados | pagina | publico/...)
import { existsSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { materialDaPrevia } from '@studio/edicao'

const MOTOR = join(fileURLToPath(new URL('../../', import.meta.url)), 'motores', 'remotion', 'previa.mjs')
const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' }

export const ROTA_DA_PREVIA = /^\/api\/canais\/([a-z0-9-]+)\/previa\/([a-z]+)\/([a-z0-9-]+)\/(\d{1,3})\/([\w-]+)\/(dados|pagina|publico\/.+)$/

// servirArquivo(req, res, arquivo, tipo, cache): o servidor de arquivo com faixa do painel.
export async function atenderPrevia(req, res, caminho, servirArquivo, pasta) {
  const [, id, formato, video, cap, cena, resto] = caminho.match(ROTA_DA_PREVIA)
  const m = await materialDaPrevia(id, formato, video, Number(cap), cena, pasta)
  const responder = (tipo, corpo) => res.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' }).end(corpo)
  if (resto === 'dados') return responder('application/json', JSON.stringify({ identidade: m.identidade, fps: m.fps, titulo: m.titulo, duracao: m.duracao, tem3D: m.tem3D }))
  if (resto === 'pagina') {
    const { paginaDaPrevia } = await import(pathToFileURL(MOTOR).href)
    const base = `/api/canais/${id}/previa/${formato}/${video}/${cap}/${cena}/publico`
    return responder('text/html; charset=utf-8', await paginaDaPrevia({ canal: m.canal, pecas: m.pecas, base }))
  }
  const raiz = resolve(m.publico)
  const arquivo = resolve(raiz, decodeURIComponent(resto.slice('publico/'.length)))
  if (!arquivo.startsWith(raiz + sep) || !existsSync(arquivo) || !statSync(arquivo).isFile()) return res.writeHead(404).end()
  return servirArquivo(req, res, arquivo, TIPOS[extname(arquivo).toLowerCase()] ?? 'application/octet-stream', 'no-cache')
}
