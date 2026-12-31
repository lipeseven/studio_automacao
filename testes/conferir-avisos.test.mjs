// Botão do canal no aviso "Falta no canal": contrato do núcleo e as respostas da pista no F1 vertical. Pasta temporária, sem Claude.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { conferirAvisosDoCanal, rotuloDaConferencia } from '@studio/edicao/propria'
import { avaliarAvisos, verVideo } from '@studio/videos'
import { avisos, conferirAvisos, pistaDe } from '../canais/f1/vertical/montagem.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-conferir-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const por = (arq, texto = 'x') => { mkdirSync(dirname(arq), { recursive: true }); writeFileSync(arq, texto) }
const canal = (id, modulo) => {
  por(join(pasta, id, 'canal.toml'), 'nome="C"\nformatos=["horizontal"]\nfps=60\n[montagem.horizontal]\nmodulo="montagem.mjs"\n')
  por(join(pasta, id, 'montagem.mjs'), modulo)
  const dir = join(pasta, id, 'dados/videos/v')
  por(join(dir, 'video.json'), JSON.stringify({ titulo: 'Spa', formato: 'horizontal', criado: '2026-01-01', atual: 0, alcancado: 0 }))
  por(join(dir, 'roteiro/roteiro.md'), 'texto\n')
  por(join(dir, 'roteiro/briefing.md'), 'resumo')
}

test('o clique responde, entra na Atividade e tira o aviso resolvido', async () => {
  canal('a', `
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const tem = () => existsSync(fileURLToPath(new URL('pista', import.meta.url)))
export const avisos = () => (tem() ? [] : ['Falta a pista'])
export const CONFERIR_AVISOS = 'Pista no acervo'
export const conferirAvisos = ({ titulo, briefing }) => ({ ok: tem(), texto: (tem() ? 'Tudo pronto: ' : 'Falta: ') + titulo + ' ' + briefing })
`)
  assert.equal(await rotuloDaConferencia('a', 'horizontal', pasta), 'Pista no acervo')
  await avaliarAvisos('a', 'horizontal', 'v', pasta)
  assert.deepEqual(await conferirAvisosDoCanal('a', 'horizontal', 'v', pasta), { ok: false, texto: 'Falta: Spa resumo' })
  let v = await verVideo('a', 'horizontal', 'v', pasta)
  assert.deepEqual(v.avisos, ['Falta a pista'])
  assert.equal(v.atividade[0].texto, 'Pista no acervo: Falta: Spa resumo')
  por(join(pasta, 'a/pista'))
  assert.equal((await conferirAvisosDoCanal('a', 'horizontal', 'v', pasta)).ok, true)
  v = await verVideo('a', 'horizontal', 'v', pasta)
  assert.equal(v.avisos, undefined)
  assert.equal(v.atividade[0].tipo, 'ok')
})

test('canal sem os exports não ganha botão', async () => {
  canal('b', 'export const avisos = () => ["Falta algo"]\n')
  assert.equal(await rotuloDaConferencia('b', 'horizontal', pasta), '')
  await assert.rejects(conferirAvisosDoCanal('b', 'horizontal', 'v', pasta), /não tem o que conferir/)
})

test('F1 vertical: sem mod, compactado, incompleto, completo, com malhas e pronta', async () => {
  const acervo = join(pasta, 'acervo')
  const preparadas = join(pasta, 'preparadas')
  const malhas = join(preparadas, 'hungaroring')
  const dados = { titulo: 'Labirinto', briefing: 'EXPLICANDO F1\nSÉRIE: POR DENTRO DAS PISTAS\nHUNGRIA — HUNGARORING\n\n\n\n\n\nMonza é outra pista', acervo, preparadas }
  const espera = async (re, { ok = false, preparar } = {}) => {
    const r = await conferirAvisos(dados)
    assert.match(r.texto, re)
    assert.equal(r.ok, ok)
    assert.equal(r.preparar?.chave, preparar)
    assert.ok(r.texto.length < 390, r.texto)
    assert.equal(avisos(dados).length, ok ? 0 : 1)
  }

  assert.match(avisos(dados)[0], /Hungaroring.*acervo\/modelos3d\/pistas\/hungaroring\/ \(se já está lá.*aperte "Pista no acervo"/)
  await espera(/Não há mod da pista Hungaroring.*pistas\/hungaroring\//)
  por(join(acervo, 'hungaroring/source/hungaroring.glb'))
  await espera(/Não há mod/)
  por(join(acervo, 'hungaroring/mod.zip'))
  await espera(/compactado \(mod\.zip\)/)
  rmSync(join(acervo, 'hungaroring/mod.zip'))
  por(join(acervo, 'hungaroring/fn_hungaroring/fn_hungaroring.kn5'))
  por(join(acervo, 'hungaroring/fn_hungaroring/ai/fast_lane.ai'), '')
  await espera(/incompleto: falta a linha do carro/)
  por(join(acervo, 'hungaroring/fn_hungaroring/ai/fast_lane.ai'))
  await espera(/completo no acervo \(hungaroring\/fn_hungaroring\).*Comecei a preparar.*não são alterados/, { preparar: 'hungaroring' })
  por(join(malhas, 'circuito.bin')); por(join(malhas, 'circuito.json'))
  await espera(/malhas da pista Hungaroring já existem/, { preparar: 'hungaroring' })
  por(join(malhas, 'contorno.json')); por(join(malhas, 'pista.json'), JSON.stringify({ nome: 'Hungaroring', pista: 'hungaroring' }))
  await espera(/Hungaroring está pronta/, { ok: true })
  assert.match((await conferirAvisos({ titulo: 'Curvas', briefing: '', acervo, preparadas })).texto, /Não reconheci a pista/)
})

test('a pista do título vence a mais citada, e pista não preparada nunca vira outra', () => {
  const lista = [{ nome: 'Monza', pista: 'monza' }, { nome: 'Suzuka', pista: 'suzuka' }]
  const de = (...a) => pistaDe(...a, lista)?.nome
  assert.equal(de('Suzuka por dentro', 'Monza, Monza e Monza', ''), 'Suzuka')
  assert.equal(de('Spa por dentro', 'Monza, Monza e Monza', ''), undefined)
  assert.equal(de('Aerodinâmica', 'Em Monza, em Suzuka e de novo em Suzuka', ''), 'Suzuka')
  assert.equal(de('Aerodinâmica', 'Só uma vez em Monza', ''), undefined)
})
