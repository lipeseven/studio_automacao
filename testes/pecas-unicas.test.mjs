// Publicação: a peça única (exclusiva) sai da biblioteca ativa, mas fica arquivada; o molde usado é promovido.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promoverPecasDoVideo } from '../nucleo/edicao/index.mjs'

test('única usada é arquivada, molde usado vira disponível e sobra sem uso é apagada', async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-pu-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  const grava = async (arq, dados) => {
    await mkdir(join(arq, '..'), { recursive: true })
    await writeFile(arq, typeof dados === 'string' ? dados : JSON.stringify(dados))
  }
  const peca = (id) => join(pasta, 'x', 'src', 'pecas', id)
  await grava(join(pasta, 'x', 'canal.toml'), 'nome = "X"\nformatos = ["horizontal"]\n')
  for (const [id, extra] of [['unica', { exclusiva: true }], ['molde', {}], ['sobra', {}]]) {
    await grava(join(peca(id), 'peca.tsx'), 'export const meta = { campos: {} }\n')
    await grava(join(peca(id), 'peca.json'), { estado: 'candidata', origem: { video: 'v' }, ...extra })
  }
  await grava(join(pasta, 'x', 'dados', 'videos', 'v', 'edicao', 'cap-01', 'linha.json'), { cenas: [{ peca: 'unica' }, { peca: 'molde' }] })

  assert.deepEqual(await promoverPecasDoVideo('x', 'v', pasta), ['molde'])
  assert.ok(!existsSync(peca('unica')) && !existsSync(peca('sobra')))
  assert.ok(existsSync(join(pasta, 'x', 'biblioteca', 'arquivo-pecas', 'unica', 'peca.tsx')))
  assert.ok(!existsSync(join(pasta, 'x', 'biblioteca', 'arquivo-pecas', 'sobra')))
  assert.equal(JSON.parse(await readFile(join(peca('molde'), 'peca.json'), 'utf8')).estado, 'disponivel')
})
