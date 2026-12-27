// Corte no vídeo de uma cena: onde cada pedaço entra, o que é gravado e o que é recusado. Pasta temporária, sem render.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { editarCena } from '@studio/edicao'
import { emQuadros } from '../motores/remotion/base/trechos.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-trechos-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }

test('os pedaços entram em sequência, sem buraco, e o último segue até o fim', () => {
  assert.deepEqual(emQuadros([{ de: 81, ate: 84 }, { de: 130, ate: 131 }], 60), [{ de: 0, quadros: 180, antes: 4860 }, { de: 180, quadros: undefined, antes: 7800 }])
  const muitos = emQuadros([1, 2, 3, 4].map((n) => ({ de: n * 10, ate: n * 10 + 0.333 })), 60)
  muitos.slice(1).forEach((t, i) => assert.equal(muitos[i].de + muitos[i].quadros, t.de))
})

test('a cena guarda o corte pelo arquivo; um trecho só volta a ser o início', async () => {
  const arq = 'vid/000000000000.mp4'
  grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
  const video = join(pasta, 'x', 'dados', 'videos', 'v')
  grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
  const linha = join(video, 'edicao', 'cap-01', 'linha.json')
  grava(linha, { titulo: 'C', duracao: 5, cenas: [{ id: 'a', peca: 'video', inicio: 0, fim: 5, camada: 0, props: { video: arq, videoInicio: 0 } }] })
  const salvar = (lista) => editarCena('x', 'horizontal', 'v', 0, 'a', { inicios: { video: lista[0].de }, trechos: { video: lista } }, pasta)
  const cena = () => JSON.parse(readFileSync(linha, 'utf8')).cenas[0]
  await salvar([{ de: 81, ate: 84 }, { de: 130, ate: 133 }])
  assert.deepEqual(cena().trechos, { [arq]: [{ de: 81, ate: 84 }, { de: 130, ate: 133 }] })
  assert.equal(cena().props.videoInicio, 81)
  await assert.rejects(salvar([{ de: 5, ate: 5 }, { de: 1, ate: 2 }]), /inválido/)
  await salvar([{ de: 7, ate: 9 }])
  assert.equal(cena().trechos, undefined)
  assert.equal(cena().inicios[arq], 7)
})
