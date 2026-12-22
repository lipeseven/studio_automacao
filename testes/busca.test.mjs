import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buscar } from '../nucleo/acervo/busca.mjs'

const item = (nome) => ({ nome, arquivo: `baixados/${nome}.mp4`, tipo: 'video', etiquetas: ['batalha'] })

test('busca: nome exato vale 100%, parte do nome não', () => {
  const nota = (texto, nome) => buscar([item(nome)], { texto }).itens[0].nota
  assert.equal(nota('Awaken', 'awaken'), 1)
  assert.equal(nota('season 2024', 'season_2024'), 1)
  assert.equal(nota('awak', 'awaken'), 0.6)
})
