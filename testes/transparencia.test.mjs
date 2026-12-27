// Fundo vazado chega ao vídeo em PNG; fundo cheio segue em JPG.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { trazerMidia } from '@studio/edicao'

test('imagem vazada continua vazada em public/', async (t) => {
  const pub = await mkdtemp(join(tmpdir(), 'oficina-png-'))
  t.after(() => rm(pub, { recursive: true, force: true }))
  await mkdir(join(pub, 'img'))
  const imagem = async (nome, alpha) => {
    const arquivo = join(pub, nome)
    await sharp({ create: { width: 40, height: 40, channels: 4, background: { r: 200, g: 0, b: 0, alpha } } }).png().toFile(arquivo)
    return arquivo
  }
  const vazada = await trazerMidia(pub, 'vazada', 'imagem', await imagem('a.png', 0))
  assert.equal(vazada, 'img/vazada.png')
  assert.equal((await sharp(join(pub, vazada)).metadata()).hasAlpha, true)
  assert.equal(await trazerMidia(pub, 'cheia', 'imagem', await imagem('b.png', 1)), 'img/cheia.jpg')
})
