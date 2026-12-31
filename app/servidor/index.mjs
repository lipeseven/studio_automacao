// Servidor único do Studio: API e painel já montado.
import { networkInterfaces } from 'node:os'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { pipeline } from 'node:stream'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { baixarLink, caminhoDoItem, editarItem, estadoDoAcervo, etiquetasDoAcervo, excluirItem, listarAcervo, receberArquivo, retomarAcervos } from '@studio/acervo'
import { acharLogo, criar, ErroDeCanal, excluir, listar } from '@studio/canais'
import { estado } from '@studio/maquina'
import { estadoDaFila } from '@studio/fila'
import { correcoes } from '@studio/correcoes'
import { ErroDeConta, adicionarConta, ativarConta, definirAutomatica, desistir, entrarNaConta, enviarCodigo, removerConta, verContas } from '@studio/claude'
import { buscarSons, caminhoDoSom, confirmarSom, descartarSom, editarSom, informarLicenca, licencaDoAudio, trazerSom, aprovarPedido, decidirVideoDoPedido, descartarPedido, pedirParaCena, converterCena, desfazerAlteracao, editarCena, editarEntrada, destravarCapitulo, marcarCapituloPronto, exigirImagemSolta, travarDeNovo, aprovarRascunho, aprovarVoz, pedirRessincronizacao, verRessincronizacao, caminhoDoRascunho, gerarRascunho, retomarRascunhos, verRascunho } from '@studio/edicao'
import { conferirAvisosDoCanal, retomarPreparos, rotuloDaConferencia } from '@studio/edicao/propria'
import { comPreparos } from '@studio/edicao/preparo'
import { aplicarDoChat, desfazerDoChat, falarNoChat, verChat } from '@studio/edicao/chat'
import { escolherMomento, buscarNaInternet, confirmarTrechos, segurarCor, descartarImagem, gerarDirecao, procurarDeNovo, retomarDirecoes, trocarImagem, usarLink, verDirecao } from '@studio/direcao'
import { ajusteAutomatico, aplicarAjuste, caminhoDaEscuta, caminhoDaEscutaDoAjuste, caminhoDoAudio, cortarAudios, descartarEnvio, desfazerAjuste, desfazerGravacao, editarAjuste, editarGravacao, gerarVoz, mudarAudios, prepararDeNovo, receberAudio, receberGravacao, retomarGravacoes, retomarVozes, verAjuste, verGravacao, verGravacaoDoCapitulo, verVoz, voltarAoAutomatico } from '@studio/voz'
import { aprovarCapa, decidirImagem, pedirCorrecao, editarCapa, editarThumb, imagemDaCapa, mudarItensDaCapa, verCapa, verCapaB } from '@studio/capa'
import { alterarRoteiro, aprovarRoteiro, conferirDeNovo, decidirAchado, verificarComLink, enviarRoteiro, gerarRoteiro, lerVersao, listarVersoes, restaurarVersao, retomarRoteiros, verRoteiro } from '@studio/roteiro'
import { adicionarReferencia, anotarPropostaDoCanal, caminhoDoClipe, contarPropostasDoCanal, decidirPropostaDoCanal, excluirReferencia, listarPropostasDoCanal, listarReferencias, refazerReferencia, retomarReferencias, verReferencia } from '@studio/referencias'
import { adicionar, decidir, editar, listarRegras, remover } from '@studio/regras'
import { capaDoPublicado, arquivoFinal, gerarYoutube, verYoutube, listarPublicados, publicarVideo, resumoDoPublicado, retomarPublicacoes, verPublicacao, avancarDocumento, decidirDocumento, refazerDocumento, verDocumento } from '@studio/publicacao'
import { atenderPrevia, ROTA_DA_PREVIA } from './previa.mjs'
import { avaliarAvisos, criarVideo, excluirVideo, listarVideos, moverVideo, temCapa, travarVideo, verVideo } from '@studio/videos'

// Chaves de API ficam no .env da raiz (fora do git).
try { process.loadEnvFile(new URL('../../.env', import.meta.url)) } catch { /* sem .env, sem chaves */ }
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
// Acesso pela rede (wifi de casa): OFICINA_REDE=1 no .env. Desligado, só este PC entra. Ligado, só endereços de rede privada (192.168.x, 10.x, 172.16-31.x) entram, nunca a internet.
const REDE = process.env.OFICINA_REDE === '1'
const privado = (ip) => /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/.test(ip ?? '')
const local = (host) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? '') || (REDE && /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(host ?? ''))

function json(res, status, corpo) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(corpo))
}

async function corpoJson(req, limite = 10_000) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new ErroDeCanal('Envie JSON.')
  const partes = []
  let total = 0
  for await (const parte of req) {
    total += parte.length
    if (total > limite) throw new ErroDeCanal('Pedido grande demais.')
    partes.push(parte)
  }
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8')) ?? {}
  } catch {
    throw new ErroDeCanal('JSON inválido.')
  }
}

