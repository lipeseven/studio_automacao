// Direção conforme o canal (meme, 3D) e vídeo livre da internet. Pasta temporária, sem Claude, sem rede. Rodar: npm run teste
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { listarAcervo } from '@studio/acervo'
import { ler } from '@studio/canais'
import { medir } from '../nucleo/acervo/midia.mjs'
import { buscarNaInternet, completarComVideos, confirmarTrechos, descartarImagem, segurarCor, montarTrechos, procurarDeNovo, promptDoDiretor, trocarImagem, verDirecao } from '@studio/direcao'
import { modelosDaDirecao, opcoesDaDirecao } from '../nucleo/direcao/opcoes.mjs'
import { baixarTrecho, programa } from '../nucleo/acervo/ytdlp.mjs'
import { acharVideos, conferirPelosQuadros, fontesDeVideo, lerConferencia, lerDoCommons, lerDoYoutube, procurarNoCommons, procurarNosOficiais } from '../nucleo/direcao/videos.mjs'

const PROMPT_DE_ANTES = '41625ba0c18bf515845654e0f348dad1d6fe9c08' // sha1 do pedido antes das opções por canal; muda só se o texto comum mudar de propósito
const frasesDoCap = [{ inicio: 0, fim: 3.2, texto: 'E sumiram sem deixar explicações.' }]
const pedir = (canal, extra = {}) => promptDoDiretor({ canal, capitulo: 'Zoe', frasesDoCap, nomesNoAcervo: ['Zoe'], orientacao: 'Evitar spoiler.', ...extra })

test('prompt: o do Runeterra só ganha a busca de vídeo; sem ela é idêntico ao de antes, letra por letra', async () => {
  const doCanal = opcoesDaDirecao(await ler('runeterra'), 'horizontal')
  assert.match(pedir(await ler('runeterra'), { opcoes: doCanal }), /"buscaVideo":"english keywords"/)
  const opcoes = { ...doCanal, videos: [] }
  const modelos = await modelosDaDirecao('runeterra', opcoes)
  const texto = pedir({ nome: 'Guia de Runeterra', roteiro: { assunto: 'o universo de League of Legends' } }, { opcoes, modelos })
  assert.equal(createHash('sha1').update(texto).digest('hex'), PROMPT_DE_ANTES)
})

test('prompt: o F1 horizontal só aceita meme na piada do roteiro e oferece 3D e busca de vídeo; o vertical não muda', async () => {
  const canal = await ler('f1')
  const opcoes = opcoesDaDirecao(canal, 'horizontal')
  const modelos = [{ nome: 'ferrari sf26', grupo: 'carros', arquivo: 'modelos3d/carros/ferrari_sf26.glb' }, { nome: 'monaco', grupo: 'pistas', arquivo: 'modelos3d/pistas/monaco.glb' }]
  const texto = pedir(canal, { opcoes, modelos })
  assert.match(texto, /Memes: não são linguagem deste canal/)
  assert.doesNotMatch(texto, /peça um meme em vez de uma imagem séria/)
  assert.match(texto, /"imagem", "video", "modelo3d" ou "qualquer"/)
  assert.match(texto, /carros: ferrari sf26\n {2}pistas: monaco/)
  assert.match(texto, /"modelo":"nome da lista ou null","buscaVideo"/)
  assert.deepEqual(opcoesDaDirecao(canal, 'vertical').memes, undefined)
  assert.doesNotMatch(pedir(canal, { opcoes: { videos: [] }, modelos: [] }), /modelo3d|buscaVideo/)
})

// ---------------------------------------------------------------- vídeo de teste
const pasta = mkdtempSync(join(tmpdir(), 'oficina-direcao-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }))
const canal = join(pasta, 'x')
const acervo = join(canal, 'acervo')
mkdirSync(join(acervo, 'modelos3d', 'carros'), { recursive: true })
mkdirSync(join(acervo, 'modelos3d', '.fontes'), { recursive: true })
writeFileSync(join(acervo, 'modelos3d', 'carros', 'carro_azul.glb'), 'x')
writeFileSync(join(acervo, 'modelos3d', '.fontes', 'cru.glb'), 'x')
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal","vertical"]\nfps=60\n[direcao.vertical]\nvideos=[]\n[direcao.horizontal]\nmemes="piada"\nmodelos3d="modelos3d"\nvideos=["commons"]\n')
const ffmpeg = (...args) => assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true }).status, 0)
mkdirSync(join(acervo, 'enviados'), { recursive: true })
ffmpeg('-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=1', '-frames:v', '1', join(acervo, 'enviados', 'foto da largada.png'))
const clipe = join(pasta, 'clipe.webm')
ffmpeg('-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=10:duration=2', '-c:v', 'libvpx', clipe)

