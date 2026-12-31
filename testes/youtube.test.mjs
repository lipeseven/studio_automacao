// Para o YouTube: capítulos pelo tamanho dos blocos, hashtags limpas, textos do Sonnet (de mentira) e o final com o nome do card.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { arquivoFinal, arrumarHashtags, arrumarTags, capitulosDoVideo, marcaDeTempo } from '../nucleo/publicacao/youtube.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-yt-'))
after(() => rmSync(pasta, { recursive: true, force: true }))

test('cada capítulo começa onde o bloco anterior termina, sem o epíteto', async () => {
  for (const [nome, titulo] of [['cap-01', 'Pantheon, o Aspecto da Guerra'], ['cap-02', 'Taric'], ['cap-10', 'Soraka']]) {
    mkdirSync(join(pasta, nome), { recursive: true })
    writeFileSync(join(pasta, nome, 'linha.json'), JSON.stringify({ titulo }))
    mkdirSync(join(pasta, 'blocos'), { recursive: true })
    writeFileSync(join(pasta, 'blocos', `${nome}.mp4`), 'x')
  }
  const lista = await capitulosDoVideo(pasta, async () => 172.4)
  assert.deepEqual(lista.map((c) => `${c.tempo} ${c.nome}`), ['00:00 Pantheon', '02:52 Taric', '05:44 Soraka'])
  writeFileSync(join(pasta, 'encerramento.json'), '{}')
  assert.equal((await capitulosDoVideo(pasta, async () => 172.4)).at(-1).tempo + ' Agradecimentos', '08:37 Agradecimentos')
  assert.equal(marcaDeTempo(3725), '1:02:05')
  assert.deepEqual(arrumarHashtags(['#Aurelion Sol', 'LoL', '#lol', '#']), ['#AurelionSol', '#LoL'])
  assert.deepEqual(arrumarTags(['lore de lol', '#Lore de LoL', 'Targon, monte']), ['lore de lol', 'Targon monte'])
  assert.ok(arrumarTags(Array.from({ length: 80 }, (_, i) => `campeão ${i}`)).map((t) => `"${t}"`).join(',').length <= 500)
})

test('o vídeo final ganha o nome do card sem ocupar disco de novo', async () => {
  const canais = join(pasta, 'canais')
  const card = join(canais, 'c', 'dados', 'videos', 'v')
  mkdirSync(join(card, 'edicao'), { recursive: true })
  writeFileSync(join(canais, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal"]\nfps = 60\n')
  writeFileSync(join(card, 'video.json'), JSON.stringify({ titulo: 'Os Aspectos: quem são? (parte 1)', formato: 'horizontal', criado: '2026-01-01', atual: 6, alcancado: 6 }))
  writeFileSync(join(card, 'edicao', 'rascunho.mp4'), 'final')
  mkdirSync(join(card, 'capa'))
  await sharp({ create: { width: 16, height: 9, channels: 3, background: '#123456' } }).png().toFile(join(card, 'capa', 'capa.png'))
  const arq = await arquivoFinal('c', 'horizontal', 'v', canais)
  assert.ok(existsSync(arq.replace(/\.mp4$/, ' - capa.jpg')))
  assert.equal(basename(arq), 'Os Aspectos quem são (parte 1).mp4')
  assert.equal(readFileSync(arq, 'utf8'), 'final')
})
