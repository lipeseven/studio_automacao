// Formato vertical: esteira de 4 passos, vídeos antigos no passo certo, e o corte do áudio enviado pelo roteiro.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { antesDeSair, avancarVideo, criarVideo, excluirVideo, listarVideos, PASSOS, verVideo } from '@studio/videos'
import { receberAudio } from '@studio/voz'
import { manter, naoGravadas, pedacos } from '../nucleo/voz/cortar.mjs'

async function canal(t) {
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-vt-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  await mkdir(join(pasta, 'c'), { recursive: true })
  await writeFile(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal", "vertical"]\nfps = 60\n')
  return pasta
}

test('vertical tem 4 passos e o horizontal segue com 7', async (t) => {
  const pasta = await canal(t)
  const v = await criarVideo('c', 'vertical', 'um', pasta)
  assert.deepEqual(v.passos.map((p) => p.id), ['roteiro', 'rascunho', 'render', 'publicacao'])
  assert.equal((await criarVideo('c', 'horizontal', 'dois', pasta)).passos.length, PASSOS.length)
})

test('vídeo vertical criado com a esteira antiga continua no passo certo', async (t) => {
  const pasta = await canal(t)
  const videos = join(pasta, 'c', 'dados', 'videos')
  for (const [nome, atual] of [['voz', 1], ['rasc', 2], ['grav', 3], ['pub', 6]]) {
    await mkdir(join(videos, nome), { recursive: true })
    await writeFile(join(videos, nome, 'video.json'), JSON.stringify({ titulo: nome, formato: 'vertical', criado: '2026-01-01', atual, alcancado: atual }))
  }
  const passo = async (nome) => { const v = await verVideo('c', 'vertical', nome, pasta); return v.passos[v.atual].id }
  assert.deepEqual([await passo('voz'), await passo('rasc'), await passo('grav'), await passo('pub')], ['roteiro', 'rascunho', 'render', 'publicacao'])
})

test('o porteiro segura o card no passo até liberar', async (t) => {
  const pasta = await canal(t)
  const videos = join(pasta, 'c', 'dados', 'videos', 'x')
  await mkdir(videos, { recursive: true })
  await writeFile(join(videos, 'video.json'), JSON.stringify({ titulo: 'x', formato: 'vertical', criado: '2026-01-01', atual: 0, alcancado: 0 }))
  let libera = false
  antesDeSair('roteiro', () => libera)
  assert.equal((await avancarVideo('c', 'vertical', 'x', 'roteiro', pasta)).atual, 0)
  libera = true
  assert.equal((await avancarVideo('c', 'vertical', 'x', 'roteiro', pasta)).atual, 1)
})

const ouvido = (texto) => texto.split(' ').map((p, i) => ({ p, i: i, f: i + 0.8 }))
const ficou = (roteiro, audio) => { const o = ouvido(audio); return manter(roteiro.split(' '), o).ficam.flat().map((k) => o[k].p).join(' ') }

test('corta aquecimento e recomeço e fica com a última tomada', () => {
  assert.equal(ficou('A corrida acabou cedo.', 'um dois três gravando A corrida A corrida acabou cedo. pronto'), 'A corrida acabou cedo.')
  const o = ouvido('A corrida acabou cedo. A corrida acabou cedo.')
  assert.deepEqual(manter('A corrida acabou cedo.'.split(' '), o).ficam.flat(), [4, 5, 6, 7])
})

test('palavra entendida de outro jeito não é cortada; frase não gravada é apontada', () => {
  assert.equal(ficou('o piloto Leclerc venceu', 'o piloto Lecler venceu'), 'o piloto Lecler venceu')
  const r = 'Primeira frase aqui. Segunda nunca foi dita.'.split(' ')
  assert.deepEqual(naoGravadas(r, manter(r, ouvido('Primeira frase aqui.')).ouvida), ['Segunda nunca foi dita.'])
})

test('pedaços juntam palavras seguidas e separam onde houve corte', () => {
  const o = ouvido('a b lixo c')
  assert.equal(pedacos([0, 1], o, 4).length, 1)
  assert.equal(pedacos([0, 1, 3], o, 4).length, 2)
})

test('o áudio só é aceito depois do roteiro aprovado', async (t) => {
  const pasta = await canal(t)
  const { id: nome } = await criarVideo('c', 'vertical', 'um', pasta)
  const dir = join(pasta, 'c', 'vertical', 'dados', 'videos', nome)
  const enviar = () => receberAudio('c', 'vertical', nome, 'voz.mp3', Buffer.from('x'), pasta)
  await assert.rejects(enviar(), /Aprove o roteiro/)
  await mkdir(join(dir, 'roteiro'), { recursive: true })
  await writeFile(join(dir, 'roteiro', 'estado.json'), JSON.stringify({ etapa: 'aprovado' }))
  assert.equal((await enviar()).arquivo.nome, 'voz.mp3')
})

test('cada card é uma pasta só, na pasta do formato, e excluir não deixa nada', async (t) => {
  const pasta = await canal(t)
  const h = await criarVideo('c', 'horizontal', 'um', pasta)
  const v = await criarVideo('c', 'vertical', 'dois', pasta)
  assert.deepEqual(await readdir(join(pasta, 'c', 'horizontal', 'dados', 'videos')), [h.id])
  assert.deepEqual(await readdir(join(pasta, 'c', 'vertical', 'dados', 'videos')), [v.id])
  assert.deepEqual((await listarVideos('c', 'vertical', pasta)).map((x) => x.id), [v.id])
  await excluirVideo('c', 'vertical', v.id, pasta)
  assert.deepEqual(await readdir(join(pasta, 'c', 'vertical', 'dados', 'videos')), [])
  assert.equal((await verVideo('c', 'horizontal', h.id, pasta)).id, h.id)
})