async function fotoDoAcervo() {
  for (let i = 0; i < 120; i++) {
    const { itens } = await listarAcervo('x', { limite: 10 }, pasta)
    if (itens.length) return itens[0].id
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('o acervo não leu a foto')
}
const alvo = (id) => ['x', 'horizontal', id]
function criarVideo(id, takes) {
  const dir = join(canal, 'dados', 'videos', id)
  for (const d of ['roteiro', 'direcao']) mkdirSync(join(dir, d), { recursive: true })
  writeFileSync(join(dir, 'video.json'), JSON.stringify({ titulo: id, formato: 'horizontal', criado: '2026-01-01', atual: 2, alcancado: 2 }))
  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'A largada foi boa.\n')
  writeFileSync(join(dir, 'direcao/direcao.json'), JSON.stringify({ capitulos: [{ n: 0, titulo: 'Roteiro', hash: 'h', takes }] }))
  return dir
}
const take = (o) => ({ id: 't1', a: 0, b: 3, inicio: 0, fim: 3, texto: 'A largada foi boa.', personagem: null, busca: 'largada', tipo: 'video', intencao: 'a largada', situacao: 'nao_encontrado', item: null, nota: 0, alternativas: [], motivo: '', manual: false, ...o })
const trechoDe = async (id) => (await verDirecao(...alvo(id), pasta)).capitulos[0].takes[0]

// ---------------------------------------------------------------- 3D
test('modelo 3D: guarda nome e caminho, não procura imagem, e nome fora da lista vira busca comum', async () => {
  const modelos = await modelosDaDirecao('x', opcoesDaDirecao(await ler('x', pasta), 'horizontal'), pasta)
  assert.deepEqual(modelos, [{ nome: 'carro azul', grupo: 'carros', arquivo: 'modelos3d/carros/carro_azul.glb' }]) // .fontes fica de fora
  const palavras = [{ p: 'Um', i: 0, f: 2 }, { p: 'dois.', i: 3, f: 5 }]
  const frases = [{ a: 0, b: 0, inicio: 0, fim: 2, texto: 'Um' }, { a: 1, b: 1, inicio: 3, fim: 5, texto: 'dois.' }]
  const [tem, naoTem] = montarTrechos([{ de: 0, ate: 0, tipo: 'modelo3d', modelo: 'Carro_Azul', busca: 'carro' }, { de: 1, ate: 1, tipo: 'modelo3d', modelo: 'carro verde', busca: 'carro' }], frases, palavras, modelos)
  assert.deepEqual([tem.tipo, tem.modelo], ['modelo3d', { nome: 'carro azul', arquivo: 'modelos3d/carros/carro_azul.glb' }])
  assert.deepEqual([naoTem.tipo, naoTem.modelo], ['qualquer', undefined])

  criarVideo('tresd', [take(tem)])
  const d = await procurarDeNovo(...alvo('tresd'), pasta)
  assert.deepEqual([d.capitulos[0].takes[0].situacao, d.capitulos[0].takes[0].item], ['modelo3d', null])
  assert.deepEqual([d.resumo.modelos3d, d.resumo.semImagem], [1, 0])

  // Trocar por uma foto vale; tirar a foto devolve o modelo.
  await trocarImagem(...alvo('tresd'), 0, 't1', await fotoDoAcervo(), pasta)
  assert.equal((await trechoDe('tresd')).situacao, 'validado')
  await trocarImagem(...alvo('tresd'), 0, 't1', null, pasta)
  assert.equal((await trechoDe('tresd')).situacao, 'modelo3d')
})

// ---------------------------------------------------------------- vídeo
const pagina = (o = {}, meta = {}) => ({ index: 1, title: 'File:Race start.ogv', videoinfo: [{ size: 9e6, width: 1920, height: 1080, duration: 20, mime: 'application/ogg', url: 'https://upload.wikimedia.org/a.ogv', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Race_start.ogv',
  extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: '<a href="#">Fulano</a>' }, ...meta },
  derivatives: [480, 720, 1080].map((h) => ({ src: `https://upload.wikimedia.org/a.${h}p.vp9.webm?utm=1`, type: 'video/webm; codecs="vp9"', transcodekey: `${h}p.vp9.webm`, width: (h * 16) / 9, height: h, bandwidth: 2e6 })), ...o }] })

