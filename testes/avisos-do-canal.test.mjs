// Aviso do canal (avisos() da montagem própria): entra no card e na Atividade, não trava nada e some quando resolvido.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import '@studio/edicao/propria'
import { avaliarAvisos, listarVideos, verVideo } from '@studio/videos'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-avisos-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const escrever = (canal, id, modulo) => {
  const dir = join(pasta, canal, 'dados/videos', id)
  mkdirSync(join(dir, 'roteiro'), { recursive: true })
  writeFileSync(join(pasta, canal, 'canal.toml'), `nome="C"\nformatos=["horizontal"]\nfps=60\n${modulo ? '[montagem.horizontal]\nmodulo="montagem.mjs"\n' : ''}`)
  writeFileSync(join(dir, 'video.json'), JSON.stringify({ titulo: 'Spa', formato: 'horizontal', criado: '2026-01-01', atual: 0, alcancado: 0 }))
  return dir
}

test('aviso aparece com o roteiro, não repete na Atividade e some quando resolvido', async () => {
  const dir = escrever('a', 'v', true)
  writeFileSync(join(pasta, 'a', 'montagem.mjs'), `
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const aqui = fileURLToPath(new URL('.', import.meta.url))
export const avisos = ({ titulo, briefing }) => (existsSync(join(aqui, 'pista')) ? [] : ['Falta a pista de ' + titulo + ': ' + briefing.trim()])
`)
  const ver = () => verVideo('a', 'horizontal', 'v', pasta)
  await avaliarAvisos('a', 'horizontal', 'v', pasta)
  assert.equal((await ver()).avisos, undefined, 'sem roteiro não há o que avisar')

  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'texto\n')
  writeFileSync(join(dir, 'roteiro/briefing.md'), 'série de pistas\n')
  await avaliarAvisos('a', 'horizontal', 'v', pasta)
  await avaliarAvisos('a', 'horizontal', 'v', pasta)
  const v = await ver()
  assert.deepEqual(v.avisos, ['Falta a pista de Spa: série de pistas'])
  assert.equal(v.atividade.filter((a) => a.tipo === 'aviso').length, 1)
  assert.equal((await listarVideos('a', 'horizontal', pasta))[0].avisos.length, 1)

  writeFileSync(join(pasta, 'a', 'pista'), '')
  await avaliarAvisos('a', 'horizontal', 'v', pasta)
  assert.equal((await ver()).avisos, undefined)
})

test('canal sem avisos() segue como antes', async () => {
  const dir = escrever('b', 'v', false)
  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'texto\n')
  await avaliarAvisos('b', 'horizontal', 'v', pasta)
  const v = await verVideo('b', 'horizontal', 'v', pasta)
  assert.equal(v.avisos, undefined)
  assert.equal(v.atividade.length, 0)
})
