// Formato vertical: esteira de 4 passos, vídeos antigos no passo certo, e o corte do áudio enviado pelo roteiro.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { antesDeSair, avancarVideo, criarVideo, excluirVideo, listarVideos, PASSOS, verVideo } from '@studio/videos'
import { receberAudio } from '@studio/voz'
import { cortarConjunto } from '../nucleo/voz/conjunto.mjs'
import { fundir, situacao } from '../nucleo/voz/pedacos.mjs'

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

// Um arquivo só passa pelo mesmo corte de vários. "|" é uma pausa de 0,7 s.
const falar = (texto) => {
  let t = 0.5
  const palavras = texto.split(' ').flatMap((p) => { if (p === '|') { t += 0.7; return [] } const w = { p, i: t, f: t + 0.28 }; t += 0.3; return [w] })
  return { palavras, duracao: t + 0.5 }
}
const cortar = (roteiro, audio) => { const r = cortarConjunto(roteiro.split(' '), [falar(audio)]); const { dentro } = situacao(r, r.pedacos); return { ...r, fica: r.ouvidas.filter((_, k) => dentro[k]).map((w) => w.p).join(' ') } }

test('corta aquecimento e recomeço e fica com a última tomada', () => {
  assert.equal(cortar('A corrida acabou cedo.', 'um dois três gravando | A corrida | A corrida acabou cedo. | pronto').fica, 'A corrida acabou cedo.')
  const r = cortar('A corrida acabou cedo.', 'A corrida acabou cedo. | A corrida acabou cedo.')
  assert.ok(r.pedacos[0].de > r.ouvidas[3].f)
})

test('palavra entendida de outro jeito não é cortada; frase não gravada é apontada', () => {
  assert.equal(cortar('o piloto Leclerc venceu', 'o piloto Lecler venceu').fica, 'o piloto Lecler venceu')
  assert.deepEqual(cortar('Primeira frase aqui. Segunda nunca foi dita.', 'Primeira frase aqui.').faltam, ['Segunda nunca foi dita.'])
})

test('palavras seguidas ficam num trecho só; onde houve corte há emenda', () => {
  assert.equal(fundir(cortar('Uma frase aqui. Outra frase ali.', 'Uma frase aqui. Outra frase ali.').pedacos).length, 1)
  assert.equal(fundir(cortar('Uma frase aqui. Outra frase ali.', 'Uma frase aqui. | errei tudo | Outra frase ali.').pedacos).length, 2)
})

// O caso do vídeo da Hungria (31/12/2026): o Whisper encurtou, partiu ou esticou a palavra, e o corte comeu parte da fala.
const som = (dura, ...vozes) => Array.from({ length: Math.round(dura * 100) }, (_, k) => (vozes.some(([a, b]) => k >= a * 100 && k < b * 100) ? 70 : 6))
const umArquivo = (roteiro, palavras, nivel) => cortarConjunto(roteiro.split(' '), [{ palavras: palavras.map(([p, i, f]) => ({ p, i, f })), duracao: nivel.length / 100, nivel, limiar: 51 }])
const toca = (r, de, ate) => r.pedacos.some((p) => p.de <= de + 0.011 && p.ate >= ate - 0.011)

test('número que o Whisper encurtou fica inteiro ("1986" não vira "oitenta e")', () => {
  // A voz vai até 2,30, com uma consoante muda no caminho; o Whisper parou em 1,80. A frase seguinte começa em 2,80.
  const nivel = som(4, [0.5, 1.9], [1.96, 2.3], [2.8, 3.5])
  const r = umArquivo('Chegou em 1986. Foi ali.', [['Chegou', 0.5, 0.9], ['em', 0.9, 1.1], ['1986.', 1.1, 1.8], ['Foi', 2.6, 3.1], ['ali.', 3.1, 3.5]], nivel)
  assert.ok(toca(r, 1.1, 2.3), JSON.stringify(r.pedacos))
})

test('nome que o Whisper partiu em dois no fim da frase fica inteiro', () => {
  const nivel = som(4, [0.5, 1.8], [2.6, 3.5])
  const r = umArquivo('Esse é o Hungaroring. Uma pista.', [['Esse', 0.5, 0.7], ['é', 0.7, 0.8], ['o', 0.8, 0.9], ['Húngaro', 0.9, 1.4], ['Ring,', 1.4, 1.8], ['uma', 2.6, 3], ['pista.', 3, 3.5]], nivel)
  assert.ok(toca(r, 0.9, 1.8), JSON.stringify(r.pedacos))
  assert.deepEqual(r.frases[0].tomadas[0].palavras[3], [3, 4])
})

test('palavrinha dita antes de uma pausa não é tomada por resto da anterior', () => {
  // "O" soa de 1,80 a 2,10, vem do silêncio e é seguido de uma pausa: o Whisper lhe deu até 2,42.
  const nivel = som(4, [0.5, 1.3], [1.8, 2.1], [2.42, 3.4])
  const r = umArquivo('Acabou assim. O traçado atual.', [['Acabou', 0.5, 0.9], ['assim.', 0.9, 1.3], ['O', 1.82, 2.42], ['traçado', 2.42, 2.9], ['atual.', 2.9, 3.4]], nivel)
  assert.ok(toca(r, 1.8, 3.4), JSON.stringify(r.pedacos))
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
