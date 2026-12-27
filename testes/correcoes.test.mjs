// Correções: o que o Claude faz fica na cópia; só o que passa nos testes chega ao projeto. Sem Claude de verdade.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { criarCorrecoes, lerResposta } from '../nucleo/correcoes/index.mjs'

async function projeto(t) {
  const raiz = await mkdtemp(join(tmpdir(), 'oficina-cor-'))
  t.after(() => rm(raiz, { recursive: true, force: true }))
  await mkdir(join(raiz, 'nucleo'), { recursive: true })
  await mkdir(join(raiz, 'app'), { recursive: true })
  await writeFile(join(raiz, 'app', 'package.json'), '{}')
  await writeFile(join(raiz, 'nucleo', 'a.mjs'), 'errado')
  await writeFile(join(raiz, '.gitignore'), 'dados/\n')
  execFileSync('git', ['init', '-q'], { cwd: raiz })
  return raiz
}
const feita = '{"situacao":"feita","resumo":"arrumei"}'
const lido = (raiz) => readFile(join(raiz, 'nucleo', 'a.mjs'), 'utf8')

test('correção que passa nos testes chega ao projeto', async (t) => {
  const raiz = await projeto(t)
  const c = criarCorrecoes({ raiz, testar: async () => '', pedir: async (_p, { cwd }) => (await writeFile(join(cwd, 'nucleo', 'a.mjs'), 'certo'), feita) })
  await c.criar({ texto: 'está errado' })
  await c.esperar()
  const [card] = await c.listar()
  assert.equal(card.estado, 'implementada')
  assert.deepEqual(card.arquivos, ['nucleo/a.mjs'])
  assert.equal(await lido(raiz), 'certo')
})

test('teste que falha não toca no projeto e pede o Felipe depois de 3 tentativas', async (t) => {
  const raiz = await projeto(t)
  let chamadas = 0
  const c = criarCorrecoes({ raiz, testar: async () => 'quebrou', pedir: async (_p, { cwd }) => (await writeFile(join(cwd, 'nucleo', 'a.mjs'), `tentativa ${++chamadas}`), feita) })
  await c.criar({ texto: 'está errado' })
  await c.esperar()
  const [card] = await c.listar()
  assert.equal(card.estado, 'precisa')
  assert.equal(chamadas, 3)
  assert.equal(await lido(raiz), 'errado')
})

test('apagar arquivo pede autorização, e só depois acontece', async (t) => {
  const raiz = await projeto(t)
  const c = criarCorrecoes({ raiz, testar: async () => '', pedir: async (_p, { cwd }) => (await rm(join(cwd, 'nucleo', 'a.mjs')), feita) })
  const { id } = await c.criar({ texto: 'sobrou um arquivo' })
  await c.esperar()
  assert.equal((await c.listar())[0].motivo, 'autorizar')
  assert.equal(await lido(raiz), 'errado')
  await c.autorizar(id)
  await c.esperar()
  assert.equal((await c.listar())[0].estado, 'implementada')
  await assert.rejects(lido(raiz))
})

test('pergunta do Claude para no Felipe; a resposta vai no pedido seguinte', async (t) => {
  const raiz = await projeto(t)
  const pedidos = []
  const c = criarCorrecoes({ raiz, testar: async () => '', pedir: async (p, { cwd }) => {
    pedidos.push(p)
    if (pedidos.length === 1) return '{"situacao":"pergunta","pergunta":"qual cor?"}'
    await writeFile(join(cwd, 'nucleo', 'a.mjs'), 'azul')
    return feita
  } })
  const { id } = await c.criar({ texto: 'muda a cor' })
  await c.esperar()
  assert.equal((await c.listar())[0].pergunta, 'qual cor?')
  await c.responder(id, 'azul, por favor')
  await c.esperar()
  assert.match(pedidos[1], /azul, por favor/)
  assert.equal(await lido(raiz), 'azul')
})

test('lê o JSON mesmo com chaves no texto antes dele', () => {
  assert.equal(lerResposta('mexi em { x }\n{"situacao":"feita","resumo":"usa {a}"}').resumo, 'usa {a}')
})

test('card feito pelo Diretor Geral nunca é executado pela Oficina', async (t) => {
  const raiz = await projeto(t)
  let chamadas = 0
  const c = criarCorrecoes({ raiz, testar: async () => '', pedir: async () => (chamadas++, feita) })
  const { id } = await c.registrar('trabalho no chat')
  await c.retomar()
  await c.esperar()
  assert.equal(chamadas, 0)
  await c.anotar(id, { estado: 'implementada' })
  assert.equal((await c.listar())[0].estado, 'implementada')
})

test('aviso de fechar e abrir some depois que a Oficina é reaberta', async (t) => {
  const raiz = await projeto(t)
  const antes = criarCorrecoes({ raiz, testar: async () => '', pedir: async (_p, { cwd }) => (await writeFile(join(cwd, 'nucleo', 'a.mjs'), 'certo'), feita) })
  await antes.criar({ texto: 'está errado' })
  await antes.esperar()
  assert.equal((await antes.listar())[0].avisos.length, 1)
  const reaberta = criarCorrecoes({ raiz, abertaEm: new Date(Date.now() + 60_000).toISOString() })
  assert.deepEqual((await reaberta.listar())[0].avisos, [])
})