test('commons: só licença livre e qualidade de vídeo; pega a melhor versão e o crédito', () => {
  const c = lerDoCommons(pagina())
  assert.deepEqual([c.video, c.altura, c.credito.autor, c.credito.licenca], ['https://upload.wikimedia.org/a.1080p.vp9.webm', 1080, 'Fulano', 'CC BY 4.0'])
  const com = (l) => lerDoCommons(pagina({}, { LicenseShortName: { value: l } }))
  for (const l of ['CC0', 'Public domain', 'CC BY-SA 3.0 nl']) assert.ok(com(l), l)
  for (const l of ['CC BY-NC 4.0', 'CC BY-ND 2.0', 'CC BY-NC-SA 3.0', 'GFDL', '']) assert.equal(com(l), null, l)
  assert.equal(lerDoCommons(pagina({ derivatives: [] })), null) // só o original em .ogv
})

test('commons: busca ocupada é erro, não "não achei"', async () => {
  const ocupado = async () => new Response(JSON.stringify({ error: { code: 'cirrussearch-too-busy-error' } }))
  await assert.rejects(procurarNoCommons('x', { buscar: ocupado, pausa: 1 }), /ocupada/)
  const cheio = async () => new Response(JSON.stringify({ query: { pages: [pagina()] } }))
  assert.equal((await procurarNoCommons('x', { buscar: cheio })).length, 1)
})

const todos = async (gerador) => { const lista = []; for await (const v of gerador) lista.push(v); return lista }
test('escolha: descartado não volta, e o Sonnet pode recusar todos', async () => {
  const consultar = async () => [lerDoCommons(pagina())]
  const base = { trecho: take({ buscaVideo: 'race start' }), fontes: ['commons'], consultar }
  assert.equal((await todos(acharVideos({ ...base, perguntar: async () => '[0]' }))).length, 1)
  assert.equal((await todos(acharVideos({ ...base, perguntar: async () => '[]' }))).length, 0)
  assert.equal((await todos(acharVideos({ ...base, recusados: ['https://commons.wikimedia.org/wiki/File:Race_start.ogv'], perguntar: async () => assert.fail('nada a escolher') }))).length, 0)
})

test('fontes: todo canal procura no YouTube, o oficial vem primeiro, e a seguinte só é consultada se precisar', async () => {
  assert.deepEqual(fontesDeVideo({}), ['youtube'])
  assert.deepEqual(fontesDeVideo({ videos: [] }), [])
  assert.deepEqual(fontesDeVideo({ canais_oficiais: ['https://www.youtube.com/@Formula1/'], videos: ['youtube', 'commons'] }), ['oficial', 'youtube', 'commons'])
  assert.deepEqual(fontesDeVideo({ canais_oficiais: ['https://outro.com/@x'] }), ['youtube'])
  assert.deepEqual(fontesDeVideo(opcoesDaDirecao(await ler('f1'), 'vertical')), ['oficial', 'youtube'])

  const alvos = []
  const e = (id, o = {}) => ({ id, title: id, duration: 60, ...o })
  const lista = { channel: 'Oficial', entries: [e('aaaaaaaaaaa'), e('bbbbbbbbbbb', { live_status: 'is_live' }), e('ccccccccccc', { duration: 9000 }), e('ddddddddddd', { duration: null })] }
  const [v, ...resto] = await procurarNosOficiais('race start', { canais: ['https://www.youtube.com/@Formula1'], consultar: async (alvo) => (alvos.push(alvo), lista) })
  assert.deepEqual([alvos, v.pagina, v.canal, resto.length], [['https://www.youtube.com/@Formula1/search?query=race%20start'], 'https://www.youtube.com/watch?v=aaaaaaaaaaa', 'Oficial', 0])

  const consultadas = []
  const consultar = async (fonte) => { consultadas.push(fonte); if (fonte === 'oficial') throw new Error('fora do ar'); return lerDoYoutube(lista) }
  const gerador = acharVideos({ trecho: take({ buscaVideo: 'x' }), fontes: ['oficial', 'youtube', 'commons'], consultar, perguntar: async () => '[0]' })
  assert.equal((await gerador.next()).value.pagina, v.pagina) // o oficial falhou e a busca seguiu
  assert.deepEqual(consultadas, ['oficial', 'youtube'])
  await assert.rejects(todos(gerador), /fora do ar/) // nada mais serviu: a falha aparece
})

