// Voz refeita com o vídeo já montado avisa a edição. Pasta temporária, Fish Audio falso.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { aoRefazerVoz, gerarVoz } from '@studio/voz'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-voz-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }
grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
const video = join(pasta, 'x', 'dados', 'videos', 'v')
grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
grava(join(video, 'roteiro', 'roteiro.md'), 'Abertura\n\nEsta é a fala do capítulo, com frases o bastante para virar áudio.\n')

test('refazer a voz de um capítulo chama quem cuida da montagem', async (t) => {
  const wav = join(pasta, 'fala.wav')
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=duration=1', wav]).status, 0)
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = async () => ({ ok: true, body: [readFileSync(wav)] })
  process.env.FISH_API_KEY ??= 'teste'
  const chamado = new Promise((ok) => aoRefazerVoz((...a) => ok(a)))
  await gerarVoz('x', 'horizontal', 'v', { refazer: 0 }, pasta)
  const [canal, formato, v] = await chamado
  assert.deepEqual([canal, formato, v], ['x', 'horizontal', 'v'])
})

test('a voz refeita com o mesmo texto tem identidade nova', async () => {
  const { vozesDoVideo } = await import('@studio/voz')
  const antes = (await vozesDoVideo('x', 'v', pasta)).get(0).hash
  const { readFileSync: ler } = await import('node:fs')
  const real = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, body: [ler(join(pasta, 'fala.wav'))] })
  try {
    const chamado = new Promise((ok) => aoRefazerVoz(() => ok()))
    await gerarVoz('x', 'horizontal', 'v', { refazer: 0 }, pasta)
    await chamado
  } finally {
    globalThis.fetch = real
  }
  assert.notEqual((await vozesDoVideo('x', 'v', pasta)).get(0).hash, antes)
})
