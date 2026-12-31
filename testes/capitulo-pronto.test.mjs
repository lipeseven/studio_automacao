// "Capítulo pronto" é só um aceno: fica enquanto o capítulo não muda.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { marcarCapituloPronto, verRascunho } from '@studio/edicao'
import { numerarCenas } from '../nucleo/edicao/cartoes.mjs'

test('a marca de capítulo pronto fica, sai sozinha quando a cena muda e pode ser tirada', async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-pronto-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  const video = join(pasta, 'c', 'dados', 'videos', 'v')
  const linha = join(video, 'edicao', 'cap-01', 'linha.json')
  await mkdir(join(video, 'edicao', 'cap-01'), { recursive: true })
  await writeFile(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal"]\nfps = 60\n')
  await writeFile(join(video, 'video.json'), JSON.stringify({ titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 2, alcancado: 2 }))
  const gravar = (texto) => writeFile(linha, JSON.stringify({ titulo: 'Um', duracao: 5, cenas: [{ id: 'a', peca: 'x', inicio: 0, fim: 5, props: { texto } }] }))
  await gravar('antes')
  const pronto = async () => (await verRascunho('c', 'horizontal', 'v', pasta)).capitulos[0].pronto

  assert.equal(await pronto(), false)
  assert.equal((await marcarCapituloPronto('c', 'horizontal', 'v', 0, true, pasta)).capitulos[0].pronto, true)
  await gravar('depois')
  assert.equal(await pronto(), false)
  await marcarCapituloPronto('c', 'horizontal', 'v', 0, true, pasta)
  assert.equal((await marcarCapituloPronto('c', 'horizontal', 'v', 0, false, pasta)).capitulos[0].pronto, false)
})

test('a cena é numerada no vídeo inteiro, pela ordem de capítulo e de início', () => {
  const caps = [{ n: 1, cenas: [{ id: 'c', inicio: 0 }] }, { n: 0, cenas: [{ id: 'b', inicio: 4 }, { id: 'a', inicio: 0 }] }]
  assert.deepEqual([...numerarCenas(caps)], [['0-a', 1], ['0-b', 2], ['1-c', 3]])
})
