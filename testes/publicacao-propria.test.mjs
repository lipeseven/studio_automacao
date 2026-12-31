// Publicação de vídeo com montagem própria: o gancho do canal antes de apagar e o documento de direção de arte. Sem Claude.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { avancarDocumento, decidirDocumento, listarPublicados, publicarVideo, verDocumento, verPublicacao } from '@studio/publicacao'
import { decidir, listarRegras } from '@studio/regras'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-propria-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const canal = join(pasta, 'y')
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
mkdirSync(canal, { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="Y"\nformatos=["horizontal"]\nfps=60\n[montagem.horizontal]\nmodulo="montagem.mjs"\n')
// O gancho falha enquanto existir o arquivo "quebrado" e, quando passa, copia o código do card para a base.
writeFileSync(join(canal, 'montagem.mjs'), `
import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const aqui = fileURLToPath(new URL('.', import.meta.url))
export const DIRECAO = 'arte.md'
export async function contexto() { return 'REGUA DO MODULO' }
export async function aoPublicar({ video, dir, passo }) {
  await passo('Promovendo o código de ' + video)
  if (existsSync(join(aqui, 'quebrado'))) throw new Error('base ocupada')
  copyFileSync(join(dir, 'codigo.txt'), join(aqui, 'base.txt'))
}
`)
const ARTE = '# Arte\n\n- Carro sempre vermelho.\n- Legenda grande e branca.\n'
writeFileSync(join(canal, 'arte.md'), ARTE)

function criarVideo(id) {
  const dir = join(canal, 'dados/videos', id)
  for (const d of ['roteiro', 'capa', 'edicao']) mkdirSync(join(dir, d), { recursive: true })
  json(join(dir, 'video.json'), { titulo: `Vídeo ${id}`, formato: 'horizontal', criado: '2026-01-01', atual: 6, alcancado: 6 })
  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'olá mundo\n')
  json(join(dir, 'capa/capa.json'), { itens: [] })
  writeFileSync(join(dir, 'capa/capa.png'), 'PNG')
  json(join(dir, 'edicao/propria.json'), { carimbo: 'a', duracao: 30 })
  json(join(dir, 'edicao/ajustes.json'), [{ texto: 'carro preto', feito: true }])
  writeFileSync(join(dir, 'codigo.txt'), `codigo de ${id}`)
  return dir
}
const esperar = async (ler, pronto) => {
  for (let n = 0; n < 400; n++) {
    const r = await ler()
    if (pronto(r)) return r
    await new Promise((ok) => setTimeout(ok, 50))
  }
  throw new Error('não terminou')
}
const publicacao = (id) => esperar(() => verPublicacao('y', 'horizontal', id, pasta), (p) => p.estado !== 'rodando')

const pedidos = []
const pedir = async (pedido, opcoes) => {
  pedidos.push({ pedido, ...opcoes })
  if (opcoes.tarefa === 'aprendizado') return '{"regras":[{"tipo":"criar","regra":"Carro sempre preto","motivo":"ele pediu"}]}'
  return `<documento>\n${ARTE.replace('vermelho', 'preto')}</documento>`
}

test('falha no aoPublicar não apaga a pasta; continuando, o gancho roda antes de apagar', async () => {
  const dir = criarVideo('um')
  writeFileSync(join(canal, 'quebrado'), '')
  await publicarVideo('y', 'horizontal', 'um', pasta, { pedir })
  const parou = await publicacao('um')
  assert.equal(parou.estado, 'erro')
  assert.match(parou.erro, /base ocupada/)
  assert.deepEqual(parou.passos.map((p) => `${p.id}:${p.estado}`), ['aprender:feito', 'resumo:feito', 'pecas:feito', 'canal:erro', 'apagar:parado'])
  assert.ok(existsSync(join(dir, 'codigo.txt')))
  assert.match(pedidos[0].contexto, /REGUA DO MODULO/)

  rmSync(join(canal, 'quebrado'))
  await publicarVideo('y', 'horizontal', 'um', pasta, { pedir })
  assert.equal((await publicacao('um')).estado, 'publicado')
  assert.equal(existsSync(dir), false)
  assert.equal(readFileSync(join(canal, 'base.txt'), 'utf8'), 'codigo de um')
  assert.equal(pedidos.length, 1, 'o aprendizado já feito não se repete')
})

test('documento de arte: espera a regra, propõe e só grava o aprovado', async () => {
  const ver = () => verDocumento('y', 'horizontal', pasta)
  await avancarDocumento('y', 'horizontal', pasta, { pedir })
  assert.equal((await ver()).estado, 'esperando')
  assert.equal((await listarPublicados('y', 'horizontal', pasta))[0].documento, 'esperando')

  const [regra] = (await listarRegras('y', 'horizontal', pasta)).pendentes
  await decidir('y', 'horizontal', regra.id, true, pasta)
  await avancarDocumento('y', 'horizontal', pasta, { pedir })
  const doc = await ver()
  assert.equal(doc.estado, 'proposta')
  assert.deepEqual([doc.saiu, doc.entrou], [['- Carro sempre vermelho.'], ['- Carro sempre preto.']])
  assert.match(pedidos.at(-1).pedido, /- Carro sempre preto/)
  assert.equal(readFileSync(join(canal, 'arte.md'), 'utf8'), ARTE)

  await decidirDocumento('y', 'horizontal', true, pasta)
  assert.match(readFileSync(join(canal, 'arte.md'), 'utf8'), /Carro sempre preto/)
  assert.equal((await ver()).estado, '')
})
