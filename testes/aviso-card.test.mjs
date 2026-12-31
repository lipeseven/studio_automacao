// O aviso do card acompanha o estado do roteiro.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import '../nucleo/roteiro/index.mjs'
import { listarVideos } from '../nucleo/videos/index.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-aviso-'))
after(() => rmSync(pasta, { recursive: true, force: true }))

test('com roteiro pronto o card não pede para enviar', async () => {
  const card = join(pasta, 'c', 'dados', 'videos', 'v')
  mkdirSync(join(card, 'roteiro'), { recursive: true })
  writeFileSync(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal"]\nfps = 60\n')
  writeFileSync(join(card, 'video.json'), JSON.stringify({ titulo: 'T', formato: 'horizontal', criado: '2026-01-01', atual: 0, alcancado: 0 }))
  const aviso = async (estado) => {
    if (estado) writeFileSync(join(card, 'roteiro', 'estado.json'), JSON.stringify(estado))
    return (await listarVideos('c', 'horizontal', pasta))[0].passos[0].acao
  }
  assert.equal(await aviso(), 'Envie ou gere o roteiro')
  assert.equal(await aviso({ etapa: 'conferido' }), 'Aprove o roteiro')
  assert.equal(await aviso({ etapa: 'revisao' }), 'Decida os pontos da conferência')
  assert.equal(await aviso({ etapa: 'aprovado' }), 'Aprove a capa')
})
