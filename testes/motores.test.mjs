// Peças que viram clipe (HyperFrames e Direto): o que o núcleo entrega a elas, sem Chrome e sem render.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { videosDaCena } from '../nucleo/edicao/index.mjs'
import { conferirCapitulo } from '../nucleo/edicao/textos.mjs'

test('sem instante nem corte escolhidos, a peça recebe o vídeo do acervo como está', async (t) => {
  const pub = await mkdtemp(join(tmpdir(), 'oficina-mt-'))
  t.after(() => rm(pub, { recursive: true, force: true }))
  await mkdir(join(pub, 'vid'), { recursive: true })
  await writeFile(join(pub, 'vid', 'a.mp4'), 'x')
  const props = { video: 'vid/a.mp4', videoInicio: 0, titulo: 'T' }
  assert.deepEqual(await videosDaCena(pub, { props }, 2), props)
})

test('a conferência de texto entrega a peça que vira clipe à medida dos clipes', async (t) => {
  const dirCap = await mkdtemp(join(tmpdir(), 'oficina-mt-'))
  t.after(() => rm(dirCap, { recursive: true, force: true }))
  let pedido = null
  const clipe = { motor: 'direto', dir: 'x' }
  const corte = { texto: 'fora', grupo: 'fora', px: 40, lado: 'direita', por: 'quadro', soAcento: false, letra: 80, quadro: 0 }
  const r = await conferirCapitulo({
    canal: dirCap, dirCap, publico: dirCap, identidade: {}, fps: 60,
    linha: { cenas: [{ id: 'c1', peca: 'grafico', inicio: 0, fim: 2, props: {} }] },
    pecaDe: () => ({ clipe }), assinaturaDe: () => 'h', regraDe: () => undefined,
    medir: async (d) => ((pedido = d), [{ cena: 'c1', cortes: [corte] }]),
  })
  assert.deepEqual(pedido.clipes, { grafico: clipe })
  assert.deepEqual([r.falha, r.cortes.map((c) => c.texto)], ['', ['fora']])
})
