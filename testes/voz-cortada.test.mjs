// O Fish Audio entrega áudio pela metade sem erro: a voz guia mede e pede de novo. Pasta temporária, Fish falso.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { gerarVoz, verVoz } from '@studio/voz'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-voz-cortada-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }
grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
const video = join(pasta, 'x', 'dados', 'videos', 'v')
grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
grava(join(video, 'roteiro', 'roteiro.md'), `Abertura\n\n${'Uma frase comprida para o capítulo. '.repeat(10)}\n`)

const audio = (s) => {
  const wav = join(pasta, `${s}.wav`)
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=duration=${s}`, wav]).status, 0)
  return readFileSync(wav)
}
const ateParar = async () => { for (let v = await verVoz('x', 'horizontal', 'v', pasta); ; v = await verVoz('x', 'horizontal', 'v', pasta)) { if (!v.gerando) return v; await new Promise((ok) => setTimeout(ok, 50)) } }

async function gerarCom(t, respostas) {
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  let pedidos = 0
  globalThis.fetch = async () => ({ ok: true, body: [respostas[Math.min(pedidos++, respostas.length - 1)]] })
  process.env.FISH_API_KEY ??= 'teste'
  await gerarVoz('x', 'horizontal', 'v', { tudo: true }, pasta)
  return { voz: await ateParar(), pedidos }
}

test('áudio cortado é pedido de novo', async (t) => {
  const { voz, pedidos } = await gerarCom(t, [audio(5), audio(25)])
  assert.equal(pedidos, 2)
  assert.equal(voz.capitulos[0].duracao, 25)
})

test('cortado três vezes vira erro, nunca voz pela metade', async (t) => {
  grava(join(video, 'roteiro', 'roteiro.md'), `Abertura\n\n${'Outra frase comprida para o capítulo. '.repeat(10)}\n`)
  const { voz, pedidos } = await gerarCom(t, [audio(5)])
  assert.equal(pedidos, 3)
  assert.match(voz.erro || voz.capitulos[0].erro, /cortado/)
})

test('com um capítulo gerando, o pedido de outro entra na fila', async (t) => {
  grava(join(video, 'roteiro', 'roteiro.md'), `Primeiro\n\n${'Frase do primeiro capítulo. '.repeat(5)}\n\nSegundo\n\n${'Frase do segundo capítulo. '.repeat(5)}\n`)
  await gerarCom(t, [audio(25)])
  let pedidos = 0
  globalThis.fetch = async () => { pedidos++; await new Promise((ok) => setTimeout(ok, 300)); return { ok: true, body: [audio(25)] } }
  await gerarVoz('x', 'horizontal', 'v', { refazer: 0 }, pasta)
  const meio = await gerarVoz('x', 'horizontal', 'v', { refazer: 1 }, pasta)
  assert.deepEqual(meio.capitulos.map((c) => c.refazendo), [true, true])
  const fim = await ateParar()
  assert.equal(pedidos, 2)
  assert.deepEqual(fim.capitulos.map((c) => c.refazendo), [false, false])
})
