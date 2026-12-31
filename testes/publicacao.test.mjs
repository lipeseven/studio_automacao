// Publicação em pasta temporária, com um Claude falso: nada aqui toca nos vídeos reais.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, openSync, closeSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { registrarEntrega } from '@studio/edicao'
import { capaDoPublicado, lerRegras, listarPublicados, publicarVideo, relatorioDasAlteracoes, verPublicacao } from '@studio/publicacao'
import { compararLinhas } from '../nucleo/publicacao/comparar.mjs'
import { decidir, listarRegras, propor, regrasConhecidas } from '@studio/regras'
import { listarVideos, moverVideo } from '@studio/videos'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-publicar-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const canal = join(pasta, 'x')
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'))
const alvo = (id) => ['x', 'horizontal', id]
mkdirSync(canal, { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
writeFileSync(join(canal, 'CLAUDE.md'), 'REGRA DO CANAL')

const peca = (id, dados) => {
  mkdirSync(join(canal, 'src/pecas', id), { recursive: true })
  writeFileSync(join(canal, 'src/pecas', id, 'peca.tsx'), 'export default () => null')
  json(join(canal, 'src/pecas', id, 'peca.json'), { id, nome: id, ...dados })
}
const cena = (props) => ({ id: 'c01', inicio: 0, fim: 2, camada: 0, palavras: [0, 1], peca: 'nova', props })
async function criarVideo(id, { mudou = true, atual = 6 } = {}) {
  const dir = join(canal, 'dados/videos', id)
  for (const d of ['roteiro', 'capa', 'direcao/alinhamento', 'edicao/cap-01']) mkdirSync(join(dir, d), { recursive: true })
  json(join(dir, 'video.json'), { titulo: `Vídeo ${id}`, formato: 'horizontal', criado: '2026-01-01', atual, alcancado: 6 })
  writeFileSync(join(dir, 'roteiro/roteiro.md'), 'Zoe\n\nolá mundo\n')
  json(join(dir, 'capa/capa.json'), { itens: [] })
  writeFileSync(join(dir, 'capa/capa.png'), 'PNG')
  json(join(dir, 'direcao/direcao.json'), { capitulos: [{ n: 0, titulo: 'Zoe', takes: [{ id: 't1', inicio: 0, fim: 2, texto: 'olá mundo', intencao: 'abrir', item: null, situacao: 'nao_encontrado' }] }] })
  json(join(dir, 'direcao/alinhamento/cap-01.json'), { palavras: [{ p: 'olá', i: 0, f: 1 }, { p: 'mundo', i: 1, f: 2 }] })
  const linha = (cor) => ({ titulo: 'Zoe', duracao: 2, cenas: [cena({ cor })] })
  await registrarEntrega(join(dir, 'edicao'), 0, linha('azul'))
  json(join(dir, 'edicao/cap-01/linha.json'), linha(mudou ? 'vermelho' : 'azul'))
  mkdirSync(join(dir, 'edicao/renderizado'), { recursive: true })
  json(join(dir, 'edicao/renderizado/cap-01.som.json'), { assinatura: 'x', som: {}, usados: [{ id: 'a', nome: 'Motor', autor: 'Ana', fonte: 'Freesound', link: 'https://freesound.org/s/1/', licenca: 'CC BY 4.0' }, { id: 'b', nome: 'Golpe', autor: 'Beto', link: 'https://freesound.org/s/2/', licenca: 'CC0 1.0' }] })
  return dir
}
const terminar = async (id) => {
  for (let n = 0; n < 400; n++) {
    const p = await verPublicacao(...alvo(id), pasta)
    if (p.estado !== 'rodando') return p
    await new Promise((ok) => setTimeout(ok, 50))
  }
  throw new Error('a publicação não terminou')
}

test('publicação: aprende, guarda, promove e só então apaga a pasta', async () => {
  const dir = await criarVideo('inteiro')
  peca('nova', { estado: 'candidata', origem: { video: 'inteiro' } })
  peca('sobra', { estado: 'candidata', origem: { video: 'inteiro' } })
  let recebido = null
  const pedir = async (pedido, opcoes) => {
    recebido = { pedido, ...opcoes }
    assert.ok(existsSync(join(dir, 'roteiro/roteiro.md')))
    return '{"regras":[{"tipo":"criar","regra":"Usar vermelho nos destaques","motivo":"ele trocou o azul"}]}'
  }
  await publicarVideo(...alvo('inteiro'), pasta, { pedir })
  const fim = await terminar('inteiro')
  assert.deepEqual([fim.estado, fim.regras, fim.pecas], ['publicado', 1, 1])
  assert.match(recebido.pedido, /cor: de azul para vermelho/)
  assert.match(recebido.contexto, /REGRA DO CANAL/)
  assert.equal(existsSync(dir), false)
  assert.equal(ler(join(canal, 'src/pecas/nova/peca.json')).estado, 'disponivel')
  assert.equal(existsSync(join(canal, 'src/pecas/sobra')), false)
  const resumo = ler(join(canal, 'dados/publicados/inteiro/resumo.json'))
  assert.equal(resumo.roteiro, 'Zoe\n\nolá mundo\n')
  assert.deepEqual(resumo.pecas, ['nova'])
  assert.equal(resumo.creditosDaDescricao, 'Sons usados neste vídeo:\n"Motor" por Ana (Freesound), CC BY 4.0, editado: https://freesound.org/s/1/')
  assert.equal(fim.creditos, resumo.creditosDaDescricao)
  assert.deepEqual(resumo.sons.map((s) => s.id), ['a', 'b'])
  assert.match(readFileSync(join(canal, 'dados/publicados/inteiro/resumo.md'), 'utf8'), /## Créditos para a descrição do vídeo\n\nSons usados/)
  assert.equal(readFileSync(capaDoPublicado('x', 'inteiro', pasta), 'utf8'), 'PNG')
  assert.deepEqual((await listarPublicados('x', 'horizontal', pasta)).map((v) => [v.titulo, v.capa]), [['Vídeo inteiro', true]])
  assert.equal((await listarRegras('x', 'horizontal', pasta)).pendentes[0].regra, 'Usar vermelho nos destaques')
})

test('publicação: falha em qualquer passo mantém a pasta, e continuar não repete o que já foi feito', async () => {
  const dir = await criarVideo('falha')
  await publicarVideo(...alvo('falha'), pasta, { pedir: async () => { throw new Error('cota esgotada') } })
  let p = await terminar('falha')
  assert.equal(p.estado, 'erro')
  assert.match(p.erro, /cota esgotada/)
  assert.ok(existsSync(join(dir, 'roteiro/roteiro.md')))

  let chamadas = 0
  const pedir = async () => { chamadas++; return '{"regras":[]}' }
  rmSync(join(dir, 'capa/capa.png'))
  await publicarVideo(...alvo('falha'), pasta, { pedir })
  p = await terminar('falha')
  assert.match(p.erro, /capa/)
  assert.deepEqual(p.passos.map((x) => x.estado), ['feito', 'erro', 'parado', 'parado'])
  assert.ok(existsSync(dir))
  assert.equal((await listarPublicados('x', 'horizontal', pasta)).some((v) => v.id === 'falha'), false)

  writeFileSync(join(dir, 'capa/capa.png'), 'PNG')
  await publicarVideo(...alvo('falha'), pasta, { pedir })
  assert.equal((await terminar('falha')).estado, 'publicado')
  assert.equal(chamadas, 1)
  assert.equal(existsSync(dir), false)
})

test('publicação: aprovado como veio não gasta Claude; fora do passo é recusada; arrastar não publica', async () => {
  await criarVideo('igual', { mudou: false })
  await publicarVideo(...alvo('igual'), pasta, { pedir: async () => assert.fail('não devia chamar o Claude') })
  assert.equal((await terminar('igual')).estado, 'publicado')

  const cedo = await criarVideo('cedo', { atual: 2 })
  await assert.rejects(publicarVideo(...alvo('cedo'), pasta), /não chegou na Publicação/)
  await assert.rejects(moverVideo(...alvo('cedo'), 'publicado', pasta), /Vídeo publicado/)
  assert.ok(existsSync(cedo))
  assert.equal((await listarVideos('x', 'horizontal', pasta)).some((v) => v.id === 'cedo'), true)
})

test('publicação: arquivo em uso não deixa a pasta pela metade', { skip: process.platform !== 'win32' }, async () => {
  const dir = await criarVideo('aberto', { mudou: false })
  const f = openSync(join(dir, 'roteiro/roteiro.md'), 'r')
  await publicarVideo(...alvo('aberto'), pasta)
  const p = await terminar('aberto')
  closeSync(f)
  assert.equal(p.estado, 'erro')
  assert.match(p.erro, /em uso/)
  for (const arq of ['roteiro/roteiro.md', 'capa/capa.png', 'edicao/cap-01/linha.json']) assert.ok(existsSync(join(dir, arq)))
  await publicarVideo(...alvo('aberto'), pasta)
  assert.equal((await terminar('aberto')).estado, 'publicado')
})

test('aprendizado: remontagem do Diretor não conta como alteração do Felipe, e a edição anterior dele não se perde', async () => {
  const dir = await criarVideo('remontado')
  const linha = (cor) => ({ titulo: 'Zoe', duracao: 2, cenas: [cena({ cor })] })
  await registrarEntrega(join(dir, 'edicao'), 0, linha('verde'), linha('vermelho'))
  json(join(dir, 'edicao/cap-01/linha.json'), linha('verde'))
  const r = await relatorioDasAlteracoes('x', 'remontado', pasta)
  assert.match(r, /de azul para vermelho/)
  assert.doesNotMatch(r, /verde/)
})

test('aprendizado: voz nova muda os segundos, não a palavra, e não vira alteração', () => {
  const linha = (tempo1, r) => ({ cenas: [{ ...cena({ tempo1 }), fim: tempo1 + 1 }], ancoras: { c01: { inicio: { w: 0, r: 0 }, fim: 'capitulo', props: { tempo1: { w: r, r: 0 } } } } })
  assert.deepEqual(compararLinhas(linha(1, 1), linha(1.4, 1), ['olá', 'mundo']), [])
  assert.match(compararLinhas(linha(1, 1), linha(0, 0), ['olá', 'mundo'])[0].mudou[0], /tempo1: de "mundo" para "olá"/)
})

test('regras: ajustar troca, revogar tira, e a que saiu não volta', async () => {
  const r = ['x', 'horizontal']
  const aprovar = async () => decidir(...r, (await listarRegras(...r, pasta)).pendentes.at(-1).id, true, pasta)
  await propor(...r, { regra: 'Cortes de 4 s', motivo: 'm' }, pasta); await aprovar()
  await propor(...r, { regra: 'Fundo branco', motivo: 'm' }, pasta); await aprovar()
  assert.equal(await propor(...r, { tipo: 'ajustar', de: 'Não existe', regra: 'Outra' }, pasta), false)
  assert.equal(await propor(...r, { tipo: 'ajustar', de: 'Cortes de 4 s', regra: 'Cortes de 3 s', motivo: 'm' }, pasta), true); await aprovar()
  assert.deepEqual((await regrasConhecidas(...r, pasta)).aprovadas, ['Cortes de 3 s', 'Fundo branco'])
  await propor(...r, { tipo: 'revogar', de: 'Fundo branco', motivo: 'm' }, pasta); await aprovar()
  assert.deepEqual((await regrasConhecidas(...r, pasta)).aprovadas, ['Cortes de 3 s'])
  assert.equal(await propor(...r, { regra: 'Fundo branco' }, pasta), false)
  assert.throws(() => lerRegras('não sei'))
})
