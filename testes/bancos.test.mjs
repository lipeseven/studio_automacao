// Pexels e Pixabay na busca da Direção: limite, cache, chave, conferência e crédito. Rede e Claude falsos. Rodar: npm run teste
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { listarAcervo } from '@studio/acervo'
import { buscarNaInternet, confirmarTrechos, descartarImagem, verDirecao } from '@studio/direcao'
import { bancosDoCanal, local, procurarNoBanco, procurarNosBancos } from '../nucleo/direcao/bancos.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-bancos-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }))
const env = { PEXELS_API_KEY: 'chave-pexels', PIXABAY_API_KEY: 'chave-pixabay' }
let n = 0
const novo = (extra) => ({ dir: join(pasta, `uso${++n}`), env, esperar: async () => assert.fail('não era para esperar'), ...extra })
const json = (d, headers = {}, status = 200) => new Response(JSON.stringify(d), { status, headers })

const foto = { id: 1, width: 6000, height: 4000, url: 'https://www.pexels.com/photo/wet-asphalt-1/', photographer: 'Ana', alt: 'Wet asphalt', src: { original: 'https://images.pexels.com/1.jpg', medium: 'https://images.pexels.com/1m.jpg' } }
const arq = (h, o = {}) => ({ file_type: 'video/mp4', width: (h * 16) / 9, height: h, fps: 30, link: `https://videos.pexels.com/${h}.mp4`, ...o })
const filme = { id: 2, url: 'https://www.pexels.com/video/rain-on-the-road-2/', duration: 10, user: { name: 'Bia' }, video_files: [arq(540), arq(2160), arq(1080), arq(1080, { fps: 60, link: 'https://videos.pexels.com/1080p60.mp4' })] }
const hit = (o = {}) => ({ id: 3, pageURL: 'https://pixabay.com/photos/rain-3/', tags: 'rain, road', user: 'Caio', imageWidth: 5000, imageHeight: 3000, webformatURL: 'https://pixabay.com/get/3_640.jpg', largeImageURL: 'https://pixabay.com/get/3_1280.jpg', ...o })

test('bancos: lê foto e vídeo com página, autor e licença; vídeo até 1080p; imagem gerada fica de fora', async () => {
  const pedidos = []
  const buscar = async (url, o) => (pedidos.push([url, o.headers.authorization]), json(url.includes('videos') ? { videos: [filme, { ...filme, duration: 900 }] } : { photos: [foto, { ...foto, width: 500 }] }))
  const [f, ...resto] = await procurarNoBanco('pexels', 'imagem', 'asfalto molhado', novo({ buscar, idioma: 'pt' }))
  assert.deepEqual([f.url, f.credito, resto.length], [foto.src.original, { fonte: 'Pexels', licenca: 'Licença Pexels', licencaUrl: 'https://www.pexels.com/license/', autor: 'Ana', pagina: foto.url }, 0])
  assert.match(pedidos[0][0], /^https:\/\/api\.pexels\.com\/v1\/search\?query=asfalto\+molhado&.*orientation=landscape&locale=pt-BR/)
  assert.equal(pedidos[0][1], 'chave-pexels')
  const v = await procurarNoBanco('pexels', 'video', 'rain', novo({ buscar, vertical: true }))
  assert.deepEqual(v.map((x) => [x.url, x.altura, x.titulo]), [['https://videos.pexels.com/1080p60.mp4', 1080, 'rain on the road']])
  assert.match(pedidos[1][0], /v1\/videos\/search\?.*portrait/)
  const p = await procurarNoBanco('pixabay', 'imagem', 'chuva', novo({ buscar: async () => json({ hits: [hit(), hit({ isAiGenerated: true })] }) }))
  assert.deepEqual(p.map((x) => [x.url, x.credito.autor, x.pagina]), [['https://pixabay.com/get/3_1280.jpg', 'Caio', 'https://pixabay.com/photos/rain-3/']])
})