// Entrega o arquivo e sempre o fecha, mesmo se o navegador desistir no meio (cada pulo no vídeo é um pedido abandonado).
function enviar(caminho, res, opcoes) {
  pipeline(createReadStream(caminho, opcoes), res, (e) => {
    if (e && e.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error(`${caminho}: ${e.message}`)
  })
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
  enviar(alvo, res)
}

// Serve um arquivo local com suporte a faixa (Range), para o vídeo poder pular e a imagem carregar inteira.
function servirComFaixa(req, res, arquivo, tipo, cache = 'no-store') {
  const { size } = statSync(arquivo)
  const faixa = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
  const inicio = faixa?.[1] ? Number(faixa[1]) : 0
  const fim = faixa?.[2] ? Math.min(Number(faixa[2]), size - 1) : size - 1
  if (faixa && (inicio > fim || inicio >= size)) {
    res.writeHead(416, { 'content-range': `bytes */${size}` })
    return res.end()
  }
  res.writeHead(faixa ? 206 : 200, {
    'content-type': tipo,
    'accept-ranges': 'bytes',
    'content-length': fim - inicio + 1,
    'cache-control': cache,
    ...(faixa && { 'content-range': `bytes ${inicio}-${fim}/${size}` }),
    'content-security-policy': "sandbox; default-src 'none'",
  })
  if (size === 0) return res.end()
  return enviar(arquivo, res, { start: inicio, end: fim })
}

// Filtros da busca do acervo, vindos da URL; tudo opcional.
const filtrosDoAcervo = (q) => ({
  texto: (q.get('texto') ?? '').slice(0, 200),
  etiquetas: q.getAll('etiqueta').slice(0, 20),
  qualquer: q.get('qualquer') === '1',
  tipo: q.get('tipo') ?? '',
  larguraMin: q.get('larguraMin'),
  duracaoMin: q.get('duracaoMin') ?? '',
  duracaoMax: q.get('duracaoMax') ?? '',
  ordem: q.get('ordem') ?? '',
  limite: q.get('limite'),
  pular: q.get('pular'),
})

// Regra decidida ou mexida: se o documento de arte esperava por isso, o Claude começa a proposta (sem segurar a resposta).
const andarDocumento = (id, formato) => void avancarDocumento(id, formato).catch((e) => console.error(`direção de arte ${id}: ${e.message}`))

// Canais com a contagem de regras esperando aprovação, por formato.
async function canaisComPendentes() {
  return Promise.all(
    (await listar()).map(async (canal) => {
      const pendentes = {}
      const propostas = {}
      for (const formato of canal.erro ? [] : canal.formatos) {
        // Arquivo estragado não derruba a tela inicial.
        const regras = await listarRegras(canal.id, formato).catch((e) => console.error(e))
        const documento = await verDocumento(canal.id, formato).catch((e) => console.error(e))
        pendentes[formato] = (regras?.pendentes.length ?? 0) + (documento?.estado === 'proposta' ? 1 : 0)
        propostas[formato] = (await contarPropostasDoCanal(canal.id, formato).catch((e) => console.error(e))) ?? 0
      }
      return { ...canal, pendentes, propostas }
    }),
  )
}

async function atender(req, res) {
  if (!local(req.headers.host)) return json(res, 403, { erro: 'Só endereço local.' })
  if (REDE && !privado(req.socket.remoteAddress)) return json(res, 403, { erro: 'Só a rede local.' })
  const url = new URL(req.url, 'http://localhost')
  const caminho = url.pathname
  if (caminho === '/api/chat') {
    const lugar = (o) => ({ canal: String(o.canal ?? ''), formato: String(o.formato ?? ''), video: String(o.video ?? '') })
    if (req.method === 'GET') return json(res, 200, await verChat(lugar(Object.fromEntries(url.searchParams))))
    const corpo = await corpoJson(req) // exigir JSON barra pedido vindo de outra página
    const { fim, ...conversa } = corpo.acao === 'aplicar' ? await aplicarDoChat(lugar(corpo), String(corpo.id ?? '')) : corpo.acao === 'desfazer' ? await desfazerDoChat(lugar(corpo), String(corpo.id ?? '')) : await falarNoChat(lugar(corpo), corpo.texto)
    return json(res, 200, conversa)
  }
  if (caminho === '/api/maquina' && req.method === 'GET') return json(res, 200, await estado())
  if (caminho === '/api/claude' && req.method === 'GET') return json(res, 200, await verContas())
  const conta = req.method === 'POST' && caminho.match(/^\/api\/claude\/(adicionar|ativar|automatica|entrar|codigo|remover|desistir)$/)
  if (conta) {
    const corpo = await corpoJson(req) // exigir JSON barra pedido vindo de outra página
    const id = String(corpo.id ?? '')
    if (conta[1] === 'adicionar') await entrarNaConta(await adicionarConta())
    if (conta[1] === 'ativar') await ativarConta(id)
    if (conta[1] === 'automatica') await definirAutomatica(corpo.ligada === true)
    if (conta[1] === 'entrar') await entrarNaConta(id)
    if (conta[1] === 'codigo') enviarCodigo(corpo.codigo)
    if (conta[1] === 'remover') await removerConta(id)
    if (conta[1] === 'desistir') desistir()
    return json(res, 200, await verContas())
  }
  if (caminho === '/api/canais') {
    if (req.method === 'GET') return json(res, 200, await canaisComPendentes())
    if (req.method === 'POST') return json(res, 201, await criar(await corpoJson(req)))
  }
  const umCanal = req.method === 'DELETE' && caminho.match(/^\/api\/canais\/([a-z0-9-]+)$/)
  if (umCanal) {
    const fila = await estadoDaFila()
    if (JSON.stringify([fila.rodando, fila.esperando]).includes(`"canal":"${umCanal[1]}"`)) throw new ErroDeCanal('Esse canal tem tarefa rodando ou na fila. Espere terminar.')
    return json(res, 200, await excluir(umCanal[1]))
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
      return enviar(logo.caminho, res)
    }
  }
  const documento = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/documento\/([a-z]+)$/)
  if (documento) {
    const [, id, formato] = documento
    if (req.method === 'GET') return json(res, 200, await verDocumento(id, formato))
    if (req.method === 'POST') {
      const { aprovar, refazer } = await corpoJson(req)
      try {
        if (refazer === true) await refazerDocumento(id, formato)
        else if (typeof aprovar === 'boolean') await decidirDocumento(id, formato, aprovar)
        else throw new ErroDeCanal('Diga se aprova ou descarta.')
      } finally {
        andarDocumento(id, formato)
      }
      return json(res, 200, {})
    }
  }
  const regras = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/regras\/([a-z]+)(?:\/([0-9a-f-]+))?$/)
  if (regras) {
    const [, id, formato, idRegra] = regras
    if (req.method === 'GET' && !idRegra) return json(res, 200, await listarRegras(id, formato))
    if (req.method === 'POST' && !idRegra) {
      const { regra } = await corpoJson(req)
      await adicionar(id, formato, regra)
      andarDocumento(id, formato)
      return json(res, 201, {})
    }
    if (req.method === 'PUT' && !idRegra) {
      const { de, para } = await corpoJson(req)
      await editar(id, formato, de, para)
      andarDocumento(id, formato)
      return json(res, 200, {})
    }
    if (req.method === 'DELETE' && !idRegra) {
      const { regra } = await corpoJson(req)
      await remover(id, formato, regra)
      andarDocumento(id, formato)
      return json(res, 200, {})
    }
    if (req.method === 'POST' && idRegra) {
      const { aprovar } = await corpoJson(req)
      if (typeof aprovar !== 'boolean') throw new ErroDeCanal('Diga se aprova ou reprova.')
      await decidir(id, formato, idRegra, aprovar)
      andarDocumento(id, formato)
      return json(res, 200, {})
    }
  }
  const roteiro = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/roteiro\/([a-z]+)\/([a-z0-9-]+)(?:\/(achados|aprovar|conferir|versoes|gerar|alterar)(?:\/(\d{1,3}))?(?:\/(restaurar|link))?)?$/)
  if (roteiro) {
    const [, id, formato, video, acao, numero, depois] = roteiro
    if (req.method === 'GET' && !acao) return json(res, 200, await verRoteiro(id, formato, video))
    if (req.method === 'GET' && acao === 'versoes') return json(res, 200, numero === undefined ? await listarVersoes(id, formato, video) : await lerVersao(id, formato, video, Number(numero)))
    if (req.method === 'POST') {
      const corpo = await corpoJson(req, 600_000) // um roteiro longo, com acentos, passa de 150 mil bytes
      if (!acao) return json(res, 200, await enviarRoteiro(id, formato, video, corpo.texto, ['colado', 'arquivo', 'editado'].includes(corpo.origem) ? corpo.origem : 'colado'))
      if (acao === 'versoes' && depois === 'restaurar' && numero !== undefined) return json(res, 200, await restaurarVersao(id, formato, video, Number(numero)))
      if (acao === 'achados' && numero !== undefined && depois === 'link') return json(res, 200, await verificarComLink(id, formato, video, Number(numero), corpo.url))
      if (acao === 'achados' && numero !== undefined) return json(res, 200, await decidirAchado(id, formato, video, Number(numero), corpo.decisao))
      if (acao === 'alterar') return json(res, 200, await alterarRoteiro(id, formato, video, corpo.pedido))
      if (acao === 'gerar') return json(res, 200, await gerarRoteiro(id, formato, video, corpo.instrucao, corpo.estrutura, undefined, { link: typeof corpo.link === 'string' ? corpo.link : null }))
      if (acao === 'aprovar') return json(res, 200, await aprovarRoteiro(id, formato, video))
      if (acao === 'conferir') return json(res, 200, await conferirDeNovo(id, formato, video, corpo.tudo === true))
    }
  }
  const capa = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/capa\/([a-z]+)\/([a-z0-9-]+)(?:\/(imagem|imagem-b|b|aprovar|itens|thumb|correcao|confirmar))?(?:\/(\d{1,3}))?$/)
  if (capa) {
    const [, id, formato, video, acao, numero] = capa
    if (!temCapa(formato)) return json(res, 404, { erro: 'O vídeo vertical não tem capa na Oficina.' })
    if (req.method === 'GET' && !acao) return json(res, 200, await verCapa(id, formato, video))
    if (req.method === 'GET' && acao === 'b') return json(res, 200, await verCapaB(id, formato, video))
    if (req.method === 'GET' && (acao === 'imagem' || acao === 'imagem-b')) {
      const arquivo = await imagemDaCapa(id, video, undefined, acao === 'imagem-b')
      if (!existsSync(arquivo)) return json(res, 404, { erro: 'A capa ainda não foi montada.' })
      return servirComFaixa(req, res, arquivo, 'image/png', 'no-cache')
    }
    if (req.method === 'POST') {
      const corpo = await corpoJson(req)
      if (acao === 'aprovar') return json(res, 200, await aprovarCapa(id, formato, video, corpo.aprovar !== false))
      if (acao === 'correcao') return json(res, 200, await pedirCorrecao(id, formato, video, corpo.texto))
      if (acao === 'confirmar') return json(res, 200, await decidirImagem(id, formato, video, numero === undefined ? null : Number(numero), corpo.aceitar === true))
      if (acao === 'b') return json(res, 200, await editarThumb(id, formato, video, corpo, undefined, true))
      if (acao === 'thumb') return json(res, 200, await editarThumb(id, formato, video, corpo))
      if (acao === 'itens' && numero !== undefined) return json(res, 200, await editarCapa(id, formato, video, Number(numero), corpo))
      if (acao === 'itens') return json(res, 200, await mudarItensDaCapa(id, formato, video, { adicionar: corpo.adicionar, remover: corpo.remover }))
    }
  }
  const voz = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/voz\/([a-z]+)\/([a-z0-9-]+)(?:\/(gerar|audio|enviar|arquivos)(?:\/(\d{1,3}))?)?$/)
  if (voz) {
    const [, id, formato, video, acao, numero] = voz
    if (req.method === 'GET' && !acao) return json(res, 200, await verVoz(id, formato, video))
    if (req.method === 'GET' && acao === 'audio' && numero !== undefined) {
      const arquivo = await caminhoDoAudio(id, video, Number(numero), undefined, { guia: true })
      if (!arquivo) return json(res, 404, { erro: 'Esse capítulo ainda não tem áudio.' })
      return servirComFaixa(req, res, arquivo, 'audio/flac', 'no-cache')
    }
    if (req.method === 'POST' && acao === 'enviar') {
      const partes = []
      let total = 0
      for await (const parte of req) {
        if ((total += parte.length) > 600 * 1024 ** 2) throw new ErroDeCanal('Áudio grande demais (máximo 600 MB).')
        partes.push(parte)
      }
      return json(res, 200, await receberAudio(id, formato, video, url.searchParams.get('nome'), Buffer.concat(partes), undefined, {
        aguardar: url.searchParams.has('aguardar'), substituir: url.searchParams.has('substituir'), gravado: url.searchParams.get('gravado'),
      }))
    }
    if (req.method === 'POST' && acao === 'arquivos') {
      const corpo = await corpoJson(req)
      return json(res, 200, corpo.cortar === true ? await cortarAudios(id, formato, video) : await mudarAudios(id, formato, video, corpo))
    }
    if (req.method === 'POST' && acao === 'gerar') {
      const corpo = await corpoJson(req)
      return json(res, 200, await gerarVoz(id, formato, video, { refazer: Number.isInteger(corpo.refazer) ? corpo.refazer : null, tudo: corpo.tudo === true }))
    }
  }
  // Ajuste do corte à mão (vertical).
  const ajuste = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/ajuste-de-audio\/([a-z]+)\/([a-z0-9-]+)(?:\/(escuta|editar|desfazer|automatico|aplicar))?$/)
  if (ajuste) {
    const [, id, formato, video, acao] = ajuste
    if (req.method === 'GET' && !acao) return json(res, 200, await verAjuste(id, formato, video))
    if (req.method === 'GET' && acao === 'escuta') {
      const arquivo = await caminhoDaEscutaDoAjuste(id, video)
      if (!arquivo) return json(res, 404, { erro: 'Abra o ajuste do corte de novo.' })
      return servirComFaixa(req, res, arquivo, 'audio/flac', 'no-cache')
    }
    if (req.method === 'POST' && acao) {
      const corpo = await corpoJson(req, 400_000)
      if (acao === 'editar') return json(res, 200, await editarAjuste(id, formato, video, corpo))
      if (acao === 'desfazer') return json(res, 200, await desfazerAjuste(id, formato, video))
      if (acao === 'automatico') return json(res, 200, await ajusteAutomatico(id, formato, video))
      if (acao === 'aplicar') return json(res, 200, await aplicarAjuste(id, formato, video, { mesmoFaltando: corpo.mesmoFaltando === true, revisao: Number.isInteger(corpo.revisao) ? corpo.revisao : null }))
    }
  }
  // Gravação (horizontal): a voz do Felipe por capítulo, a revisão dos cortes e a ressincronização.
  const gravacao = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/gravacao\/([a-z]+)\/([a-z0-9-]+)(?:\/(ressincronizar)|\/(\d{1,3})(?:\/(escuta|enviar|editar|desfazer|automatico|aprovar|preparar|descartar))?)?$/)
  if (gravacao) {
    const [, id, formato, video, doVideo, numero, acao] = gravacao
    const n = Number(numero)
    if (req.method === 'GET' && !doVideo && numero === undefined) return json(res, 200, { ...(await verGravacao(id, formato, video)), ressincronizacao: await verRessincronizacao(id, formato, video) })
    if (req.method === 'GET' && numero !== undefined && !acao) return json(res, 200, await verGravacaoDoCapitulo(id, formato, video, n))
    if (req.method === 'GET' && acao === 'escuta') {
      const arquivo = await caminhoDaEscuta(id, video, n)
      if (!arquivo) return json(res, 404, { erro: 'Esse capítulo ainda não tem gravação.' })
      return servirComFaixa(req, res, arquivo, 'audio/flac', 'no-cache')
    }
    // Exigir o tipo binário obriga o navegador a barrar envio vindo de outra página.
    if (req.method === 'POST' && acao === 'enviar' && req.headers['content-type'] === 'application/octet-stream') {
      try {
        return json(res, 200, await receberGravacao(id, formato, video, n, url.searchParams.get('nome'), req, { complemento: url.searchParams.get('complemento') === '1' }))
      } catch (e) {
        // Recusado: lê o resto do envio e joga fora, senão o navegador perde a conexão antes de ler o motivo.
        if (!req.destroyed) for await (const _ of req);
        throw e
      }
    }
    if (req.method === 'POST' && (doVideo || acao)) {
      const corpo = await corpoJson(req, 400_000)
      if (doVideo === 'ressincronizar') return json(res, 200, await pedirRessincronizacao(id, formato, video))
      if (acao === 'editar') return json(res, 200, await editarGravacao(id, formato, video, n, corpo))
      if (acao === 'desfazer') return json(res, 200, await desfazerGravacao(id, formato, video, n))
      if (acao === 'automatico') return json(res, 200, await voltarAoAutomatico(id, formato, video, n))
      if (acao === 'aprovar') return json(res, 200, await aprovarVoz(id, formato, video, n, { aprovar: corpo.aprovar !== false, mesmoFaltando: corpo.mesmoFaltando === true, revisao: Number.isInteger(corpo.revisao) ? corpo.revisao : null }))
      if (acao === 'preparar') return json(res, 200, await prepararDeNovo(id, formato, video, n))
      if (acao === 'descartar') return json(res, 200, await descartarEnvio(id, formato, video, n))
    }
  }
  const direcao = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/direcao\/([a-z]+)\/([a-z0-9-]+)(?:\/(gerar|procurar|trecho|confirmar|descartar|link|internet)(?:\/(\d{1,3})\/(t\d{1,4}))?)?$/)
  if (direcao) {
    const [, id, formato, video, acao, capitulo, trecho] = direcao
    if (req.method === 'GET' && !acao) return json(res, 200, await verDirecao(id, formato, video))
    if (req.method === 'POST') {
      const corpo = await corpoJson(req)
      if (acao === 'gerar') return json(res, 200, await gerarDirecao(id, formato, video, { refazer: Number.isInteger(corpo.refazer) ? corpo.refazer : null, tudo: corpo.tudo === true }))
      if (acao === 'procurar') return json(res, 200, await procurarDeNovo(id, formato, video))
      if (acao === 'cor') { await segurarCor(id, formato, video, Number(corpo.capitulo), String(corpo.trecho), corpo.cor); return json(res, 200, {}) }
      if (acao === 'confirmar') return json(res, 200, { confirmados: await confirmarTrechos(id, formato, video, { capitulo: Number.isInteger(corpo.capitulo) ? corpo.capitulo : null, trecho: typeof corpo.trecho === 'string' ? corpo.trecho : null }) })
      // Trocar a imagem de um trecho respeita a trava do capítulo.
      if (trecho) await exigirImagemSolta(id, video, Number(capitulo))
      if (acao === 'descartar' && trecho) return json(res, 200, await descartarImagem(id, formato, video, Number(capitulo), trecho))
      if (acao === 'internet' && trecho) return json(res, 200, await buscarNaInternet(id, formato, video, Number(capitulo), trecho, undefined, { so: corpo.so === 'video' ? 'video' : null }))
      if (acao === 'link' && trecho) return json(res, 200, await usarLink(id, formato, video, Number(capitulo), trecho, corpo.link))
      if (acao === 'trecho' && trecho && typeof corpo.inicio === 'number') return json(res, 200, await escolherMomento(id, formato, video, Number(capitulo), trecho, corpo.inicio))
      if (acao === 'trecho' && trecho) return json(res, 200, await trocarImagem(id, formato, video, Number(capitulo), trecho, typeof corpo.item === 'string' ? corpo.item : null))
    }
  }
  if (req.method === 'GET' && ROTA_DA_PREVIA.test(caminho)) return atenderPrevia(req, res, caminho, servirComFaixa)
  const rascunho = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/rascunho\/([a-z]+)\/([a-z0-9-]+)(?:\/(gerar|aprovar|video|desfazer|pedido-aprovar|pedido-descartar|pedido-video))?$/)
  if (rascunho) {
    const [, id, formato, video, acao] = rascunho
    if (req.method === 'GET' && !acao) return json(res, 200, await verRascunho(id, formato, video))
    if (req.method === 'GET' && acao === 'video') {
      const arquivo = await caminhoDoRascunho(id, video)
      if (!arquivo) return json(res, 404, { erro: 'O rascunho ainda não foi montado.' })
      return servirComFaixa(req, res, arquivo, 'video/mp4', 'no-cache')
    }
    if (req.method === 'POST') {
      const corpo = await corpoJson(req)
      if (acao === 'gerar') return json(res, 200, await gerarRascunho(id, formato, video, { refazer: Number.isInteger(corpo.refazer) ? corpo.refazer : null, tudo: corpo.tudo === true, semClaude: corpo.semClaude === true, ajuste: typeof corpo.ajuste === 'string' ? corpo.ajuste : '' }))
      if (acao === 'aprovar') return json(res, 200, await aprovarRascunho(id, formato, video))
      if (acao === 'pedido-aprovar') return json(res, 200, await aprovarPedido(id, formato, video, String(corpo.id ?? ''), corpo.modo === 'cena' ? 'cena' : 'reutilizavel'))
      if (acao === 'pedido-descartar') return json(res, 200, await descartarPedido(id, formato, video, String(corpo.id ?? '')))
      if (acao === 'pedido-video') return json(res, 200, await decidirVideoDoPedido(id, formato, video, String(corpo.id ?? ''), corpo.confirmar === true))
      if (acao === 'desfazer') return json(res, 200, await desfazerAlteracao(id, formato, video, String(corpo.id ?? ''), { dispensar: corpo.dispensar === true }))
    }
  }
  const edicaoManual = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/rascunho\/([a-z]+)\/([a-z0-9-]+)\/(cena|entrada|converter|pedido|som|destravar|travar|pronto)\/(\d{1,3})(?:\/([\w-]+))?$/)
  if (edicaoManual && req.method === 'POST') {
    const [, id, formato, video, tipo, cap, cena] = edicaoManual
    const corpo = await corpoJson(req, tipo === 'som' ? 200_000 : undefined)
    if (tipo === 'som' && !cena) return json(res, 200, await editarSom(id, formato, video, Number(cap), corpo.som))
    if (tipo === 'cena' && cena) return json(res, 200, await editarCena(id, formato, video, Number(cap), cena, corpo))
    if (tipo === 'converter' && cena) return json(res, 200, await converterCena(id, formato, video, Number(cap), cena, corpo))
    if (tipo === 'pedido' && cena) return json(res, 200, await pedirParaCena(id, formato, video, Number(cap), cena, corpo))
    if (tipo === 'pronto') return json(res, 200, await marcarCapituloPronto(id, formato, video, Number(cap), corpo.pronto === true))
    if (tipo === 'destravar') return json(res, 200, await destravarCapitulo(id, formato, video, Number(cap)))
    if (tipo === 'travar') return json(res, 200, await travarDeNovo(id, formato, video, Number(cap)))
    if (tipo === 'entrada') return json(res, 200, await editarEntrada(id, formato, video, Number(cap), corpo.entrada ?? null))
  }
  // Sons do formato: ouvir, procurar (acervo e Freesound), trazer, confirmar e descartar; e a licença de um áudio do acervo.
  const licenca = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/licenca\/([0-9a-f]{12})$/)
  if (licenca && req.method === 'GET') return json(res, 200, await licencaDoAudio(licenca[1], licenca[2]))
  if (licenca && req.method === 'POST') return json(res, 200, await informarLicenca(licenca[1], licenca[2], await corpoJson(req)))
  const sons = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/sons\/([a-z]+)\/(?:arquivo\/([a-z0-9-]+)|(buscar|trazer|confirmar|descartar))$/)
  if (sons) {
    const [, id, formato, som, acao] = sons
    if (req.method === 'GET' && som) {
      const achado = await caminhoDoSom(id, formato, som)
      if (!achado) return json(res, 404, { erro: 'Esse som não está mais no acervo.' })
      return servirComFaixa(req, res, achado.caminho, achado.tipo, 'no-cache')
    }
    if (req.method === 'POST' && acao) {
      const corpo = await corpoJson(req)
      if (acao === 'buscar') return json(res, 200, await buscarSons(id, formato, { texto: corpo.texto, tipo: corpo.tipo, internet: corpo.internet === true }))
      if (acao === 'trazer') return json(res, 200, await trazerSom(id, formato, corpo))
      if (acao === 'confirmar') await confirmarSom(id, formato, String(corpo.som ?? ''), { video: typeof corpo.video === 'string' && /^[a-z0-9-]+$/.test(corpo.video) ? corpo.video : null })
      else await descartarSom(id, formato, String(corpo.som ?? ''))
      return json(res, 200, {})
    }
  }
  // Botão do aviso "Falta no canal". corpoJson exige o cabeçalho de JSON: pedido vindo de outra página é barrado pelo navegador.
  const doAviso = req.method === 'POST' && caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/videos\/([a-z]+)\/([a-z0-9-]+)\/avisos$/)
  if (doAviso) {
    await corpoJson(req)
    return json(res, 200, await conferirAvisosDoCanal(...doAviso.slice(1)))
  }
  const videos = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/videos\/([a-z]+)(?:\/([a-z0-9-]+))?$/)
  if (videos) {
    const [, id, formato, video] = videos
    if (req.method === 'GET' && !video) return json(res, 200, await comPreparos(id, formato, await listarVideos(id, formato)))
    if (req.method === 'POST' && !video) return json(res, 201, await criarVideo(id, formato, (await corpoJson(req)).titulo))
    if (req.method === 'GET' && video) {
      await avaliarAvisos(id, formato, video) // aviso resolvido some ao abrir o vídeo
      const [v] = await comPreparos(id, formato, [await verVideo(id, formato, video)])
      return json(res, 200, { ...v, conferirAvisos: await rotuloDaConferencia(id, formato) })
    }
    if (req.method === 'PATCH' && video) {
      const { coluna, travado } = await corpoJson(req)
      if (typeof travado === 'boolean') return json(res, 200, await travarVideo(id, formato, video, travado))
      return json(res, 200, await moverVideo(id, formato, video, coluna))
    }
    // Exigir o cabeçalho de JSON obriga o navegador a barrar pedido vindo de outra página.
    if (req.method === 'DELETE' && video && req.headers['content-type'] === 'application/json') {
      await excluirVideo(id, formato, video)
      return json(res, 200, {})
    }
  }
  const publicacao = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/publicacao\/([a-z]+)(?:\/([a-z0-9-]+)(?:\/(capa|resumo))?)?$/)
  if (publicacao) {
    const [, id, formato, video, arquivo] = publicacao
    if (req.method === 'GET' && !video) return json(res, 200, await listarPublicados(id, formato))
    if (req.method === 'GET' && arquivo) {
      const alvo = arquivo === 'capa' ? capaDoPublicado(id, video) : resumoDoPublicado(id, video)
      if (!existsSync(alvo)) return json(res, 404, { erro: 'Esse vídeo não está entre os publicados.' })
      return servirComFaixa(req, res, alvo, arquivo === 'capa' ? 'image/png' : 'text/plain; charset=utf-8', 'no-cache')
    }
    if (req.method === 'GET') return json(res, 200, await verPublicacao(id, formato, video))
    // corpoJson exige o cabeçalho de JSON: pedido vindo de outra página é barrado pelo navegador.
    if (req.method === 'POST' && video && !arquivo) { const corpo = await corpoJson(req); return json(res, 200, await publicarVideo(id, formato, video, undefined, { link: corpo.link })) }
  }
  const clipe = req.method === 'GET' && caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/clipes\/([a-z]+)\/([\w-]{11})\/([0-9a-f]{10}_\d+\.mp4)$/)
  if (clipe) {
    const arquivo = await caminhoDoClipe(...clipe.slice(1))
    if (!arquivo) return json(res, 404, { erro: 'Esse clipe já foi apagado.' })
    return servirComFaixa(req, res, arquivo, 'video/mp4')
  }
  const acervo = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/acervo(?:\/(estado|etiquetas|arquivos|link))?$/)
  if (acervo) {
    const [, id, parte] = acervo
    if (req.method === 'GET' && !parte) return json(res, 200, await listarAcervo(id, filtrosDoAcervo(url.searchParams)))
    if (req.method === 'GET' && parte === 'estado') return json(res, 200, await estadoDoAcervo(id))
    if (req.method === 'GET' && parte === 'etiquetas') return json(res, 200, await etiquetasDoAcervo(id))
    if (req.method === 'POST' && parte === 'link') return json(res, 202, await baixarLink(id, (await corpoJson(req)).link))
    // Exigir o tipo binário obriga o navegador a barrar envio vindo de outra página.
    if (req.method === 'POST' && parte === 'arquivos' && req.headers['content-type'] === 'application/octet-stream') {
      return json(res, 201, await receberArquivo(id, url.searchParams.get('nome'), req))
    }
  }
  const itemDoAcervo = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/acervo\/(item|arquivo|miniatura)\/([0-9a-f]{12})$/)
  if (itemDoAcervo) {
    const [, id, parte, item] = itemDoAcervo
    if (req.method === 'GET' && parte !== 'item') {
      const achado = await caminhoDoItem(id, item, parte)
      if (!achado || !existsSync(achado.caminho)) return json(res, 404, { erro: 'Esse item não está mais no acervo.' })
      return servirComFaixa(req, res, achado.caminho, achado.tipo, parte === 'miniatura' ? 'max-age=31536000, immutable' : 'no-cache')
    }
    if (req.method === 'PATCH' && parte === 'item') return json(res, 200, await editarItem(id, item, await corpoJson(req)))
    if (req.method === 'DELETE' && parte === 'item' && req.headers['content-type'] === 'application/json') {
      await excluirItem(id, item)
      return json(res, 200, {})
    }
  }
  const props = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/propostas\/([a-z]+)(?:\/([0-9a-f]{10}))?$/)
  if (props) {
    const [, id, formato, proposta] = props
    if (req.method === 'GET' && !proposta) return json(res, 200, await listarPropostasDoCanal(id, formato))
    if (req.method === 'POST' && proposta) {
      const corpo = await corpoJson(req)
      if (typeof corpo.nota === 'string') await anotarPropostaDoCanal(id, formato, proposta, corpo.nota)
      else await decidirPropostaDoCanal(id, formato, proposta, corpo.estado)
      return json(res, 200, {})
    }
  }
  const youtube = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/youtube\/([a-z]+)\/([a-z0-9-]+)(?:\/(pasta))?$/)
  if (youtube) {
    const [, id, formato, video, acao] = youtube
    if (req.method === 'GET' && !acao) return json(res, 200, await verYoutube(id, formato, video))
    if (req.method === 'POST') {
      await corpoJson(req)
      if (!acao) return json(res, 200, await gerarYoutube(id, formato, video))
      // Abre uma janela nesta máquina: só faz sentido (e só vale) para quem está nela.
      if (!/^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress ?? '')) return json(res, 403, { erro: 'A pasta só abre no computador da Oficina.' })
      const arquivo = await arquivoFinal(id, formato, video)
      spawn('explorer', [`/select,"${arquivo}"`], { detached: true, windowsVerbatimArguments: true }).unref()
      return json(res, 200, { arquivo: basename(arquivo) })
    }
  }
  const correcao = caminho.match(/^\/api\/correcoes(?:\/([0-9a-f]{8})(?:\/(responder|autorizar|tentar)|\/imagem\/(\d\.(?:png|jpg|webp)))?)?$/)
  if (correcao) {
    const [, id, acao, imagem] = correcao
    if (req.method === 'GET' && !id) return json(res, 200, await correcoes.listar())
    if (req.method === 'GET' && imagem) {
      const achada = await correcoes.imagem(id, imagem)
      return servirComFaixa(req, res, achada.caminho, achada.tipo)
    }
    // Correção altera o código: só deste computador, mesmo com o acesso pela rede ligado.
    if (!/^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress ?? '')) return json(res, 403, { erro: 'Correções só podem ser pedidas neste computador.' })
    if (req.method === 'POST' && !id) return json(res, 201, await correcoes.criar(await corpoJson(req, 16_000_000)))
    if (req.method === 'POST' && acao) {
      const corpo = await corpoJson(req)
      return json(res, 200, await (acao === 'responder' ? correcoes.responder(id, corpo.texto) : acao === 'autorizar' ? correcoes.autorizar(id) : correcoes.tentarDeNovo(id)))
    }
    if (req.method === 'DELETE' && id && !acao && req.headers['content-type'] === 'application/json') {
      await correcoes.excluir(id)
      return json(res, 200, {})
    }
  }
  if (req.method === 'GET' && caminho === '/api/fila') {
    const [fila, canais] = await Promise.all([estadoDaFila(), listar()])
    const nomes = Object.fromEntries(canais.map((c) => [c.id, c.nome]))
    const nomeado = (x) => ({ ...x, canalNome: nomes[x.canal] ?? x.canal })
    return json(res, 200, { ...fila, rodando: fila.rodando.map(nomeado), esperando: fila.esperando.map(nomeado), terminadas: fila.terminadas.map(nomeado) })
  }
  const refs = caminho.match(/^\/api\/canais\/([a-z0-9-]+)\/referencias\/([a-z]+)(?:\/([\w-]{11}))?$/)
  if (refs) {
    const [, id, formato, ref] = refs
    if (req.method === 'GET') return json(res, 200, await (ref ? verReferencia(id, formato, ref) : listarReferencias(id, formato)))
    if (req.method === 'POST' && !ref) {
      const { link, foco } = await corpoJson(req)
      await adicionarReferencia(id, formato, link, foco)
      return json(res, 201, {})
    }
    if (ref && req.headers['content-type'] === 'application/json') {
      if (req.method === 'POST') await refazerReferencia(id, formato, ref)
      else if (req.method === 'DELETE') await excluirReferencia(id, formato, ref)
      else return json(res, 404, { erro: 'Não encontrado.' })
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
    const doPedido = e instanceof ErroDeCanal || e instanceof ErroDeConta
    if (!doPedido) console.error(e)
    if (!res.headersSent) json(res, doPedido ? 400 : 500, { erro: e.message })
  })
})

