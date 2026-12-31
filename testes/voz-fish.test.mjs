// Voz no Fish Audio: áudio que chega aos poucos não é cortado pela duração, só pelo silêncio. Sem internet.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sintetizar } from '../nucleo/voz/motores/fish.mjs'

const pedido = { texto: 'oi', config: { modelo: 'm', voz: 'v' }, chave: 'k', esperas: [1], silencio: 150 }
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms))
// Resposta falsa: manda `lotes` pedaços, um a cada `cada` ms, e respeita o cancelamento.
const falso = (lotes, cada) => async (url, { signal }) => ({
  ok: true,
  body: (async function* () {
    for (let i = 0; i < lotes; i++) {
      await pausa(cada)
      if (signal.aborted) throw signal.reason
      yield Buffer.from('a')
    }
  })(),
})

test('áudio lento mas chegando vai até o fim; parado é refeito e depois vira erro claro', async (t) => {
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = falso(8, 40) // 320 ms no total, mais que o limite de silêncio
  assert.equal((await sintetizar(pedido)).toString(), 'aaaaaaaa')
  let chamadas = 0
  globalThis.fetch = (...a) => { chamadas++; return falso(2, 300)(...a) }
  await assert.rejects(sintetizar(pedido), /parou de responder/)
  assert.equal(chamadas, 2)
})
