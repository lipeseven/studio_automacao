// Volume final do vídeo: todo vídeo da Oficina sai em -14 LUFS (o padrão do YouTube), com pico real de até -1 dBTP, em 48 kHz.
// Mede e aplica sobre o áudio do vídeo inteiro, já mixado, com o loudnorm em duas passagens no modo linear: um ganho só do começo ao fim, sem
// mexer na dinâmica. A imagem é copiada. Gravação com picos muito acima da fala não caberia no teto só com ganho: aí os picos são limitados
// antes, senão o loudnorm largaria o modo linear sem avisar e o volume passaria a oscilar.
import { execFile, spawn } from 'node:child_process'
import { copyFile, mkdtemp, rm, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { gravarJson, lerJson, trocar } from '@studio/base'

export const ALVO = -14
export const PICO = -1
const TOLERANCIA = 0.1
const TETOS = [-1.5, -2.5, -4] // o AAC passa um pouco do pico do original: se passar de PICO, a próxima volta deixa mais folga
const SILENCIO = -60

const ffmpeg = (args) =>
  new Promise((ok, falha) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-nostats', '-nostdin', '-y', ...args], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
    let texto = ''
    p.stderr.on('data', (d) => (texto = (texto + d).slice(-20_000)))
    p.on('close', (cod) => (cod === 0 ? ok(texto) : falha(new Error(texto.trim().split('\n').pop() || 'o ffmpeg falhou no áudio'))))
    p.on('error', falha)
  })
const doLoudnorm = (texto) => {
  const j = JSON.parse(texto.slice(texto.lastIndexOf('{'), texto.lastIndexOf('}') + 1))
  return { lufs: Number(j.input_i), pico: Number(j.input_tp), lra: Number(j.input_lra), limiar: Number(j.input_thresh), desvio: Number(j.target_offset), tipo: j.normalization_type }
}

// Primeira passagem: { lufs, pico, lra, limiar, desvio }.
export const medirVolume = async (arquivo) => doLoudnorm(await ffmpeg(['-i', arquivo, '-map', '0:a:0', '-af', `loudnorm=I=${ALVO}:TP=${PICO}:LRA=11:print_format=json`, '-f', 'null', '-']))

// Quanto dura a imagem: o áudio é completado ou cortado para terminar junto com ela, e nenhum quadro se perde.
export async function duracaoDaImagem(video) {
  const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=start_time,duration', '-of', 'json', video], { windowsHide: true })
  const s = JSON.parse(stdout).streams?.[0]
  if (!(Number(s?.duration) > 0)) throw new Error('Não consegui ler a duração do vídeo.')
  return (Number(s.start_time) || 0) + Number(s.duration)
}

const temAudio = (arquivo) => ffmpeg(['-i', arquivo, '-map', '0:a:0', '-t', '0.1', '-f', 'null', '-']).then(() => true, () => false)

// Põe o áudio de `audio` no volume final junto da imagem de `video` (copiada). Devolve { lufs, pico } medidos no arquivo pronto; null no silêncio.
export async function gravarNoVolume({ video, audio, saida, aoAndar = () => {} }) {
  const tmp = await mkdtemp(join(dirname(saida), '.volume-'))
  const pronto = join(tmp, 'final.m4a')
  try {
    aoAndar('Medindo o volume do vídeo inteiro')
    const duracao = (await duracaoDaImagem(video)).toFixed(6)
    const gravar = (fonte, filtro) => ffmpeg(['-i', fonte, '-map', '0:a:0', '-af', `${filtro ? `${filtro},` : ''}aresample=48000,apad,atrim=0:${duracao}`, '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', pronto])
    const juntar = () => ffmpeg(['-i', video, '-i', pronto, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', saida])
    const original = await medirVolume(audio)
    if (!(original.lufs > SILENCIO)) { await gravar(audio); await juntar(); return null }
    let final = null
    for (const teto of TETOS) {
      aoAndar(`Ajustando o volume para ${ALVO} LUFS`)
      let fonte = audio
      let m = original
      if (original.pico + ALVO - original.lufs > teto) {
        fonte = join(tmp, 'limitado.wav')
        // Limitar tira um pouco do volume: o ganho sobe até compensar.
        let ganho = ALVO - original.lufs
        for (let volta = 0; volta < 6; volta++) {
          await ffmpeg(['-i', audio, '-af', `volume=${ganho.toFixed(2)}dB,aresample=192000,alimiter=limit=${(10 ** (teto / 20)).toFixed(4)}:attack=5:release=60:level=false:latency=true,aresample=48000`, '-c:a', 'pcm_f32le', '-rf64', 'auto', fonte])
          m = await medirVolume(fonte)
          if (Math.abs(ALVO - m.lufs) <= TOLERANCIA) break
          ganho += ALVO - m.lufs
        }
      }
      // LRA medido em zero (fala muito uniforme) também tiraria o loudnorm do modo linear: por isso o mínimo de 0,1.
      const texto = await gravar(fonte, `loudnorm=I=${ALVO}:TP=${PICO}:LRA=${Math.min(50, Math.max(11, Math.ceil(m.lra) + 1))}:measured_I=${m.lufs}:measured_TP=${m.pico}:measured_LRA=${Math.max(0.1, m.lra)}:measured_thresh=${m.limiar}:offset=${m.desvio}:linear=true:print_format=json`)
      const tipo = doLoudnorm(texto).tipo
      final = await medirVolume(pronto)
      if (tipo === 'linear' && final.pico <= PICO && Math.abs(final.lufs - ALVO) <= 0.5) { await juntar(); return { lufs: final.lufs, pico: final.pico } }
    }
    throw new Error(`Não consegui deixar o áudio em ${ALVO} LUFS (ficou em ${final.lufs} LUFS, pico ${final.pico} dBTP).`)
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }
}

export const textoDoVolume = (v) => (v ? `, áudio em ${v.lufs.toFixed(1).replace('.', ',')} LUFS (pico ${v.pico.toFixed(1).replace('.', ',')} dBTP)` : '')

// ---------------------------------------------------------------- o que já está no vídeo: edicao/volume.json, preso ao arquivo exato
export async function anotarVolume(dir, medida) {
  await gravarJson(join(dir, 'volume.json'), { arquivo: (await stat(join(dir, 'rascunho.mp4'))).mtimeMs, ...medida })
}
export async function volumeCerto(dir) {
  const feito = await lerJson(join(dir, 'volume.json'), null)
  return !!feito && feito.arquivo === (await stat(join(dir, 'rascunho.mp4')).catch(() => null))?.mtimeMs
}

// Vídeo que já vem com o próprio áudio (montagem própria, ou feito antes desta regra): vai para edicao/rascunho.mp4 no volume final.
export async function normalizarVideo(origem, dir, aoAndar) {
  const novo = join(dir, '.rascunho-novo.mp4')
  const destino = join(dir, 'rascunho.mp4')
  let medida = null
  try {
    if (await temAudio(origem)) medida = await gravarNoVolume({ video: origem, audio: origem, saida: novo, aoAndar })
    else await copyFile(origem, novo)
    await trocar(novo, destino).catch(() => copyFile(novo, destino)) // o navegador pode estar tocando o vídeo antigo
  } finally {
    if (existsSync(novo)) await rm(novo, { force: true }).catch(() => {})
  }
  await anotarVolume(dir, medida)
  return medida
}
