// Som preso ao efeito da tela (digitação e embaralhamento): entra sozinho, começa e termina com ele, e o que foi tirado não volta.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conferirSom, ligarEfeitos, planejarSons } from '../nucleo/edicao/som.mjs'

const linha = { duracao: 10, cenas: [{ id: 'a', peca: 'p', inicio: 1, fim: 9, props: { tempoDigitacao: 1, tempoDigitacaoFim: 5, texto: 'oi' } }] }
const decl = new Map([['p', [{ tipo: 'digitacao', de: 'tempoDigitacao', ate: 'tempoDigitacaoFim' }]]])
const sons = new Map([['teclado-1', { id: 'teclado-1', tipo: 'efeito', duracao: 1.5, ataque: 0.7, inicio: 0.1 }]])
const tocar = (l, som) => planejarSons([{ n: 0, titulo: 'T', linha: l, som }], sons).eventos[0]

test('o som começa e termina com o efeito, repetindo a gravação curta, mesmo com o tempo mudado', () => {
  const som = ligarEfeitos(null, linha, decl, { digitacao: 'teclado-1' })
  let e = tocar(linha, som)
  assert.deepEqual([e.quando, e.dur, e.de, e.repete], [2, 4, 0.1, true])
  const outra = { ...linha, cenas: [{ ...linha.cenas[0], props: { ...linha.cenas[0].props, tempoDigitacaoFim: 2 } }] }
  e = tocar(outra, som)
  assert.deepEqual([e.quando, e.dur, e.repete], [2, 1, false])
  assert.deepEqual(ligarEfeitos(som, linha, decl, { digitacao: 'teclado-1' }), som) // não duplica
})

test('tirado não volta; cena que perde o efeito perde o som; não conta no limite do Diretor', () => {
  const som = ligarEfeitos(null, linha, decl, { digitacao: 'teclado-1' })
  assert.deepEqual(ligarEfeitos({ efeitos: [], musica: [], recusados: ['a/digitacao:0'] }, linha, decl, { digitacao: 'teclado-1' }).efeitos, [])
  assert.deepEqual(ligarEfeitos(som, { ...linha, cenas: [{ ...linha.cenas[0], peca: 'outra' }] }, decl, {}).efeitos, [])
  const tres = { ...som, efeitos: [...som.efeitos, ...['b', 'c'].map(() => ({ cena: 'a', som: 'teclado-1' }))] }
  assert.deepEqual(conferirSom(tres, linha, sons, { efeitosPorMinuto: 1, musica: true }).erros, [])
})