test('conferência: recusa o que não serve, o curto e a área impossível; devolve segundos e área', async () => {
  const o = { quantos: 20, passo: 0.5, precisa: 3 }
  const com = (r) => lerConferencia(JSON.stringify(r), o)
  assert.deepEqual(com({ serve: true, de: 3, ate: 10, area: [0.2, 0, 1, 0.9] }), { de: 1, ate: 5, area: { x: 0.2, y: 0, l: 0.8, a: 0.9 } })
  assert.equal(com({ serve: true, de: 1, ate: 6, area: null }).area, null)
  for (const ruim of [{ serve: false }, { serve: 'true', de: 1, ate: 9 }, { serve: true, de: 1, ate: 5 }, { serve: true, de: 1, ate: 21 }, { serve: true, de: 1, ate: 9, area: [0.5, 0, 1, 1] }, { serve: true, de: 1, ate: 9, area: 'x' }]) assert.equal(com(ruim), null, JSON.stringify(ruim))
  assert.equal(await conferirPelosQuadros({ arquivo: clipe, duracao: 2, trecho: take(), titulo: 'x', olhar: async () => assert.fail('curto demais para conferir') }), null)
})

const semVideo = { buscarVideos: async () => [] }
test('largada: sem vídeo livre, fica a foto com o aviso; confirmar a foto tira o aviso', async () => {
  const foto = await fotoDoAcervo()
  const dir = criarVideo('foto', [take({ item: foto, situacao: 'nao_validado' })])
  await completarComVideos(...alvo('foto'), pasta, () => {}, semVideo)
  let t = await trechoDe('foto')
  assert.deepEqual([t.item, t.recebeuFoto, t.buscouVideo], [foto, true, true])
  assert.equal((await verDirecao(...alvo('foto'), pasta)).resumo.semVideo, 1)
  await completarComVideos(...alvo('foto'), pasta, () => {}, { buscarVideos: async () => assert.fail('uma vez por trecho') })
  await confirmarTrechos(...alvo('foto'), {}, pasta)
  t = await trechoDe('foto')
  assert.equal(t.recebeuFoto, undefined)
  assert.equal(JSON.parse(readFileSync(join(dir, 'direcao/direcao.json'), 'utf8')).capitulos[0].takes[0].recebeuFoto, undefined) // o aviso é calculado, não gravado
})

test('largada: fonte fora do ar não conta como procurado e o aviso continua', async () => {
  criarVideo('fora', [take({ item: await fotoDoAcervo(), situacao: 'nao_validado' })])
  await completarComVideos(...alvo('fora'), pasta, () => {}, { buscarVideos: async () => { throw new Error('a busca está ocupada') } })
  const t = await trechoDe('fora')
  assert.deepEqual([t.recebeuFoto, t.buscouVideo], [true, undefined])
})

test('largada: vídeo livre conferido entra escondido, com crédito, e recusado é apagado', async () => {
  const foto = await fotoDoAcervo()
  criarVideo('video', [take({ item: foto, situacao: 'nao_validado', fim: 1 })])
  const deVerdade = globalThis.fetch
  globalThis.fetch = async (url) => (String(url) === 'https://upload.wikimedia.org/largada.webm' ? new Response(readFileSync(clipe), { headers: { 'content-type': 'video/webm' } }) : assert.fail(`rede no teste: ${url}`))
  try {
    const achado = { video: 'https://upload.wikimedia.org/largada.webm', pagina: 'https://commons.wikimedia.org/wiki/File:L.webm', credito: { fonte: 'Wikimedia Commons', autor: 'Fulano', licenca: 'CC BY 4.0' } }
    const arquivos = () => readdirSync(join(acervo, 'baixados')).filter((n) => n.startsWith('largada'))
    await completarComVideos(...alvo('video'), pasta, () => {}, { buscarVideos: async () => [achado], olhar: async () => '{"serve":false}' })
    assert.deepEqual([(await trechoDe('video')).item, arquivos()], [foto, []]) // os quadros não mostram: nada entra no lugar
    await buscarNaInternet(...alvo('video'), 0, 't1', pasta, { so: 'video', buscarVideos: async () => [achado], olhar: async () => '{"serve":true,"de":1,"ate":4}' })
  } finally {
    globalThis.fetch = deVerdade
  }
  const t = await trechoDe('video')
  assert.deepEqual([t.situacao, t.recebeuFoto, t.fonte, t.credito.autor], ['nao_validado', undefined, 'https://commons.wikimedia.org/wiki/File:L.webm', 'Fulano'])
  assert.match(t.motivo, /CC BY 4\.0, de Fulano\): confirme/)
  assert.deepEqual((await listarAcervo('x', { limite: 10 }, pasta)).itens.map((i) => i.id), [foto]) // escondido até confirmar
  const arquivo = join(acervo, 'baixados', 'largada.webm')
  assert.ok(existsSync(arquivo))
  await descartarImagem(...alvo('video'), 0, 't1', pasta)
  assert.ok(!existsSync(arquivo))
})

