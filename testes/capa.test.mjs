import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cameraDaCapa } from '../nucleo/capa/index.mjs'
import { desenharCapa, layout } from '../nucleo/capa/desenho.mjs'

test('câmera da capa: com duas linhas o ícone medido é só o da própria linha, e o zoom o deixa na altura toda', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'capa-'))
  try {
    const dir = join(pasta, 'x', 'dados', 'videos', 'v', 'capa')
    await mkdir(dir, { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), 'nome = "X"\n')
    const itens = Array.from({ length: 10 }, (_, i) => ({ nome: `Item ${i}`, item: null }))
    await writeFile(join(dir, 'capa.json'), JSON.stringify({ itens }))
    await writeFile(join(dir, 'capa.png'), await desenharCapa(itens, {}))
    const cam = await cameraDaCapa('x', 'v', pasta)
    const g = layout(10, { nomes: itens.map((i) => i.nome) })
    const proprio = (g.d + g.folga + g.blocoNome) / 1080
    assert.ok(cam.itens[0].alto <= proprio * 1.05, `medido ${cam.itens[0].alto}, ícone ${proprio}`)
    assert.ok(cam.zoom * cam.itens[0].alto > 0.95)
    assert.ok(cam.zoom > 2.2, `zoom ${cam.zoom}`)
  } finally {
    await rm(pasta, { recursive: true, force: true })
  }
})
