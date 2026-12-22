// Testes do acervo e da troca de imagem nas cenas, em pasta temporária: sem Claude e sem render. Rodar: npm run teste
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { editarItem, estadoDoAcervo, retomarAcervos } from '@studio/acervo'
import { aplicarTrocas } from '@studio/edicao'

const sharp = createRequire(new URL('../nucleo/capa/index.mjs', import.meta.url))('sharp')
const pasta = mkdtempSync(join(tmpdir(), 'oficina-acervo-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'))

// ---------------------------------------------------------------- troca de imagem nas cenas
const A = 'img/aaaaaaaaaaaa.jpg', B = 'img/bbbbbbbbbbbb.jpg'
const midias = { bbbbbbbbbbbb: { arquivo: B, tipo: 'imagem' } }

// Todos os trechos usavam A; o trecho `troca` passa a usar B. Devolve as imagens de cada cena depois.
async function trocar(nome, cenas, tempos, troca) {
  const dir = join(pasta, nome)
  mkdirSync(dir, { recursive: true })
  const takes = tempos.map(([inicio, fim], i) => ({ id: `t${i}`, inicio, fim, situacao: 'validado', item: i === troca ? 'bbbbbbbbbbbb' : 'aaaaaaaaaaaa' }))
  json(join(dir, 'linha.json'), { cenas: cenas.map(([inicio, fim, props], i) => ({ id: `c${i}`, peca: 'imagem', inicio, fim, props })) })
  json(join(dir, 'meta.json'), { itens: Object.fromEntries(takes.map((t) => [t.id, 'aaaaaaaaaaaa'])) })
  await aplicarTrocas({ takes }, dir, midias)
  return ler(join(dir, 'linha.json')).cenas.map((c) => Object.values(c.props))
}

test('troca: vale só para o trecho mexido, mesmo com a imagem repetida em outros', async () => {
  const cenas = [[0, 4, { imagem: A }], [4, 8, { imagem: A }], [8, 12, { imagem: A }]]
  assert.deepEqual(await trocar('meio', cenas, [[0, 4], [4, 8], [8, 12]], 1), [[A], [B], [A]])
})

test('troca: com duas fotos na mesma cena, muda só a do trecho', async () => {
  const cenas = [[0, 8, { foto1: A, foto2: A }], [8, 12, { imagem: A }]]
  assert.deepEqual(await trocar('duas', cenas, [[0, 4], [4, 8], [8, 12]], 1), [[A, B], [A]])
})

test('troca: cena vizinha que encosta na borda do trecho não muda', async () => {
  const cenas = [[0, 4.2, { imagem: A }], [4.2, 8, { imagem: A }]]
  assert.deepEqual(await trocar('borda', cenas, [[0, 4], [4, 8]], 1), [[A], [B]])
})

// ---------------------------------------------------------------- renomear no acervo (canal sem vocabulário: não chama o Claude)
const canal = join(pasta, 'x')
const acervo = join(canal, 'acervo')
const enviados = join(acervo, 'enviados')
mkdirSync(enviados, { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')

const indice = () => (existsSync(join(acervo, '.indice.json')) ? ler(join(acervo, '.indice.json')).itens : [])
async function indexarAte(pronto) {
  await retomarAcervos(pasta)
  for (let i = 0; i < 200; i++) {
    const { andamento } = await estadoDoAcervo('x', pasta)
    if (andamento.fase === 'ocioso' && pronto()) return
    await new Promise((ok) => setTimeout(ok, 50))
  }
  assert.fail('o acervo não terminou de indexar')
}
const miniatura = (id) => join(acervo, '.cache', 'min', `${id}.jpg`)

test('acervo: renomear pela tela ou na pasta mantém etiquetas, descrição e miniatura', async () => {
  const foto = join(enviados, 'a.jpg')
  await sharp({ create: { width: 200, height: 100, channels: 3, background: '#a33' } }).jpeg().toFile(foto)
  utimesSync(foto, new Date(0), new Date(0)) // arquivo recém-escrito espera assentar
  await indexarAte(() => indice().length === 1)
  const { id } = indice()[0]
  await editarItem('x', id, { etiquetas: ['minha'], descricao: 'minha descrição' }, pasta)

  // pela tela: muda o arquivo junto, sem mudar a extensão
  const feito = await editarItem('x', id, { nome: 'nome: novo?' }, pasta)
  assert.equal(feito.arquivo, 'enviados/nome novo.jpg')
  assert.ok(existsSync(join(acervo, feito.arquivo)) && !existsSync(foto))
  writeFileSync(join(enviados, 'ocupado.txt.jpg'), 'x')
  await assert.rejects(editarItem('x', id, { nome: 'ocupado.txt' }, pasta), /Já existe/)
  await assert.rejects(editarItem('x', id, { nome: '..' }, pasta), /não serve/)
  rmSync(join(enviados, 'ocupado.txt.jpg'))

  // direto na pasta: a Oficina reconhece que é o mesmo item
  renameSync(join(acervo, feito.arquivo), join(enviados, 'b.jpg'))
  await indexarAte(() => indice()[0]?.arquivo === 'enviados/b.jpg')
  const [item] = indice()
  assert.deepEqual([indice().length, item.id, item.nome, item.etiquetas, item.descricao], [1, id, 'b', ['minha'], 'minha descrição'])
  assert.ok(existsSync(miniatura(id)), 'a miniatura sumiu')
})

test('troca: cena com imagens próprias não vira imagem simples', async () => {
  const dir = join(pasta, 'propria')
  mkdirSync(dir, { recursive: true })
  const outra = 'img/cccccccccccc.jpg'
  json(join(dir, 'linha.json'), { cenas: [{ id: 'c0', peca: 'medidor', inicio: 0, fim: 8, props: { imagem: outra } }] })
  json(join(dir, 'meta.json'), { itens: { t0: 'aaaaaaaaaaaa' } })
  await aplicarTrocas({ takes: [{ id: 't0', inicio: 0, fim: 8, situacao: 'validado', item: 'bbbbbbbbbbbb' }] }, dir, midias)
  assert.deepEqual([ler(join(dir, 'linha.json')).cenas[0].peca, ler(join(dir, 'linha.json')).cenas[0].props.imagem], ['medidor', outra])
  assert.equal(ler(join(dir, 'meta.json')).itens.t0, 'bbbbbbbbbbbb')
})
