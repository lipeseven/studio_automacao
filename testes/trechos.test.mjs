// Momentos dos vídeos: separação em trechos, busca pelo momento e troca de momento nas cenas. Sem Claude e sem render.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { aplicarTrocas } from '@studio/edicao'
import { buscar } from '../nucleo/acervo/busca.mjs'
import { segmentar } from '../nucleo/acervo/trechos.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-trechos-'))
after(() => rmSync(pasta, { recursive: true, force: true }))

test('momentos: cobrem o vídeo inteiro, juntam cortes colados e dividem plano longo', () => {
  const t = segmentar([1, 10, 10.5, 58], 60)
  assert.equal(t[0].de, 0)
  assert.equal(t.at(-1).ate, 60)
  assert.ok(t.every((x, n) => !n || x.de === t[n - 1].ate))
  assert.ok(t.every((x) => x.ate - x.de >= 2 && x.ate - x.de <= 15))
})

test('momentos: a busca acha o vídeo pelo que acontece nele e diz o segundo', () => {
  const video = { id: 'v', tipo: 'video', nome: 'x', arquivo: 'x.mp4', etiquetas: [], descricao: '', trechos: [{ de: 0, ate: 5, descricao: 'logotipo', etiquetas: [] }, { de: 5, ate: 9, descricao: 'explosão no laboratório', etiquetas: ['Zaun'] }] }
  const [achado] = buscar([video], { texto: 'explosão laboratório' }).itens
  assert.equal(achado.trecho.de, 5)
  assert.equal(buscar([video], { etiquetas: ['Zaun'] }).total, 1)
  assert.equal(buscar([video], { texto: 'floresta' }).total, 0)
})

test('momentos: trocar o momento de uma fala muda o começo do vídeo na cena, sem passar do fim', async () => {
  const json = (n, d) => writeFileSync(join(pasta, n), JSON.stringify(d))
  const ler = (n) => JSON.parse(readFileSync(join(pasta, n), 'utf8'))
  const arquivo = 'vid/aaaaaaaaaaaa.mp4'
  json('linha.json', { cenas: [{ id: 'c0', peca: 'video', inicio: 0, fim: 8, props: { video: arquivo, videoInicio: 0 } }] })
  json('meta.json', { itens: { t0: 'aaaaaaaaaaaa' } })
  const take = { id: 't0', inicio: 0, fim: 8, situacao: 'validado', item: 'aaaaaaaaaaaa', videoInicio: 55 }
  await aplicarTrocas({ takes: [take] }, pasta, { aaaaaaaaaaaa: { arquivo, tipo: 'video', duracao: 60 } })
  assert.equal(ler('linha.json').cenas[0].props.videoInicio, 52)
  assert.equal(ler('meta.json').inicios.t0, 55)
})