// Com --abrir (o .bat), mostra o painel; ligar de novo só reabre o que já está no ar.
const abrir = () => {
  if (process.argv.includes('--abrir')) spawn('explorer', [`http://localhost:${porta}`], { detached: true }).unref()
}
const jaNoAr = () =>
  fetch(`http://127.0.0.1:${porta}/api/canais`, { signal: AbortSignal.timeout(2000) })
    .then(async (r) => r.ok && Array.isArray(await r.json()))
    .catch(() => false)

const ESCUTA = REDE ? '0.0.0.0' : '127.0.0.1'
let porta = PORTA
servidor.on('error', async (e) => {
  if (e.code !== 'EADDRINUSE' || porta >= PORTA + 10) throw e
  if (process.argv.includes('--abrir') && (await jaNoAr())) return abrir()
  console.log(`Porta ${porta} ocupada, tentando ${porta + 1}.`)
  servidor.listen(++porta, ESCUTA)
})
servidor.on('listening', () => {
  retomarReferencias().catch((e) => console.error(e))
  retomarAcervos().catch((e) => console.error(e))
  retomarRoteiros().catch((e) => console.error(e))
  retomarVozes().catch((e) => console.error(e))
  retomarGravacoes().catch((e) => console.error(e))
  retomarDirecoes().catch((e) => console.error(e))
  retomarRascunhos().catch((e) => console.error(e))
  retomarPublicacoes().catch((e) => console.error(e))
  retomarPreparos().catch((e) => console.error(e))
  correcoes.retomar().catch((e) => console.error(e))
  console.log(`Oficina em http://localhost:${porta}`)
  if (REDE) for (const lista of Object.values(networkInterfaces())) for (const a of lista ?? []) if (a.family === 'IPv4' && !a.internal) console.log(`Na rede: http://${a.address}:${porta}`)
  abrir()
})
servidor.listen(porta, ESCUTA)