test('bancos: a mesma busca não gasta outro pedido em 24 h, e a chave não fica gravada', async () => {
  let pedidos = 0
  const o = novo({ buscar: async () => (pedidos++, json({ hits: [hit()] })) })
  await Promise.all([1, 2, 3].map(() => procurarNoBanco('pixabay', 'imagem', 'chuva', o)))
  assert.equal(pedidos, 1)
  const arquivos = readdirSync(o.dir).map((a) => [join(o.dir, a), readFileSync(join(o.dir, a), 'utf8')])
  assert.ok(arquivos.every(([, t]) => !t.includes('chave-pixabay')))
  const [guardada, texto] = arquivos.find(([a]) => a.includes('busca-'))
  writeFileSync(guardada, JSON.stringify({ ...JSON.parse(texto), em: Date.now() - 25 * 3600_000 }))
  await procurarNoBanco('pixabay', 'imagem', 'chuva', o)
  assert.equal(pedidos, 2)
})

test('bancos: limite de uso espera o minuto, não espera a hora, e o 429 bloqueia até a volta', async () => {
  const cheio = (dir, quantos) => (mkdirSync(dir, { recursive: true }), JSON.stringify({ pedidos: Array(quantos).fill(Date.now() - 59_500) }))
  const px = novo({ buscar: async () => assert.fail('passou do limite') })
  writeFileSync(join(px.dir, 'uso-pexels.json'), cheio(px.dir, 180))
  await assert.rejects(procurarNoBanco('pexels', 'imagem', 'x', px), /limite de uso do Pexels atingido, volta às/)

  let esperou = 0
  const pb = novo({ buscar: async () => json({ hits: [] }), esperar: (ms) => (esperou++, new Promise((r) => setTimeout(r, ms))) })
  writeFileSync(join(pb.dir, 'uso-pixabay.json'), cheio(pb.dir, 90))
  assert.deepEqual(await procurarNoBanco('pixabay', 'imagem', 'x', pb), [])
  assert.equal(esperou, 1)

  let pedidos = 0
  const barrado = novo({ buscar: async () => (pedidos++, new Response('API rate limit exceeded', { status: 429 })) })
  for (const termos of ['a', 'b']) await assert.rejects(procurarNoBanco('pexels', 'imagem', termos, barrado), /limite de uso/)
  assert.equal(pedidos, 1)
  const acabou = novo({ buscar: async () => (pedidos++, json({ photos: [foto] }, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 5 * 86400) })) })
  assert.equal((await procurarNoBanco('pexels', 'imagem', 'a', acabou)).length, 1)
  await assert.rejects(procurarNoBanco('pexels', 'imagem', 'b', acabou), /limite de uso do Pexels atingido, volta em/)
  assert.equal(pedidos, 2)
})

test('bancos: um que falha não derruba o outro, e o erro nunca mostra a chave', async () => {
  const motivos = []
  const o = novo({ buscar: async (url) => { if (url.includes('pixabay')) throw new Error(`falhou ${url}`); return json({ photos: [foto] }) }, aoFalhar: (m) => motivos.push(m) })
  assert.equal((await procurarNosBancos(['pexels', 'pixabay'], 'imagem', 'x', o)).length, 1)
  assert.deepEqual(motivos, ['o Pixabay não respondeu'])
  await assert.rejects(procurarNoBanco('pixabay', 'imagem', 'x', novo({ buscar: async () => new Response('[ERROR 400] Invalid or missing API key', { status: 400 }) })), /recusou a chave \(PIXABAY_API_KEY no \.env\)/)
  assert.deepEqual(bancosDoCanal({}, { PEXELS_API_KEY: ' ' }), { prontos: [], semChave: ['PEXELS_API_KEY', 'PIXABAY_API_KEY'] })
  assert.deepEqual(bancosDoCanal({ bancos: ['pixabay', 'outro'] }, env), { prontos: ['pixabay'], semChave: [] })
  assert.deepEqual(bancosDoCanal({ bancos: [] }, {}), { prontos: [], semChave: [] })
})

