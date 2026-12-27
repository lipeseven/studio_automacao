// Pedido ao Claude numa cena que quer um vídeo fora do acervo: procura antes de concluir; sem vídeo, nada de "feito". Pasta temporária, sem Claude e sem internet.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { listarAcervo } from '@studio/acervo'
import { decidirVideoDoPedido, pedirParaCena } from '@studio/edicao'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-pedido-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'))
grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
const video = join(pasta, 'x', 'dados', 'videos', 'v')
grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
const linha = { titulo: 'Capítulo', duracao: 5, cenas: [{ id: 'a', peca: 'imagem', inicio: 0, fim: 5, camada: 0, props: { imagem: 'img/000000000000.jpg' } }] }
grava(join(video, 'edicao', 'cap-01', 'linha.json'), linha)

async function pedir(plano, procurarVideo) {
  await pedirParaCena('x', 'horizontal', 'v', 0, 'a', { texto: 'troque por um vídeo da largada' }, pasta, { perguntar: async () => JSON.stringify(plano), procurarVideo })
  for (let i = 0; i < 200; i++) {
    const p = ler(join(video, 'edicao', 'pedidos.json')).at(-1)
    if (p.estado !== 'planejando') { await new Promise((r) => setTimeout(r, 100)); return p }
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error('o pedido não terminou')
}
const semVideo = () => assert.deepEqual(ler(join(video, 'edicao', 'cap-01', 'linha.json')).cenas[0], linha.cenas[0])

test('vídeo que não se acha: o pedido diz por quê e não vira "feito"', async () => {
  let pedido = null
  const p = await pedir({ abordagem: 'existente', peca: 'video', props: { video: '' }, video: { busca: 'largada de Monza', campo: 'video' } }, async (id, formato, v, trecho) => { pedido = trecho; throw new Error('o canal oficial não tem esse momento') })
  assert.equal(pedido.busca, 'largada de Monza')
  assert.equal(p.estado, 'erro')
  assert.match(p.erro, /não entrou na cena: o canal oficial não tem esse momento/)
  semVideo()
})

test('plano sem vídeo e sem busca, quando o pedido era um vídeo, também não vira "feito"', async () => {
  const p = await pedir({ abordagem: 'existente', peca: 'video', props: { video: '' } })
  assert.equal(p.estado, 'erro')
  assert.match(p.erro, /não entrou/)
  semVideo()
})

test('vídeo trazido entra na cena "a confirmar", e descartar devolve a cena', async () => {
  const clipe = join(pasta, 'x', 'acervo', 'baixados', 'largada.mp4')
  mkdirSync(join(clipe, '..'), { recursive: true })
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=duration=6:size=320x180:rate=30', '-pix_fmt', 'yuv420p', clipe]).status, 0)
  let item
  for (let i = 0; i < 200 && !item; i++) {
    item = (await listarAcervo('x', {}, pasta)).itens?.[0]
    if (!item) await new Promise((r) => setTimeout(r, 50))
  }
  assert.ok(item, 'o acervo não indexou o clipe')
  const p = await pedir({ abordagem: 'existente', peca: 'video', props: { video: '' }, video: { busca: 'largada', campo: 'video' } }, async () => ({ item, fonte: 'https://exemplo/v', videoInicio: 0 }))
  assert.equal(p.estado, 'feito', p.erro)
  assert.equal(p.video.estado, 'a confirmar')
  const cena = ler(join(video, 'edicao', 'cap-01', 'linha.json')).cenas[0]
  assert.equal(cena.props.video, `vid/${item.id}.mp4`)
  assert.ok(existsSync(join(video, 'edicao', 'public', cena.props.video)))
  await decidirVideoDoPedido('x', 'horizontal', 'v', p.id, false, pasta)
  semVideo()
})
