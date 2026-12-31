import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import sharp from 'sharp'
import { folhasDeContato } from '../nucleo/edicao/folha.mjs'
import { sobrasDoCorte } from '../nucleo/edicao/index.mjs'

test('folha de contato junta as imagens do capítulo, 20 por folha, sem repetir nem contar vídeo', async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), 'folha-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  await mkdir(join(pasta, 'img'))
  const arquivos = []
  for (let i = 0; i < 21; i++) {
    arquivos.push(`img/a${i}.jpg`)
    await sharp({ create: { width: 640, height: 360, channels: 3, background: '#335577' } }).jpeg().toFile(join(pasta, `img/a${i}.jpg`))
  }
  assert.deepEqual(await folhasDeContato(pasta, [...arquivos, 'img/a0.jpg', 'vid/b.mp4', null], pasta), ['folha-1.jpg', 'folha-2.jpg'])
  const m = await sharp(join(pasta, 'folha-1.jpg')).metadata()
  assert.ok(m.width <= 1568 && m.height <= 1568)
  assert.ok((await readdir(pasta)).includes('folha-2.jpg'))
})

test('sobras de uma tentativa cortada são as peças do capítulo ainda sem estado', async (t) => {
  const raiz = await mkdtemp(join(tmpdir(), 'sobras-'))
  t.after(() => rm(raiz, { recursive: true, force: true }))
  for (const [nome, meta] of [['mapa-c01', {}], ['lista-c01', { estado: 'candidata' }], ['outra-c02', {}]]) {
    await mkdir(join(raiz, nome))
    await writeFile(join(raiz, nome, 'peca.tsx'), '')
    await writeFile(join(raiz, nome, 'peca.json'), JSON.stringify(meta))
  }
  assert.deepEqual(await sobrasDoCorte(raiz, '-c01'), ['mapa-c01'])
})
