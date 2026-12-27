// Voz guia e tempo de cada palavra de um vídeo vertical.
//   node canais/f1/vertical/ferramentas/voz.mjs <video>              gera a voz (narracao.txt) e os tempos
//   node canais/f1/vertical/ferramentas/voz.mjs <video> --so-tempos  só realinha o voz.wav que já existe (ex.: a voz gravada)
// Grava dados/videos/<video>/public/voz.wav e src/videos/<video>/tempos_voz.json. A voz é a de ../voz.json (só motor gratuito).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { alinhar } from '../../../../nucleo/direcao/alinhar.mjs'

const V = join(dirname(fileURLToPath(import.meta.url)), '..')
const RAIZ = join(V, '../../..')
const [video, modo] = process.argv.slice(2)
if (!video) { console.error('uso: node voz.mjs <video> [--so-tempos]'); process.exit(1) }
// A Oficina guarda o vídeo na pasta do card e diz onde por estas variáveis.
const src = process.env.OFICINA_CODIGO || join(V, 'src/videos', video)
const dados = process.env.OFICINA_DADOS || join(V, 'dados/videos', video)
const wav = join(dados, 'public/voz.wav')
const paragrafos = readFileSync(join(src, 'narracao.txt'), 'utf8').split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean)
mkdirSync(join(dados, 'public'), { recursive: true })
const ffmpeg = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true })

if (modo !== '--so-tempos') {
  if (existsSync(join(RAIZ, '.env'))) process.loadEnvFile(join(RAIZ, '.env'))
  const config = JSON.parse(readFileSync(join(V, 'voz.json'), 'utf8'))
  const motor = await import(`../../../../nucleo/voz/motores/${config.motor}.mjs`)
  const chave = process.env[motor.precisaDeChave]
  if (motor.precisaDeChave && !chave) { console.error(`falta ${motor.precisaDeChave} no .env`); process.exit(1) }
  const partes = []
  for (const [n, texto] of paragrafos.entries()) {
    const parte = join(dados, `public/.parte${n}.wav`)
    writeFileSync(parte, await motor.sintetizar({ texto, config, chave }))
    partes.push(parte)
    console.log(`voz ${n + 1}/${paragrafos.length}`)
  }
  const filtro = partes.map((_, i) => `[${i}:a]${i < partes.length - 1 ? 'apad=pad_dur=0.45' : 'anull'}[a${i}]`).join(';') + `;${partes.map((_, i) => `[a${i}]`).join('')}concat=n=${partes.length}:v=0:a=1[fim]`
  ffmpeg([...partes.flatMap((p) => ['-i', p]), '-filter_complex', filtro, '-map', '[fim]', wav])
  for (const p of partes) rmSync(p, { force: true })
}

const lista = join(dados, '.transcrever.json')
const ouvido = join(dados, '.ouvido.json')
writeFileSync(lista, JSON.stringify([{ audio: wav, saida: ouvido }]))
execFileSync(join(RAIZ, '.venv/Scripts/python.exe'), [join(RAIZ, 'nucleo/direcao/transcrever.py'), lista], { stdio: 'inherit', windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
const { duracao, palavras } = JSON.parse(readFileSync(ouvido, 'utf8'))
const tempos = alinhar(paragrafos.join(' ').split(/\s+/), palavras, duracao).map((w) => ({ t: w.p, i: w.i, f: w.f }))
writeFileSync(join(src, 'tempos_voz.json'), JSON.stringify(tempos, null, 1) + '\n')
rmSync(lista, { force: true })
rmSync(ouvido, { force: true })
console.log(`${tempos.length} palavras, voz com ${duracao.toFixed(1)} s. Ajuste "duracao" em src/videos/${video}/video.json.`)
