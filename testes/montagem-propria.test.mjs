// Montagem própria do canal: o núcleo chama o Diretor, a conferência e o render do módulo, sem saber o que há dentro.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gerarRascunho, verRascunho } from '@studio/edicao'
import { guardarAjuste, produzirPropria } from '../nucleo/edicao/propria.mjs'

async function ambiente(t) {
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-mp-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  const video = join(pasta, 'c', 'dados', 'videos', 'v')
  await mkdir(join(video, 'roteiro'), { recursive: true })
  await writeFile(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["vertical"]\nfps = 60\n\n[montagem.vertical]\nmodulo = "m.mjs"\n')
  await writeFile(join(pasta, 'c', 'm.mjs'), '')
  await writeFile(join(video, 'video.json'), JSON.stringify({ titulo: 'v', formato: 'vertical', criado: '2026-01-01', atual: 1, alcancado: 1 }))
  await writeFile(join(video, 'roteiro', 'roteiro.md'), 'Uma frase qualquer para o vídeo.\n')
  const registro = { pedidos: [], erros: [['SEM_SOMBRA x'], [], []] }
  const mod = {
    preparar: async () => ({ codigo: join(pasta, 'codigo'), carimbo: 'a', duracao: 10 }),
    contexto: async () => 'regras',
    instrucoes: (p) => `${p.motivo}|${p.erro ?? ''}|${(p.ajustes ?? []).join(';')}`,
    conferir: async () => ({ marcas: ['1'], erros: registro.erros.shift() ?? [], folhas: [] }),
    renderizar: async () => { const f = join(pasta, 'final.mp4'); await writeFile(f, 'mp4'); return f },
  }
  const rodar = (extra = {}) => produzirPropria({ id: 'c', formato: 'vertical', video: 'v', pasta, mod, meios: { audio: async () => 'a.flac', pedir: async (p) => { registro.pedidos.push(p) }, volume: async (de, dir) => { await copyFile(de, join(dir, 'rascunho.mp4')); return null } }, ...extra })
  return { pasta, video, registro, rodar }
}

test('o Diretor escreve, corrige o que a conferência achou e revê; depois só volta quando há pedido', async (t) => {
  const { pasta, video, registro, rodar } = await ambiente(t)
  await rodar()
  assert.deepEqual(registro.pedidos.map((p) => p.split('|')[0]), ['primeira', 'primeira', 'revisao'])
  assert.match(registro.pedidos[1], /SEM_SOMBRA/)
  let r = await verRascunho('c', 'vertical', 'v', pasta)
  assert.equal(r.propria, true)
  assert.equal(r.pronta, true)
  assert.equal(r.numero, 1)

  await rodar({ semClaude: true })
  assert.equal(registro.pedidos.length, 3)

  await guardarAjuste('c', 'v', pasta, 'aumente o número da tela')
  await rodar()
  assert.match(registro.pedidos[3], /^ajuste\|\|aumente o número/)
  r = await verRascunho('c', 'vertical', 'v', pasta)
  assert.equal(r.ajustes[0].feito, true)
  assert.equal(await readFile(join(video, 'edicao', 'rascunho.mp4'), 'utf8'), 'mp4')
})

test('sem o Claude, um vídeo nunca escrito não sai', async (t) => {
  const { pasta, registro, rodar } = await ambiente(t)
  await rodar({ semClaude: true })
  assert.equal(registro.pedidos.length, 0)
  assert.match((await verRascunho('c', 'vertical', 'v', pasta)).erro, /precisa do Claude/)
})

test('montar um card que ainda não tem a pasta edicao/ não dá ENOENT', async (t) => {
  const { pasta } = await ambiente(t)
  await gerarRascunho('c', 'vertical', 'v', {}, pasta)
  // O módulo vazio falha em segundo plano; espera terminar antes de apagar a pasta.
  let r
  do { await new Promise((ok) => setTimeout(ok, 50)); r = await verRascunho('c', 'vertical', 'v', pasta) } while (r.gerando)
  assert.equal(r.etapa, 'erro')
})
