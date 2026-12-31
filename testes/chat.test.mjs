import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { aplicarDoChat, falarNoChat, verChat } from '../nucleo/edicao/chat.mjs'

test('chat: a resposta fica guardada, e fora de um vídeo não há correção para aplicar', async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), 'chat-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  const pedir = async () => '{"resposta":"Abra o card.","correcao":"aumentar o rótulo"}'
  const { fim } = await falarNoChat({}, 'aumente o rótulo', { pasta, pedir })
  await fim
  const [eu, claude] = (await verChat({}, { pasta })).mensagens
  assert.equal(eu.texto, 'aumente o rótulo')
  assert.equal(claude.texto, 'Abra o card.')
  assert.equal(claude.correcao, undefined)
  await assert.rejects(aplicarDoChat({}, claude.id, { pasta }), /não está mais esperando/)
  await assert.rejects(falarNoChat({ video: '../x' }, 'oi', { pasta, pedir }), /inválido/)
})