// ---------------------------------------------------------------- na Direção
const canal = join(pasta, 'x')
const acervo = join(canal, 'acervo')
mkdirSync(acervo, { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n[direcao]\nvideos=["commons"]\n')
const ffmpeg = (...args) => assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true }).status, 0)
const [jpg, mp4] = [join(pasta, 'foto.jpg'), join(pasta, 'filme.mp4')]
ffmpeg('-f', 'lavfi', '-i', 'testsrc=size=1920x1080:rate=1', '-frames:v', '1', jpg)
ffmpeg('-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=10:duration=8', '-f', 'lavfi', '-i', 'sine=duration=8', '-c:v', 'libx264', '-preset', 'ultrafast', '-shortest', mp4)
const alvo = (id) => ['x', 'horizontal', id]
function criarVideo(id, o = {}) {
  const dir = join(canal, 'dados', 'videos', id)
  for (const d of ['roteiro', 'direcao']) mkdirSync(join(dir, d), { recursive: true })
  writeFileSync(join(dir, 'video.json'), JSON.stringify({ titulo: id, formato: 'horizontal', criado: '2026-01-01', atual: 2, alcancado: 2 }))
  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'A chuva caiu.\n')
  const t = { id: 't1', a: 0, b: 2, inicio: 0, fim: 3, texto: 'A chuva caiu.', personagem: null, busca: `chuva na pista ${id}`, buscaVideo: `rain road ${id}`, tipo: 'imagem', intencao: 'chuva', situacao: 'nao_encontrado', item: null, nota: 0, alternativas: [], motivo: '', manual: false }
  writeFileSync(join(dir, 'direcao/direcao.json'), JSON.stringify({ capitulos: [{ n: 0, titulo: 'Roteiro', hash: 'h', takes: [{ ...t, ...o }, { ...t, ...o, id: 't2' }] }] }))
  return dir
}
const trechoDe = async (id) => (await verDirecao(...alvo(id), pasta)).capitulos[0].takes[0]
const avisos = (dir) => readFileSync(join(dir, 'atividade.jsonl'), 'utf8').split('\n').filter((l) => l.includes('Bancos de imagem'))
const baixados = () => (existsSync(join(acervo, 'baixados')) ? readdirSync(join(acervo, 'baixados')) : [])

// Troca a rede e as chaves só durante a tarefa.
local.dir = join(pasta, 'cache')
async function comRede(rede, chaves, tarefa) {
  const antes = { fetch: globalThis.fetch, ...Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]])) }
  globalThis.fetch = rede
  for (const k of Object.keys(env)) if (chaves[k]) process.env[k] = chaves[k]; else delete process.env[k]
  try { return await tarefa() } finally {
    globalThis.fetch = antes.fetch
    for (const k of Object.keys(env)) if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k]
  }
}
const rede = (extra = {}) => async (url) => {
  url = String(url)
  for (const [parte, r] of Object.entries(extra)) if (url.includes(parte)) return r()
  if (url.startsWith('https://api.pexels.com/v1/videos/')) return json({ videos: [filme] })
  if (url.startsWith('https://api.pexels.com/')) return json({ photos: [foto] })
  if (url.startsWith('https://pixabay.com/api/')) return json({ hits: [] })
  if (url.startsWith('https://images.pexels.com/')) return new Response(readFileSync(jpg), { headers: { 'content-type': 'image/jpeg' } })
  if (url.startsWith('https://videos.pexels.com/')) return new Response(readFileSync(mp4), { headers: { 'content-type': 'video/mp4' } })
  assert.fail(`rede no teste: ${url}`)
}
const semSonnet = async () => assert.fail('o banco já resolveu: não precisa pesquisar')

test('direção: foto do banco é conferida antes de baixar, entra a confirmar com o crédito, e a recusada é apagada', async () => {
  await comRede(rede(), env, async () => {
    criarVideo('foto')
    let visto = ''
    await buscarNaInternet(...alvo('foto'), 0, 't1', pasta, { so: 'imagem', perguntar: semSonnet, olharImagem: async (p) => ((visto = p), '[0]') })
    assert.match(visto, /\[0\] dados\/recortes\/.*0\.jpg \| Wet asphalt/)
    const t = await trechoDe('foto')
    assert.deepEqual([t.situacao, t.fonte, t.credito.autor, t.credito.licenca, t.motivo], ['nao_validado', foto.url, 'Ana', 'Licença Pexels', 'Imagem do Pexels (Licença Pexels, de Ana): confirme.'])
    assert.equal((await listarAcervo('x', { limite: 10 }, pasta)).itens.length, 0) // escondida até confirmar
    // A mesma foto não se repete em outra fala do vídeo.
    await buscarNaInternet(...alvo('foto'), 0, 't2', pasta, { so: 'imagem', perguntar: async () => '[]', olharImagem: async () => assert.fail('nada novo para olhar') })
    await descartarImagem(...alvo('foto'), 0, 't1', pasta)
    assert.deepEqual(baixados(), [])
  })
})

