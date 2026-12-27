// Prévia do som do horizontal: junta a voz guia, os efeitos e a música de um vídeo a partir de cap-NN/som.json.
// Provisório: serve para ouvir enquanto o mixador do núcleo não existe; quando ele existir, este arquivo sai e o som.json fica.
// Uso: node canais/f1/horizontal/som/mixar.mjs <video>   -> edicao/previa-som.m4a e, se houver rascunho, edicao/previa-som.mp4
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const CANAL = join(AQUI, '..', '..')
const FORMATO = join(AQUI, '..')
const video = process.argv[2]
if (!/^[a-z0-9-]+$/.test(video ?? '')) throw new Error('Diga o vídeo: node mixar.mjs <video>')
const PASTA = join(FORMATO, 'dados', 'videos', video)
const EDICAO = join(PASTA, 'edicao')
const ler = (p) => JSON.parse(readFileSync(p, 'utf8'))
const ff = (args) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 28 })
  if (r.status !== 0) throw new Error(r.stderr.trim().split('\n').slice(-3).join('\n'))
  return r.stderr
}
// Nível forte de um áudio (dB): o que 5% das janelas de 50 ms passam. É a mesma régua para a voz, os efeitos e a música.
const nivelForte = (arquivo, de = 0, dur = 0, filtro = 'anull') => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(de), ...(dur ? ['-t', String(dur)] : []), '-i', arquivo, '-af', filtro, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { windowsHide: true, maxBuffer: 1 << 28 })
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2)
  const db = []
  for (let i = 0; i + 800 <= x.length; i += 800) { let s = 0; for (let j = i; j < i + 800; j++) s += x[j] * x[j]; db.push(10 * Math.log10(s / 800 + 1e-12)) }
  db.sort((a, b) => b - a)
  return db[Math.floor(db.length * 0.05)] ?? -60
}

const catalogo = new Map(ler(join(AQUI, 'catalogo.json')).map((s) => [s.id, s]))
const linha = ler(join(EDICAO, 'cap-01', 'linha.json'))
const som = ler(join(EDICAO, 'cap-01', 'som.json'))
const vozes = readdirSync(join(PASTA, 'voz')).filter((n) => n.endsWith('.flac'))
if (vozes.length !== 1) throw new Error(`Esperava uma voz só na pasta voz/, achei ${vozes.length}`)
const voz = join(PASTA, 'voz', vozes[0])
const nivelDaVoz = nivelForte(voz)
const CORTE = 'highpass=f=35'

const cenas = new Map(linha.cenas.map((c) => [c.id, c]))
// Instante no capítulo: a cena, um campo de tempo dela (ou "inicio"/"fim") e um desvio. Mudou a cena ou a voz, o som vai junto.
const instante = ({ cena, em = 'inicio', desvio = 0 }) => {
  const c = cenas.get(cena)
  if (!c) throw new Error(`Cena ${cena} não existe`)
  const base = em === 'inicio' ? c.inicio : em === 'fim' ? c.fim : typeof c.props[em] === 'number' ? c.inicio + c.props[em] : NaN
  if (!Number.isFinite(base)) throw new Error(`A cena ${cena} não tem o tempo ${em}`)
  return base + desvio
}

const entradas = ['-i', voz]
const filtros = ['[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[voz][chave]']
const efeitos = []
const musicas = []
const por = (s, quando, de, dur, entra, sai, nivel, lista) => {
  const arq = join(CANAL, 'acervo', s.arquivo)
  if (!existsSync(arq)) throw new Error(`Falta no acervo: ${s.arquivo}`)
  const ganho = nivelDaVoz + nivel - nivelForte(arq, de, dur, CORTE)
  const n = entradas.length / 2
  entradas.push('-i', arq)
  filtros.push(`[${n}:a]atrim=${de.toFixed(3)}:${(de + dur).toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,${CORTE},afade=t=in:d=${entra},afade=t=out:st=${Math.max(0, dur - sai).toFixed(3)}:d=${sai},volume=${ganho.toFixed(2)}dB,adelay=${Math.round(quando * 1000)}:all=1[s${n}]`)
  lista.push(`[s${n}]`)
}
for (const e of som.efeitos) {
  const s = catalogo.get(e.som)
  if (!s) throw new Error(`Som ${e.som} não está no catálogo`)
  // O ponto forte do som (ataque) cai no instante pedido; `de` e `dura` recortam um pedaço de gravação longa.
  let de = e.de ?? 0
  let quando = instante(e) - ((e.ataque ?? s.ataque) - de)
  if (quando < 0) { de -= quando; quando = 0 }
  const dur = Math.min(e.dura ?? s.duracao, s.duracao - de, linha.duracao - quando)
  por(s, quando, de, dur, e.entra ?? 0.005, Math.min(e.sai ?? 0.08, dur / 2), e.nivel, efeitos)
}
for (const m of som.musica) {
  const s = catalogo.get(m.som)
  const [a, b] = [Math.max(0, instante(m.de)), Math.min(linha.duracao, instante(m.ate))]
  if (b - a > s.duracao - (m.pula ?? 0)) throw new Error(`A música ${m.som} é mais curta que o trecho`)
  por(s, a, m.pula ?? 0, b - a, m.entra ?? 1, m.sai ?? 1.5, m.nivel, musicas)
}
const mistura = (lista, nome) => filtros.push(`${lista.join('')}amix=inputs=${lista.length}:normalize=0:duration=longest[${nome}]`)
mistura(efeitos, 'efeitos')
if (musicas.length) {
  mistura(musicas, 'leito')
  // A música recua um pouco enquanto há fala.
  filtros.push('[leito][chave]sidechaincompress=threshold=0.03:ratio=2:attack=30:release=450[musica]')
} else filtros.push('[chave]anullsink')
filtros.push(`[voz][efeitos]${musicas.length ? '[musica]' : ''}amix=inputs=${musicas.length ? 3 : 2}:normalize=0:duration=first,alimiter=limit=0.89:level=false[fim]`)
const saida = join(EDICAO, 'previa-som.m4a')
ff([...entradas, '-filter_complex', filtros.join(';'), '-map', '[fim]', '-t', String(linha.duracao), '-c:a', 'aac', '-b:a', '320k', saida])
console.log(`${efeitos.length} efeitos (${(efeitos.length / (linha.duracao / 60)).toFixed(1)} por minuto), ${musicas.length} trechos de música: ${saida}`)
const rascunho = join(EDICAO, 'rascunho.mp4')
if (existsSync(rascunho) && process.argv.includes('--video')) {
  ff(['-i', rascunho, '-i', saida, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', join(EDICAO, 'previa-som.mp4')])
  console.log(join(EDICAO, 'previa-som.mp4'))
}
