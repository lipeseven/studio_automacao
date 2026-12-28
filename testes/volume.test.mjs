// Volume final: todo vídeo sai em -14 LUFS, pico real até -1 dBTP e 48 kHz, com a imagem copiada. Os sons daqui são tons de teste.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { porSoAVoz } from '@studio/edicao/som'
import { ALVO, gravarNoVolume, normalizarVideo, PICO, volumeCerto } from '../nucleo/edicao/volume.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-volume-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const ff = (...args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { windowsHide: true, maxBuffer: 1 << 28 }); assert.equal(r.status, 0, String(r.stderr)); return r }
const mudo = join(pasta, 'mudo.mp4')
ff('-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=60:d=12', '-pix_fmt', 'yuv420p', mudo)
const imagem = (arq) => String(ff('-v', 'error', '-i', arq, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-').stdout)
// Medida independente do loudnorm: o ebur128.
const ebur = (arq) => {
  const resumo = String(ff('-i', arq, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr).split('Summary:').pop()
  return { lufs: Number(resumo.match(/I:\s+(-?[\d.]+)/)[1]), pico: Number(resumo.match(/Peak:\s+(-?[\d.]+)/)[1]) }
}
const taxa = (arq) => String(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', arq]).stdout).trim()
const conferir = (arq) => {
  const m = ebur(arq)
  assert.ok(Math.abs(m.lufs - ALVO) <= 0.3 && m.pico <= PICO + 0.05, JSON.stringify(m))
  assert.equal(taxa(arq), '48000')
  assert.equal(imagem(arq), imagem(mudo))
}

test('voz baixa, voz alta e voz com picos muito acima da fala saem todas em -14 LUFS', async () => {
  const fala = "0.05*sin(2*PI*300*t)*(0.6+0.4*sin(2*PI*3*t))"
  for (const [nome, expr] of [['baixa', fala], ['alta', '0.9*sin(2*PI*300*t)'], ['picos', `${fala}+0.8*sin(2*PI*900*t)*lt(mod(t,1),0.004)`]]) {
    const audio = join(pasta, `${nome}.wav`)
    ff('-f', 'lavfi', '-i', `aevalsrc='${expr}':d=12:s=44100`, audio)
    const saida = join(pasta, `${nome}.mp4`)
    const m = await gravarNoVolume({ video: mudo, audio, saida })
    conferir(saida)
    assert.ok(Math.abs(m.lufs - ebur(saida).lufs) < 0.2)
  }
})

test('só a voz: os capítulos entram um depois do outro, no volume final', async () => {
  const voz = join(pasta, 'voz.flac')
  ff('-f', 'lavfi', '-i', 'sine=f=300:d=5.9:r=48000', voz)
  const saida = join(pasta, 'voz.mp4')
  await porSoAVoz({ capitulos: [{ voz, linha: { duracao: 6 } }, { voz, linha: { duracao: 6 } }], video: mudo, saida })
  conferir(saida)
})

test('vídeo que já vem com som (montagem própria) passa pelo volume; mudo passa direto; nada sobra na pasta', async () => {
  const dir = join(pasta, 'edicao')
  mkdirSync(dir)
  const pronto = join(pasta, 'proprio.mp4')
  ff('-i', mudo, '-f', 'lavfi', '-i', 'sine=f=300:d=12:r=48000', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', pronto)
  copyFileSync(pronto, join(dir, 'rascunho.mp4'))
  assert.equal(await volumeCerto(dir), false)
  await normalizarVideo(join(dir, 'rascunho.mp4'), dir) // no próprio lugar, como no Render
  conferir(join(dir, 'rascunho.mp4'))
  assert.equal(await volumeCerto(dir), true)
  assert.equal(await normalizarVideo(mudo, dir), null)
  assert.equal(imagem(join(dir, 'rascunho.mp4')), imagem(mudo))
  assert.deepEqual(readdirSync(dir).sort(), ['rascunho.mp4', 'volume.json'])
  const quieto = join(pasta, 'quieto.wav')
  ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '12', quieto)
  assert.equal(await gravarNoVolume({ video: mudo, audio: quieto, saida: join(pasta, 'q.mp4') }), null)
})
