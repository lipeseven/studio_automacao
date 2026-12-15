// Servidor único do Studio: API e painel já montado.
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { acharLogo, criar, ErroDeCanal, listar } from '@studio/canais'
import { adicionar, decidir, editar, listarRegras, remover } from '@studio/regras'

const WEB = fileURLToPath(new URL('../web/', import.meta.url))
const DIST = resolve(WEB, 'dist')
const PORTA = Number(process.env.PORT) || 4000
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
}

// Só atende quem chegou por endereço local (barra página de fora apontando para cá).
const local = (host) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? '')

function json(res, status, corpo) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(corpo))
}

async function corpoJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new ErroDeCanal('Envie JSON.')
  const partes = []
  let total = 0
  for await (const parte of req) {
    total += parte.length
    if (total > 10_000) throw new ErroDeCanal('Pedido grande demais.')
    partes.push(parte)
  }
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8')) ?? {}
  } catch {
    throw new ErroDeCanal('JSON inválido.')
  }
}

function arquivo(res, caminho) {
  let alvo = resolve(join(DIST, caminho))
  const dentro = alvo.startsWith(DIST + sep) && existsSync(alvo) && statSync(alvo).isFile()
  if (!dentro) {
    if (caminho.startsWith('/assets/')) return json(res, 404, { erro: 'Não encontrado.' })
    alvo = join(DIST, 'index.html') // rotas do painel
  }
  res.writeHead(200, {
    'content-type': TIPOS[extname(alvo)] ?? 'application/octet-stream',
    'cache-control': caminho.startsWith('/assets/') ? 'max-age=31536000, immutable' : 'no-cache',
  })
  createReadStream(alvo).pipe(res)
}

// Canais com a contagem de regras esperando aprovação, por formato.
async function canaisComPendentes() {
  return Promise.all(
    (await listar()).map(async (canal) => {
      const pendentes = {}
      for (const formato of canal.erro ? [] : canal.formatos) {
        // Arquivo estragado não derruba a tela inicial.
        const regras = await listarRegras(canal.id, formato).catch((e) => console.error(e))
        pendentes[formato] = regras?.pendentes.length ?? 0
      }
      return { ...canal, pendentes }
    }),
  )
}

async function atender(req, res) {
  if (!local(req.headers.host)) return json(res, 403, { erro: 'Só endereço local.' })
  const caminho = new URL(req.url, 'http://localhost').pathname
  if (caminho === '/api/canais') {
    if (req.method === 'GET') return json(res, 200, await canaisComPendentes())
    if (req.method === 'POST') return json(res, 201, await criar(await corpoJson(req)))
  }
  const pedido = req.method === 'GET' && caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/logo\/([a-z]+)$/)
  if (pedido) {
    const logo = await acharLogo(pedido[1], pedido[2])
    if (logo) {
      res.writeHead(200, {
        'content-type': TIPOS[extname(logo.caminho)],
        'cache-control': 'max-age=31536000, immutable', // a versão vai no endereço
        'content-security-policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'",
      })
      return createReadStream(logo.caminho).pipe(res)
    }
  }
  const regras = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/regras\/([a-z]+)(?:\/([0-9a-f-]+))?$/)
  if (regras) {
    const [, id, formato, idRegra] = regras
    if (req.method === 'GET' && !idRegra) return json(res, 200, await listarRegras(id, formato))
    if (req.method === 'POST' && !idRegra) {
      const { regra } = await corpoJson(req)
      await adicionar(id, formato, regra)
      return json(res, 201, {})
    }
    if (req.method === 'PUT' && !idRegra) {
      const { de, para } = await corpoJson(req)
      await editar(id, formato, de, para)
      return json(res, 200, {})
    }
    if (req.method === 'DELETE' && !idRegra) {
      const { regra } = await corpoJson(req)
      await remover(id, formato, regra)
      return json(res, 200, {})
    }
    if (req.method === 'POST' && idRegra) {
      const { aprovar } = await corpoJson(req)
      if (typeof aprovar !== 'boolean') throw new ErroDeCanal('Diga se aprova ou reprova.')
      await decidir(id, formato, idRegra, aprovar)
      return json(res, 200, {})
    }
  }
  if (caminho.startsWith('/api/')) return json(res, 404, { erro: 'Não encontrado.' })
  arquivo(res, caminho)
}

if (!existsSync(join(DIST, 'index.html'))) {
  console.log('Painel ainda não montado; montando...')
  const { build } = await import('vite')
  await build({ root: WEB, configFile: join(WEB, 'vite.config.mjs') })
}

const servidor = createServer((req, res) => {
  atender(req, res).catch((e) => {
    if (!(e instanceof ErroDeCanal)) console.error(e)
    if (!res.headersSent) json(res, e instanceof ErroDeCanal ? 400 : 500, { erro: e.message })
  })
})

let porta = PORTA
servidor.on('error', (e) => {
  if (e.code !== 'EADDRINUSE' || porta >= PORTA + 10) throw e
  console.log(`Porta ${porta} ocupada, tentando ${porta + 1}.`)
  servidor.listen(++porta, '127.0.0.1')
})
servidor.on('listening', () => console.log(`Studio em http://localhost:${porta}`))
servidor.listen(porta, '127.0.0.1')
