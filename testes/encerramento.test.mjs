// Encerramento do canal: bloco no padrão dos capítulos, emendado no fim, com o áudio dele. Sem render do Remotion.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { porSoAVoz } from '@studio/edicao/som'
import { anotarEncerramento, faltaEncerramento, prepararEncerramento } from '../nucleo/edicao/encerramento.mjs'
import { duracaoDaImagem } from '../nucleo/edicao/volume.mjs'
import { juntar, normalizar } from '../motores/comum/video.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-encerramento-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const ff = (...args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { windowsHide: true, maxBuffer: 1 << 28 }); assert.equal(r.status, 0, String(r.stderr)); return r }
const canal = { id: 'canal', encerramento: { arquivo: 'encerramento/fim.mp4' } }

test('o encerramento entra no fim do vídeo, com o som dele, e só é pedido quando falta', async () => {
  mkdirSync(join(pasta, 'canal', 'encerramento'), { recursive: true })
  const origem = join(pasta, 'canal', 'encerramento', 'fim.mp4')
  ff('-f', 'lavfi', '-i', 'color=c=blue:s=320x180:r=60:d=3', '-f', 'lavfi', '-i', 'sine=f=500:d=3:r=44100', '-pix_fmt', 'yuv420p', '-shortest', origem)
  const dir = join(pasta, 'edicao')
  mkdirSync(dir, { recursive: true })
  assert.equal(await prepararEncerramento({ id: 'canal' }, 'horizontal', dir, pasta), null)
  assert.equal(await faltaEncerramento(canal, 'horizontal', dir, pasta), true)

  const fim = await prepararEncerramento(canal, 'horizontal', dir, pasta)
  const cru = join(pasta, 'cru.mp4')
  ff('-f', 'lavfi', '-i', 'color=c=red:s=320x180:r=60:d=4', '-pix_fmt', 'yuv420p', cru)
  const capitulo = join(pasta, 'cap.mp4')
  await normalizar(cru, capitulo)
  const bruto = join(pasta, 'bruto.mp4')
  await juntar([capitulo, fim.bloco], bruto)
  const voz = join(pasta, 'voz.flac')
  ff('-f', 'lavfi', '-i', 'sine=f=300:d=3.9:r=48000', voz)
  const saida = join(pasta, 'final.mp4')
  await porSoAVoz({ capitulos: [{ voz, linha: { duracao: 4 } }, { voz: fim.audio, linha: { duracao: await duracaoDaImagem(fim.bloco) }, fim: true }], video: bruto, saida })

  assert.ok(Math.abs((await duracaoDaImagem(saida)) - 7) < 0.05)
  const volume = String(ff('-ss', '5', '-t', '1', '-i', saida, '-map', '0:a', '-af', 'volumedetect', '-f', 'null', '-').stderr)
  assert.ok(Number(volume.match(/mean_volume:\s+(-?[\d.]+)/)[1]) > -40, 'o trecho do encerramento tem som')

  await anotarEncerramento(dir, fim)
  assert.equal(await faltaEncerramento(canal, 'horizontal', dir, pasta), false)
})
