// Testes do núcleo em pasta temporária: não tocam nos vídeos reais, não chamam o Claude e não renderizam. Rodar: npm run teste
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { criarTranca, gravarJson, lerJson, sha } from '@studio/base'
import { argumentos, lerResultado } from '@studio/claude'
import { manterEscolhas, verDirecao } from '@studio/direcao'
import { codigoQueDesenha, desfazerPecaEmObra, falhaDaMaquina } from '@studio/edicao'
import { travaAbandonada } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { aoEntrarNoPasso, avancarVideo, excluirVideo, limparRodando, marcarRodando, travarVideo } from '@studio/videos'
import { caminhoDoAudio, verVoz } from '@studio/voz'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-teste-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))

mkdirSync(join(pasta, 'x'), { recursive: true })
writeFileSync(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n[voz]\nmotor="fish"\nmodelo="m"\nvoz="z"\n')
const A = ['Zoe', 'texto da zoe aqui.'], B = ['Viktor', 'texto do viktor aqui.']
const hashDaVoz = ([t, p]) => sha(`fish|m|z|${[`${t}.`, p].join('\n\n')}`)

function criarVideo(id, dados, capitulos = [A, B]) {
  const dir = join(pasta, 'x', 'dados', 'videos', id)
  for (const d of ['roteiro', 'voz', 'direcao/alinhamento', 'edicao/cap-01']) mkdirSync(join(dir, d), { recursive: true })
  json(join(dir, 'video.json'), { titulo: id, formato: 'horizontal', criado: '2026-01-01', ...dados })
  writeFileSync(join(dir, 'roteiro/roteiro.md'), capitulos.map((c) => c.join('\n\n')).join('\n\n') + '\n')
  writeFileSync(join(dir, 'voz/cap-01.flac'), 'A')
  writeFileSync(join(dir, 'voz/cap-02.flac'), 'B')
  json(join(dir, 'voz/voz.json'), { capitulos: [A, B].map((c, n) => ({ n, hash: hashDaVoz(c), arquivo: `cap-0${n + 1}.flac`, duracao: 1 })) })
  return dir
}
const alvo = (id) => ['x', 'horizontal', id]

test('voz: capítulos trocados de ordem continuam com o próprio áudio', async () => {
  criarVideo('troca', { atual: 2, alcancado: 2 }, [B, A])
  assert.equal((await verVoz(...alvo('troca'), pasta)).pronta, true)
  assert.match(await caminhoDoAudio('x', 'troca', 0, pasta), /cap-02\.flac$/) // Viktor
  assert.match(await caminhoDoAudio('x', 'troca', 1, pasta), /cap-01\.flac$/) // Zoe
})

test('direção: de outra voz é desatualizada; da mesma voz vale, mesmo com prompt antigo', async () => {
  const dir = criarVideo('direcao', { atual: 2, alcancado: 2 })
  const guardar = (hashes) => json(join(dir, 'direcao/direcao.json'), { capitulos: hashes.map((hash, n) => ({ n, titulo: 't', hash, takes: [] })) })
  guardar(['velho', 'velho'])
  let d = await verDirecao(...alvo('direcao'), pasta)
  assert.deepEqual([d.pronta, d.desatualizada], [false, true])
  guardar([A, B].map((c) => sha(`${hashDaVoz(c)}|1`)))
  d = await verDirecao(...alvo('direcao'), pasta)
  assert.deepEqual([d.pronta, d.desatualizada], [true, false])
})

test('direção: escolha feita à mão enquanto o Diretor trabalhava não se perde', () => {
  const take = (o) => ({ id: 't1', texto: 'frase', situacao: 'validado', item: 'auto', ...o })
  const manual = take({ item: 'dele', manual: true })
  const igual = [{ n: 0, hash: 'h', titulo: 'a', takes: [take()] }]
  manterEscolhas(igual, [{ n: 0, hash: 'h', titulo: 'a', takes: [manual] }])
  assert.equal(igual[0].takes[0].item, 'dele')
  const refeito = [{ n: 0, hash: 'novo', titulo: 'a', takes: [take({ id: 't9' }), take({ id: 't1', texto: 'outra' })] }]
  manterEscolhas(refeito, [{ n: 0, hash: 'h', titulo: 'a', takes: [manual] }], new Set([0]))
  assert.deepEqual(refeito[0].takes.map((t) => t.item), ['dele', 'auto'])
})

test('travado: o próximo passo espera e começa ao destravar, uma vez só', async () => {
  let vezes = 0
  aoEntrarNoPasso('rascunho', () => { vezes++ })
  criarVideo('travado', { atual: 1, alcancado: 1, travado: true })
  await avancarVideo(...alvo('travado'), 'voz-guia', pasta)
  assert.equal(vezes, 0)
  await travarVideo(...alvo('travado'), false, pasta)
  assert.equal(vezes, 1)
  await travarVideo(...alvo('travado'), true, pasta)
  await travarVideo(...alvo('travado'), false, pasta)
  assert.equal(vezes, 1)
})

test('excluir: recusa enquanto há trabalho rodando', async () => {
  const dir = criarVideo('ocupado', { atual: 1, alcancado: 1 })
  marcarRodando('x', 'ocupado', 'voz-guia', 'Gerando')
  await assert.rejects(excluirVideo(...alvo('ocupado'), pasta), /trabalho rodando/)
  assert.ok(existsSync(dir))
  limparRodando('x', 'ocupado', 'voz-guia')
})

test('fila: trava vazia, de processo morto ou sem renovação é abandonada', async () => {
  const arq = join(pasta, 'fila.lock')
  const caso = async (texto, idadeS) => {
    writeFileSync(arq, texto)
    const d = new Date(Date.now() - idadeS * 1000)
    utimesSync(arq, d, d)
    return travaAbandonada(arq)
  }
  assert.equal(await caso('', 1), false)
  assert.equal(await caso('', 30), true)
  assert.equal(await caso('99999999 vivo', 1), true)
  assert.equal(await caso(`${process.ppid} vivo`, 5), false)
  assert.equal(await caso(`${process.ppid} vivo`, 90), true)
  assert.equal(await caso(String(process.ppid), 90), false) // Oficina antiga, sem renovação
})

test('json: gravações ao mesmo tempo não se estragam, e arquivo estragado fica guardado', async () => {
  const arq = join(pasta, 'a.json')
  await Promise.all(Array.from({ length: 20 }, (_, n) => gravarJson(arq, { n })))
  assert.equal(typeof (await lerJson(arq, null)).n, 'number')
  assert.equal(readdirSync(pasta).filter((f) => f.endsWith('.novo')).length, 0)
  writeFileSync(arq, '{ pela metade')
  assert.equal(await lerJson(arq, 'padrao'), 'padrao')
  assert.equal(readFileSync(`${arq}.estragado`, 'utf8'), '{ pela metade')
  assert.equal(await lerJson(join(pasta, 'nao-existe.json'), 7), 7)
})

test('tranca: uma tarefa por vez, e erro de uma não prende a próxima', async () => {
  const comTranca = criarTranca()
  const ordem = []
  const lenta = comTranca('k', async () => { await new Promise((ok) => setTimeout(ok, 30)); ordem.push(1); throw new Error('x') }).catch(() => {})
  await comTranca('k', async () => ordem.push(2))
  await lenta
  assert.deepEqual(ordem, [1, 2])
})

test('claude: a chamada sai isolada, e erro do CLI vira erro', () => {
  const a = argumentos({ modelo: 'opus', esforco: 'low', ferramentas: ['Read', 'Write'], escrever: ['x'] })
  assert.equal(a[a.indexOf('--setting-sources') + 1], '')
  for (const f of ['--strict-mcp-config', '--disable-slash-commands']) assert.ok(a.includes(f))
  assert.ok(!a.includes('--bare'))
  assert.equal(lerResultado(JSON.stringify({ type: 'result', is_error: false, result: 'oi' })).result, 'oi')
})

test('render: falha da máquina não vira pedido ao Claude; erro da peça vira', () => {
  for (const t of ['Target closed', 'JavaScript heap out of memory', 'ENOSPC: no space left', 'a cena passou de 300 s']) assert.ok(falhaDaMaquina(t), t)
  for (const t of ["Cannot read properties of undefined (reading 'map')", 'tempo is not defined', 'Could not resolve "../x"']) assert.ok(!falhaDaMaquina(t), t)
})

test('render: mexer na peça comum entra no código que desenha a cena', async () => {
  const p = join(pasta, 'pecas')
  mkdirSync(join(p, '_comum'), { recursive: true }); mkdirSync(join(p, 'a'), { recursive: true })
  writeFileSync(join(p, '_comum', 'Risco.tsx'), 'export const R = 1')
  writeFileSync(join(p, 'a', 'peca.tsx'), "import { R } from '../_comum/Risco'\nimport { z } from 'remotion'\n")
  assert.deepEqual([...(await codigoQueDesenha(join(p, 'a', 'peca.tsx'))).keys()].map((k) => k.split(/[\\/]/).pop()), ['peca.tsx', 'Risco.tsx'])
})

test('peça em obra: queda no meio devolve a cena e o estado', async () => {
  const dir = join(criarVideo('obra', { atual: 2, alcancado: 2 }), 'edicao')
  mkdirSync(join(pasta, 'x', 'src', 'pecas', 'nova-peca'), { recursive: true })
  json(join(dir, 'cap-01/linha.json'), { cenas: ['mexida'] })
  json(join(dir, 'peca-em-obra.json'), { cap: 0, pecaId: 'nova-peca', estadoAntes: { etapa: 'pronta' }, linha: { cenas: ['original'] } })
  assert.equal(await desfazerPecaEmObra('x', 'obra', pasta), true)
  assert.deepEqual((await lerJson(join(dir, 'cap-01/linha.json'))).cenas, ['original'])
  assert.equal((await lerJson(join(dir, 'estado.json'))).etapa, 'pronta')
  assert.ok(!existsSync(join(pasta, 'x', 'src', 'pecas', 'nova-peca')))
  assert.equal(await desfazerPecaEmObra('x', 'obra', pasta), false)
})

test('memória: espera liberar, e desiste no prazo sem travar', async () => {
  let n = 0
  assert.equal(await esperarMemoria(null, { ler: async () => ({ ram: n++ ? 50 : 99, placa: 4000 }), pausaMs: 5 }), true)
  assert.equal(await esperarMemoria(null, { ler: async () => ({ ram: 50, placa: 100 }), pausaMs: 5, prazoS: 0.02 }), false)
  assert.equal(await esperarMemoria(null, { ler: async () => ({ ram: 50, placa: NaN }), pausaMs: 5 }), true)
})
