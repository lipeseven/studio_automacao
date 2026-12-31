import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { aprovarCapa, cameraDaCapa, editarCapa, editarThumb, ehCatalogo, escolherModelo, esferaDoCapitulo, esperarRenders, motor, palavraDoTitulo, tipoDaCapa, verCapa } from '../nucleo/capa/index.mjs'
import { criarVideo } from '../nucleo/videos/index.mjs'

const TOML = `nome = "X"
formatos = [ "horizontal", "vertical" ]
fps = 60
[capa]
fundo = "#ffffff"
[capa.horizontal]
modelos = "modelos3d"
`

const CATALOGO = 'Introdução\n\nHoje são dois.\n\nViktor, o Arauto das Máquinas\n\nTexto dele.\n\nZoe\n\nTexto dela.\n'
const HISTORIA = 'Era uma vez um carro lento.\n\nNinguém sabia o motivo.\n'

test('capa: o roteiro decide o tipo, e o canal só força se declarar', () => {
  assert.ok(ehCatalogo(CATALOGO))
  assert.ok(!ehCatalogo(HISTORIA))
  assert.ok(!ehCatalogo('Introdução\n\nA.\n\nO motor\n\nB.\n\nConclusão\n\nC.\n'))
  assert.ok(!ehCatalogo('Parte 1\n\nA.\n\nParte 2\n\nB.\n'))
  assert.equal(tipoDaCapa({}, 'horizontal', CATALOGO), 'grade')
  assert.equal(tipoDaCapa({}, 'vertical', HISTORIA), 'thumb')
  assert.equal(tipoDaCapa({ capa: { horizontal: { tipo: 'thumb' } } }, 'horizontal', CATALOGO), 'thumb')
})

test('capa: canal sem estilo de thumb gera thumb no tamanho do formato, e o catálogo volta à grade', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'tipo-'))
  try {
    await mkdir(join(pasta, 'y'), { recursive: true })
    await writeFile(join(pasta, 'y', 'canal.toml'), 'nome = "Y"\nformatos = [ "vertical" ]\nfps = 60\n')
    const { id } = await criarVideo('y', 'vertical', 'Uma história qualquer', pasta)
    const dir = join(pasta, 'y', 'dados', 'videos', id)
    await mkdir(join(dir, 'roteiro'), { recursive: true })
    const roteiro = (t) => writeFile(join(dir, 'roteiro', 'roteiro.md'), t)
    const tamanho = async () => { const m = await sharp(join(dir, 'capa', 'capa.png')).metadata(); return [m.width, m.height] }

    await roteiro(HISTORIA)
    let capa = await verCapa('y', 'vertical', id, pasta)
    assert.equal(capa.tipo, 'thumb')
    assert.ok(capa.tem)
    assert.deepEqual(await tamanho(), [1080, 1920])
    await editarThumb('y', 'vertical', id, { palavra: 'MINHA' }, pasta)
    await aprovarCapa('y', 'vertical', id, true, pasta)

    await roteiro(CATALOGO)
    capa = await verCapa('y', 'vertical', id, pasta)
    assert.equal(capa.tipo, undefined)
    assert.equal(capa.itens.length, 3) // a grade continua com um círculo por seção com título, como antes
    assert.equal(capa.aprovada, false)

    await roteiro(HISTORIA)
    capa = await verCapa('y', 'vertical', id, pasta)
    assert.equal(capa.thumb.palavra, 'MINHA')
    assert.equal(await cameraDaCapa('y', id, pasta), null)
  } finally {
    await rm(pasta, { recursive: true, force: true })
  }
})

test('thumb: palavra e modelo saem do título', () => {
  assert.equal(palavraDoTitulo('Por que a Cadillac é tão lenta?'), 'POR QUÊ?')
  assert.equal(palavraDoTitulo('O problema da Ferrari'), 'FERRARI')
  const modelos = [{ id: 'a', nome: '2026 mercedes w17' }, { id: 'b', nome: 'ferrari sf26' }]
  assert.equal(escolherModelo(modelos, 'A volta da Ferrari', 'a Mercedes, Mercedes, Mercedes'), 'b')
  assert.equal(escolherModelo(modelos, 'O motor novo', 'a Mercedes venceu'), 'a')
})