test('youtube: acha o momento na prévia, baixa só o trecho, tenta de novo, tira HUD e som, e guarda origem e tempos', async () => {
  const dir = join(pasta, 'yt')
  mkdirSync(dir)
  const origem = join(dir, 'origem.mp4')
  const folha = join(dir, 'folha.jpg')
  ffmpeg('-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=10:duration=17', '-f', 'lavfi', '-i', 'sine=duration=17', '-c:v', 'libx264', '-preset', 'ultrafast', '-shortest', origem)
  ffmpeg('-f', 'lavfi', '-i', 'testsrc2=size=480x270:rate=1', '-frames:v', '1', folha)
  const info = { extractor_key: 'Youtube', title: 'Race Start: Singapore', channel: 'FORMULA 1', duration: 90, formats: [
    { width: 1920, height: 1080, vcodec: 'avc1' }, { ext: 'mhtml', width: 160, height: 90, rows: 3, columns: 3, fps: 0.1, vcodec: 'none', fragments: [{ url: 'https://i.ytimg.com/sb/M0.jpg' }] }] }
  // yt-dlp falso: responde a consulta e, no download, falha como o ffmpeg na primeira vez.
  writeFileSync(join(dir, 'info.json'), JSON.stringify(info))
  writeFileSync(join(dir, 'falso.cjs'), `const fs=require('fs'),p=require('path'),a=process.argv.slice(2),d=${JSON.stringify(dir)};
fs.appendFileSync(p.join(d,'chamadas.txt'),JSON.stringify(a)+'\\n');
if(a.includes('-J')){process.stdout.write(fs.readFileSync(p.join(d,'info.json')));process.exit(0)}
if(!fs.existsSync(p.join(d,'ja'))){fs.writeFileSync(p.join(d,'ja'),'');console.error('ERROR: ffmpeg exited with code 3199971767');process.exit(1)}
console.error('frame=1 time=00:00:08.50 bitrate=1');fs.copyFileSync(p.join(d,'origem.mp4'),a[a.indexOf('-o')+1].replace('%(ext)s','mp4'))`)
  const antes = { ...programa }
  const deVerdade = globalThis.fetch
  Object.assign(programa, { comando: process.execPath, args: [join(dir, 'falso.cjs')], pausa: 1 })
  globalThis.fetch = async (url) => (String(url) === 'https://i.ytimg.com/sb/M0.jpg' ? new Response(readFileSync(folha)) : assert.fail(`rede no teste: ${url}`))
  const link = 'https://www.youtube.com/watch?v=aaaaaaaaaaa'
  const perguntas = []
  try {
    criarVideo('yt', [take()])
    const achado = { recortar: true, video: link, pagina: link, titulo: 'Race Start', canal: 'FORMULA 1' }
    await completarComVideos(...alvo('yt'), pasta, () => {}, { buscarVideos: async () => [achado],
      olhar: async (p) => (perguntas.push(p), p.includes('prévia') ? '{"segundos":[40]}' : '{"serve":true,"de":5,"ate":12,"area":[0.2,0,1,0.9]}') })
  } finally {
    Object.assign(programa, antes)
    globalThis.fetch = deVerdade
  }
  const t = await trechoDe('yt')
  assert.equal(perguntas.length, 2)
  assert.deepEqual([t.situacao, t.fonte, t.credito.fonte, t.credito.autor, t.credito.de, t.credito.ate, t.credito.area], ['nao_validado', `${link}&t=38s`, 'Youtube', 'FORMULA 1', 38, 42, { x: 0.2, y: 0, l: 0.8, a: 0.9 }])
  const [nome] = readdirSync(join(acervo, 'baixados')).filter((n) => n.startsWith('Race Start'))
  const arquivo = join(acervo, 'baixados', nome)
  const { largura, altura, duracao } = await medir(arquivo)
  assert.deepEqual([largura, altura, Math.round(duracao)], [1024, 648, 4])
  assert.equal(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', arquivo], { windowsHide: true }).stdout.toString().trim(), '') // sem áudio
  assert.ok(!(await listarAcervo('x', { limite: 50 }, pasta)).itens.some((i) => i.nome.startsWith('Race Start'))) // escondido até confirmar
  const chamadas = readFileSync(join(dir, 'chamadas.txt'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const downloads = chamadas.filter((a) => !a.includes('-J'))
  assert.equal(downloads.length, 2) // a falha do ffmpeg tentou de novo
  assert.ok(downloads[0].includes('*36-53') && downloads[0].includes('bv/b'))
  for (const a of chamadas) assert.ok(a.includes('--no-cookies') && a.includes('--ignore-config') && !a.some((x) => /^--(proxy|user-agent|cookies)/.test(x)))
  assert.deepEqual(readdirSync(join(import.meta.dirname, '..', 'dados', 'recortes')).filter((n) => n.startsWith(`${process.pid}-`)), []) // sem sobras
  await descartarImagem(...alvo('yt'), 0, 't1', pasta)
  assert.ok(!existsSync(arquivo))
})

test('download: um por vez, e a recusa do site não é insistida', async () => {
  const antes = { ...programa }
  const registro = join(pasta, 'registro.txt')
  const script = join(pasta, 'lento.cjs')
  writeFileSync(script, `const fs=require('fs'),r=${JSON.stringify(registro)},a=process.argv.slice(2);
if(a.at(-1)==='recusa'){fs.appendFileSync(r,'r');console.error("ERROR: [youtube] x: Sign in to confirm you're not a bot");process.exit(1)}
fs.appendFileSync(r,'(');setTimeout(()=>{fs.writeFileSync(a[a.indexOf('-o')+1].replace('%(ext)s','mp4'),'x');fs.appendFileSync(r,')')},150)`)
  Object.assign(programa, { comando: process.execPath, args: [script], pausa: 1 })
  try {
    const dir = (n) => (mkdirSync(join(pasta, n)), join(pasta, n))
    await Promise.all(['d1', 'd2', 'd3'].map((n) => baixarTrecho({ link: 'x', de: 0, ate: 5, dir: dir(n) })))
    await assert.rejects(baixarTrecho({ link: 'recusa', de: 0, ate: 5, dir: dir('d4') }), /Sign in/)
  } finally {
    Object.assign(programa, antes)
  }
  assert.equal(readFileSync(registro, 'utf8'), '()()()r')
})

test('vídeo: o canal ou o formato pode desligar a busca', async () => {
  criarVideo('vert', [take()])
  await assert.rejects(buscarNaInternet('x', 'vertical', 'vert', 0, 't1', pasta, { so: 'video' }), /desligada neste canal/)
})

test('cartão: alterar não muda a cor; só o Confirmar muda', async () => {
  const foto = await fotoDoAcervo()
  criarVideo('cor', [take({ item: foto, situacao: 'nao_validado' })])
  await segurarCor(...alvo('cor'), 0, 't1', 'nao_validado', pasta)
  await trocarImagem(...alvo('cor'), 0, 't1', foto, pasta)
  await segurarCor(...alvo('cor'), 0, 't1', 'validado', pasta) // a primeira cor guardada vale
  let t = await trechoDe('cor')
  assert.deepEqual([t.situacao, t.cor], ['validado', 'nao_validado'])
  await confirmarTrechos(...alvo('cor'), { trecho: 't1' }, pasta)
  t = await trechoDe('cor')
  assert.deepEqual([t.situacao, t.cor], ['validado', undefined])
})

test('cartão sem imagem: confirmar assim deixa verde; confirmar o capítulo não mexe nele', async () => {
  criarVideo('vazio', [take({ item: null, situacao: 'nao_encontrado' })])
  await assert.rejects(confirmarTrechos(...alvo('vazio'), { capitulo: 0 }, pasta), /Não há trecho/)
  await confirmarTrechos(...alvo('vazio'), { trecho: 't1' }, pasta)
  const t = await trechoDe('vazio')
  assert.deepEqual([t.situacao, t.cor], ['nao_encontrado', 'validado'])
})
