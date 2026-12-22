// Cenas encadeadas: cada uma começa na palavra seguinte ao fim da anterior.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { encadear, encadearVizinhas, sequencia } from '../nucleo/edicao/encadear.mjs'

// uma palavra por segundo, cada uma dura 0,8 s
const palavras = Array.from({ length: 10 }, (_, i) => ({ p: `p${i}`, i, f: i + 0.8 }))
const linha = (...tempos) => ({ cenas: tempos.map(([inicio, fim, props = {}], n) => ({ id: `c${n}`, inicio, fim, props })) })
const tempos = (l) => l.cenas.map((c) => [c.inicio, c.fim])
const mexer = (l, id, novo) => { const ordem = sequencia(l).map((c) => c.id); Object.assign(l.cenas.find((c) => c.id === id), novo); return encadearVizinhas(l, palavras, id, ordem) }

test('cenas: fim puxado para trás ou para a frente leva o começo da seguinte', () => {
  for (const [fim, corte] of [[2.8, 3], [6.8, 7]]) {
    const l = linha([0, 5], [5, 9])
    mexer(l, 'c0', { fim })
    assert.deepEqual(tempos(l), [[0, corte], [corte, 9]])
  }
})

test('cenas: começo movido leva o fim da anterior', () => {
  const l = linha([0, 5], [5, 9])
  mexer(l, 'c1', { inicio: 3 })
  assert.deepEqual(tempos(l), [[0, 3], [3, 9]])
})

test('cenas: entrada acompanha o começo, o resto fica nas mesmas palavras, e as antigas voltam para o desfazer', () => {
  const l = linha([0, 5], [5, 9, { tempo1: 2, falaTempo: 0, rotuloTempo: 0.3, temposDestaque: '1 3' }])
  const antes = mexer(l, 'c0', { fim: 2.8 })
  assert.deepEqual(l.cenas[1].props, { tempo1: 4, falaTempo: 0, rotuloTempo: 0.3, temposDestaque: '3 5' })
  assert.deepEqual([antes[0].inicio, antes[0].props.tempo1], [5, 2])
})

test('cenas: não deixa a vizinha sem tempo', () => {
  assert.throws(() => mexer(linha([0, 5], [5, 7]), 'c0', { fim: 6.8 }), /seguinte/)
  assert.throws(() => mexer(linha([4, 6], [6, 9]), 'c1', { inicio: 4 }), /anterior/)
})

test('cenas: a montagem fecha buraco e sobreposição, sem tocar nas camadas de cima', () => {
  const l = linha([0, 2.8], [5, 7], [6, 9])
  l.cenas.push({ id: 'legenda', camada: 1, inicio: 1.5, fim: 4, props: {} })
  encadear(l, palavras)
  assert.deepEqual(tempos(l), [[0, 3], [3, 7], [7, 9], [1.5, 4]])
})
