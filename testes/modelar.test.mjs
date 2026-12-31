// Modelar um vídeo: o material do modelo é preparado uma vez por link. Sem internet, sem Whisper e sem Claude.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { conferirLink, prepararModelo } from '../nucleo/roteiro/modelar.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-modelar-'))
after(() => rmSync(pasta, { recursive: true, force: true }))

test('o material junta fala, picos e comentários, apaga o áudio e não é refeito para o mesmo link', async () => {
  let idas = 0
  const meios = {
    consultar: async () => { idas++; return { title: 'Original', channel: 'C', duration: 600, view_count: 10, heatmap: Array.from({ length: 20 }, (_, k) => ({ start_time: k * 30, end_time: (k + 1) * 30, value: k === 7 ? 1 : 0.2 })), comments: [{ text: 'faltou explicar o fim', like_count: 9 }] } },
    baixar: async (dir) => { const a = join(dir, 'audio.webm'); writeFileSync(a, 'x'); return a },
    ouvir: async ([t]) => { assert.equal(t.idioma, ''); writeFileSync(t.saida, JSON.stringify({ palavras: Array.from({ length: 40 }, (_, k) => ({ p: `p${k}.`, i: k * 15, f: k * 15 + 1 })) })) },
  }
  const link = conferirLink(' https://youtu.be/abcdefghijk ')
  await prepararModelo(pasta, link, { meios })
  await prepararModelo(pasta, link, { meios })
  assert.equal(idas, 1)
  const sinais = readFileSync(join(pasta, 'modelo', 'sinais.md'), 'utf8')
  assert.match(sinais, /3:30 \(100%\): p14\./)
  assert.match(sinais, /faltou explicar o fim/)
  assert.match(readFileSync(join(pasta, 'modelo', 'transcricao.txt'), 'utf8'), /^\[0:00\] p0\./)
  assert.equal(existsSync(join(pasta, 'modelo', 'audio.webm')), false)
  assert.throws(() => conferirLink('não é link'), /Cole o link/)
})
