// Testes do acervo e da troca de imagem nas cenas, em pasta temporária: sem Claude e sem render. Rodar: npm run teste
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { editarItem, estadoDoAcervo, retomarAcervos, temTransparencia } from '@studio/acervo'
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

test('acervo: a figura de fundo vazado e a mesma com fundo cheio são duas imagens, até para item indexado antes', async () => {
  const bola = Buffer.from('<svg width="400" height="300"><rect width="180" height="300" fill="#c33"/><circle cx="300" cy="90" r="70" fill="#3c6"/></svg>')
  const base = { create: { width: 400, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }
  const por = async (nome, imagem) => { const arq = join(enviados, nome); await imagem.toFile(arq); utimesSync(arq, new Date(0), new Date(0)); return arq }
  const vazada = await por('vazada.png', sharp(base).composite([{ input: bola }]).png())
  await indexarAte(() => indice().some((i) => i.nome === 'vazada'))
  assert.equal(indice().find((i) => i.nome === 'vazada').alfa, true)
  // como no índice de antes, sem a anotação
  const antigo = ler(join(acervo, '.indice.json'))
  for (const i of antigo.itens) delete i.alfa
  json(join(acervo, '.indice.json'), antigo)
  const cheia = await por('cheia.png', sharp(await sharp(base).composite([{ input: bola }]).png().toBuffer()).flatten({ background: '#000' }).resize(800, 600).png())
  await indexarAte(() => indice().some((i) => i.nome === 'cheia'))
  assert.ok(existsSync(vazada) && existsSync(cheia))
  assert.deepEqual([await temTransparencia(vazada), await temTransparencia(cheia)], [true, false])
  const opaca = join(pasta, 'opaca.png') // tem canal alfa, mas não deixa ver nada atrás
  await sharp({ create: { width: 10, height: 10, channels: 4, background: '#fff' } }).png().toFile(opaca)
  assert.equal(await temTransparencia(opaca), false)
})

test('acervo: a pasta de modelos 3D do canal não é indexada', async () => {
  writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n[direcao.horizontal]\nmodelos3d="modelos3d"\n')
  const por = async (rel, cor) => {
    const arq = join(acervo, rel)
    mkdirSync(join(arq, '..'), { recursive: true })
    await sharp({ create: { width: 120, height: 90, channels: 3, background: cor } }).png().toFile(arq)
    utimesSync(arq, new Date(0), new Date(0))
  }
  await por('modelos3d/pistas/mod/textura.png', '#0f0')
  await por('enviados/modelos3d/foto.png', '#00f') // só a pasta declarada fica de fora, não qualquer uma com o mesmo nome
  await indexarAte(() => indice().some((i) => i.arquivo === 'enviados/modelos3d/foto.png'))
  assert.ok(!indice().some((i) => i.arquivo.startsWith('modelos3d/')))
  assert.ok(existsSync(join(acervo, 'modelos3d/pistas/mod/textura.png')), 'o arquivo do modelo tem de continuar no disco')
})

test('imagem já lida pelo sharp pode ser apagada: a repetida não fica presa no disco', async () => {
  const { temTransparencia } = await import('../nucleo/acervo/midia.mjs')
  const { default: sharp } = await import('sharp')
  const { rm, mkdtemp } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-trava-'))
  const arq = join(pasta, 'a.webp')
  await sharp({ create: { width: 64, height: 64, channels: 3, background: '#f00' } }).webp().toFile(arq)
  await temTransparencia(arq)
  await rm(arq)
  await rm(pasta, { recursive: true, force: true })
})
