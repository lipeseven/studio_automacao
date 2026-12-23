import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ancorar } from '../nucleo/edicao/ancoras.mjs'
import { ajustarLinha } from '../nucleo/edicao/ajuste.mjs'
import { frases } from '../nucleo/direcao/alinhar.mjs'
import { juntarTrechos, reaproveitarTrechos } from '../nucleo/direcao/reuso.mjs'
import { horaDaVolta } from '../nucleo/claude/contas.mjs'
import { lerAchadosEmLote } from '../nucleo/direcao/internet.mjs'

const falar = (texto, passo = 1) => texto.split(' ').map((p, k) => ({ p, i: k * passo, f: k * passo + passo * 0.8 }))
const velho = 'Um dois três. Quatro cinco seis. Sete oito nove.'
const novo = 'Um dois três. Quatro cinco muito seis. Sete oito nove.'
const linha = () => ancorar({ duracao: 9, cenas: [
  { id: 'a', inicio: 0, fim: 3, props: {} },
  { id: 'b', inicio: 3, fim: 6, props: { tempoX: 1 } },
  { id: 'c', inicio: 6, fim: 9, props: { tempoX: 1 } },
] }, falar(velho))

test('voz mais lenta com o mesmo texto: nada vai ao Diretor', () => {
  const r = ajustarLinha(linha(), velho.split(' '), falar(velho, 2), 18)
  assert.equal(r.mudou, false)
  assert.deepEqual(r.afetadas, [])
  assert.deepEqual(r.linha.cenas.map((c) => [c.inicio, c.fim]), [[0, 6], [6, 12], [12, 18]])
  assert.equal(r.linha.cenas[2].props.tempoX, 2)
})

test('palavra nova: só a cena dela é afetada e as outras seguem nas mesmas palavras', () => {
  const r = ajustarLinha(linha(), velho.split(' '), falar(novo), 10)
  assert.equal(r.mudou, true)
  assert.deepEqual(r.afetadas, ['b'])
  assert.deepEqual(r.linha.cenas.map((c) => c.inicio), [0, 3, 7])
})

test('direção mantém os trechos de texto igual, com o id, e pede só a frase alterada', () => {
  const antigos = [
    { id: 't1', texto: 'Um dois três.', item: 'x', manual: true },
    { id: 't2', texto: 'Quatro cinco seis.' },
    { id: 't3', texto: 'Sete oito nove.' },
  ]
  const palavras = falar(novo)
  const { mantidos, buracos } = reaproveitarTrechos(antigos, palavras, frases(palavras))
  assert.deepEqual(mantidos.map((t) => [t.id, t.a, t.b]), [['t1', 0, 2], ['t3', 7, 9]])
  assert.equal(mantidos[0].item, 'x')
  assert.deepEqual(buracos.map((b) => b.map((f) => f.texto)), [['Quatro cinco muito seis.']])
  const todos = juntarTrechos(mantidos, [{ id: 't1', a: 3, b: 6 }])
  assert.deepEqual(todos.map((t) => t.id), ['t1', 't4', 't3'])
})

test('hora em que a cota volta', () => {
  const agora = new Date(2026, 0, 1, 2, 44)
  assert.equal(horaDaVolta("You've hit your 5-hour limit · resets 5:10am (America/Sao_Paulo)", agora).getHours(), 5)
  assert.equal(horaDaVolta('resets 6am', agora).getHours(), 6)
  assert.equal(horaDaVolta('weekly limit · resets Dec 26, 3pm', agora), null)
  assert.equal(horaDaVolta('resets 11pm', agora), null) // mais de 6 h: não é o limite de 5 h
})

test('busca em lote separa os achados por trecho', () => {
  const r = lerAchadosEmLote('{"0":[{"imagem":"https://a.com/1.jpg"}],"1":[]}', 3)
  assert.deepEqual(r.map((x) => x.length), [1, 0, 0])
})