test('thumb: renderiza o modelo, monta 1920x1080 sem grade, ajusta, aprova e tenta de novo após falha', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'thumb-'))
  const original = motor.render
  try {
    await mkdir(join(pasta, 'x', 'acervo', 'modelos3d'), { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), TOML)
    await writeFile(join(pasta, 'x', 'acervo', 'modelos3d', 'carro_azul.glb'), 'modelo')
    const { id } = await criarVideo('x', 'horizontal', 'O carro mais lento', pasta)
    const dir = join(pasta, 'x', 'dados', 'videos', id)
    await mkdir(join(dir, 'roteiro'), { recursive: true })
    await writeFile(join(dir, 'roteiro', 'roteiro.md'), 'Texto do carro azul.\n')

    let pedidos = 0
    let soltar
    const portao = new Promise((ok) => (soltar = ok)) // o primeiro render fica preso até a conferência de "ainda renderizando"
    motor.render = async (p) => {
      pedidos++
      await portao
      if (p.vista === 'frente' && pedidos < 3) throw new Error('sem memória')
      await mkdir(join(p.saida, '..'), { recursive: true })
      const bloco = await sharp({ create: { width: 800, height: 200, channels: 4, background: '#ff0000' } }).png().toBuffer()
      await sharp({ create: { width: 1000, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: bloco }]).png().toFile(p.saida)
    }

    let capa = await verCapa('x', 'horizontal', id, pasta)
    assert.equal(capa.tipo, 'thumb')
    assert.equal(capa.thumb.palavra, 'LENTO')
    assert.equal(capa.thumb.modelo, 'carro_azul.glb')
    assert.ok(capa.renderizando)
    await assert.rejects(aprovarCapa('x', 'horizontal', id, true, pasta), /renderizada/)
    soltar()
    await esperarRenders()
    capa = await verCapa('x', 'horizontal', id, pasta)
    assert.ok(capa.tem && !capa.renderizando)
    const meta = await sharp(join(dir, 'capa', 'capa.png')).metadata()
    assert.deepEqual([meta.width, meta.height], [1920, 1080])

    assert.ok((await aprovarCapa('x', 'horizontal', id, true, pasta)).aprovada)
    const antes = await readFile(join(dir, 'capa', 'capa.png'))
    capa = await editarThumb('x', 'horizontal', id, { palavra: 'PARADO', marcas: [{ tipo: 'cantos', x: 0.5, y: 0.6 }, { tipo: 'nada' }], tamanho: 9 }, pasta)
    assert.equal(capa.aprovada, false)
    assert.equal(capa.thumb.marcas.length, 1)
    assert.equal(capa.thumb.tamanho, 1.8)
    assert.ok(!antes.equals(await readFile(join(dir, 'capa', 'capa.png'))))
    assert.equal(pedidos, 1, 'mudar texto e marca não renderiza o modelo de novo')

    capa = await editarThumb('x', 'horizontal', id, { vista: 'frente' }, pasta)
    await esperarRenders()
    capa = await verCapa('x', 'horizontal', id, pasta)
    assert.match(capa.erro, /sem memória/)
    assert.equal(capa.tem, false)
    await editarThumb('x', 'horizontal', id, { tentar: true }, pasta)
    await esperarRenders()
    capa = await verCapa('x', 'horizontal', id, pasta)
    assert.ok(capa.tem && !capa.erro)

    await assert.rejects(editarCapa('x', 'horizontal', id, 0, { zoom: 2 }, pasta), /thumb/)
    assert.equal(await cameraDaCapa('x', id, pasta), null)
    assert.equal(await esferaDoCapitulo('x', id, 'Introdução', 512, pasta), null)
  } finally {
    motor.render = original
    await rm(pasta, { recursive: true, force: true })
  }
})

test('thumb: devolve a caixa da figura, da palavra e das marcas, para o ímã da prévia', async () => {
  const { desenharThumb } = await import('../nucleo/capa/thumb.mjs')
  const figura = await sharp({ create: { width: 400, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await sharp({ create: { width: 200, height: 100, channels: 4, background: '#f00' } }).png().toBuffer(), left: 100, top: 50 }]).png().toBuffer()
  const pasta = await mkdtemp(join(tmpdir(), 'ima-'))
  try {
    await writeFile(join(pasta, 'f.png'), figura)
    const caixas = {}
    await desenharThumb({ estilo: 'perfil', palavra: 'OI', carro: { x: 0.1, y: 0 }, texto: { x: 0, y: 0.1 }, marcas: [{ tipo: 'cantos', x: 0.3, y: 0.4, t: 1 }] }, join(pasta, 'f.png'), { caixas })
    assert.equal(caixas.texto.x, 0.5)
    assert.ok(Math.abs(caixas.texto.y - 0.5) < 1e-9)
    assert.ok(Math.abs(caixas.carro.x - 0.6) < 0.005)
    assert.ok(caixas.carro.w > 0.2 && caixas.carro.h > 0.2)
    assert.equal(caixas.marcas[0].x, 0.3)
  } finally {
    await rm(pasta, { recursive: true, force: true })
  }
})

test('cartaz: a barra quebra a palavra em duas linhas, na cor escolhida', async () => {
  const { desenharThumb, ESTILOS } = await import('../nucleo/capa/thumb.mjs')
  const sharp = (await import('sharp')).default
  assert.ok(ESTILOS.cartaz.recortar)
  const caixas = {}
  const png = await desenharThumb({ estilo: 'cartaz', palavra: 'ELE NUNCA / SUBIU', cor: '#ffd21f', marcas: [] }, null, { largura: 640, altura: 360, caixas })
  const { channels } = await sharp(png).stats()
  assert.ok(channels[0].max > 200 && caixas.texto.h > 0.3)
})
