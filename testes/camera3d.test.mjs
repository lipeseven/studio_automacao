// Câmera 3D ajustada à mão: o que a cena guarda, o que é recusado e como volta à câmera da peça. Pasta temporária, sem render.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { editarCena } from '@studio/edicao'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-camera-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }

test('a cena guarda só o que saiu do neutro; tudo neutro apaga o ajuste', async () => {
  grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
  const video = join(pasta, 'x', 'dados', 'videos', 'v')
  grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
  const linha = join(video, 'edicao', 'cap-01', 'linha.json')
  grava(linha, { titulo: 'C', duracao: 5, cenas: [{ id: 'a', peca: 'imagem', inicio: 0, fim: 5, camada: 0, props: {} }] })
  const salvar = (camera3d) => editarCena('x', 'horizontal', 'v', 0, 'a', { camera3d }, pasta)
  const cena = () => JSON.parse(readFileSync(linha, 'utf8')).cenas[0]
  await salvar({ giro: -40, altura: 0, zoom: 1.2, x: 0, y: 0 })
  assert.deepEqual(cena().camera3d, { giro: -40, zoom: 1.2 })
  await assert.rejects(salvar({ zoom: 50 }), /inválido/)
  await assert.rejects(salvar({ giro: '10' }), /inválido/)
  await salvar({ giro: 0, altura: 0, zoom: 1, x: 0, y: 0 })
  assert.equal(cena().camera3d, undefined)
})