test('direção: conferência que recusa não baixa nada e a busca segue para o Sonnet; personagem e meme nem consultam o banco', async () => {
  await comRede(rede({ 'images.pexels.com/1.jpg': () => assert.fail('recusada: não era para baixar') }), env, async () => {
    criarVideo('recusa')
    let pesquisou = 0
    const perguntar = async () => (pesquisou++, '[]')
    assert.equal((await buscarNaInternet(...alvo('recusa'), 0, 't1', pasta, { so: 'imagem', perguntar, olharImagem: async () => '[]' })).achou, false)
    for (const [id, o] of [['pessoa', { personagem: 'Senna' }], ['piada', { busca: 'meme espanto' }]]) {
      criarVideo(id, o)
      await buscarNaInternet(...alvo(id), 0, 't1', pasta, { so: 'imagem', perguntar, olharImagem: async () => assert.fail('banco não serve') })
    }
    assert.equal(pesquisou, 3)
  })
})

test('direção: vídeo do banco vem depois das outras fontes, conferido, cortado e sem áudio', async () => {
  await comRede(rede({ 'commons.wikimedia.org': () => json({ query: { pages: [] } }) }), env, async () => {
    const { acharVideos } = await import('../nucleo/direcao/videos.mjs')
    const ordem = []
    criarVideo('filme', { tipo: 'video' })
    const buscarVideos = (o) => (ordem.push(...o.fontes), acharVideos({ ...o, perguntar: async () => '[0]' }))
    await buscarNaInternet(...alvo('filme'), 0, 't1', pasta, { so: 'video', buscarVideos, olhar: async () => '{"serve":true,"de":3,"ate":12}' })
    assert.deepEqual(ordem, ['commons', 'bancos'])
  })
  const t = await trechoDe('filme')
  assert.deepEqual([t.situacao, t.fonte, t.credito.autor, t.credito.de, t.credito.ate, t.videoInicio], ['nao_validado', filme.url, 'Bia', 1, 6, undefined])
  assert.match(t.motivo, /^Vídeo do Pexels \(Licença Pexels, de Bia/)
  const [nome] = baixados()
  const canais = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'csv=p=0', join(acervo, 'baixados', nome)], { windowsHide: true }).stdout.toString()
  assert.doesNotMatch(canais, /audio/)
  assert.equal(Math.round(Number(canais.match(/[\d.]+/)[0])), 5)
  await confirmarTrechos(...alvo('filme'), { trecho: 't1' }, pasta)
  const [item] = (await listarAcervo('x', { limite: 10 }, pasta)).itens
  assert.deepEqual([item.link, item.credito.licencaUrl], [filme.url, 'https://www.pexels.com/license/'])
})

test('direção: sem chave ou com o banco fora do ar a busca segue, com um aviso só por vídeo', async () => {
  const o = { so: 'imagem', perguntar: async () => '[]', olharImagem: async () => assert.fail('sem banco') }
  await comRede(async (u) => assert.fail(`rede no teste: ${u}`), {}, async () => {
    const dir = criarVideo('semchave')
    for (const t of ['t1', 't2']) assert.equal((await buscarNaInternet(...alvo('semchave'), 0, t, pasta, o)).achou, false)
    assert.equal(avisos(dir).length, 1)
    assert.match(avisos(dir)[0], /falta PEXELS_API_KEY e PIXABAY_API_KEY no arquivo \.env/)
  })
  await comRede(async () => new Response('fora', { status: 500 }), env, async () => {
    const dir = criarVideo('fora', { busca: 'neblina' })
    for (const t of ['t1', 't2']) await buscarNaInternet(...alvo('fora'), 0, t, pasta, o)
    assert.equal(avisos(dir).length, 2) // um por banco
  })
})
