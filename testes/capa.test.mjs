import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cameraDaCapa } from '../nucleo/capa/index.mjs'
import { desenharCapa, layout } from '../nucleo/capa/desenho.mjs'

test('câmera da capa: com duas linhas o ícone medido é só o da própria linha, e o zoom o deixa na altura toda', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'capa-'))
  try {
    const dir = join(pasta, 'x', 'dados', 'videos', 'v', 'capa')
    await mkdir(dir, { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), 'nome = "X"\n')
    const itens = Array.from({ length: 10 }, (_, i) => ({ nome: `Item ${i}`, item: null }))
    await writeFile(join(dir, 'capa.json'), JSON.stringify({ itens }))
    await writeFile(join(dir, 'capa.png'), await desenharCapa(itens, {}))
    const cam = await cameraDaCapa('x', 'v', pasta)
    const g = layout(10, { nomes: itens.map((i) => i.nome) })
    const proprio = (g.d + g.folga + g.blocoNome) / 1080
    assert.ok(cam.itens[0].alto <= proprio * 1.05, `medido ${cam.itens[0].alto}, ícone ${proprio}`)
    assert.ok(cam.zoom * cam.itens[0].alto > 0.95)
    assert.ok(cam.zoom > 2.2, `zoom ${cam.zoom}`)
  } finally {
    await rm(pasta, { recursive: true, force: true })
  }
})

test('frase com vírgula não vira capítulo; epíteto continua valendo', async () => {
  const { secoesDoRoteiro } = await import('@studio/roteiro')
  const titulos = secoesDoRoteiro('K/DA\n\nTexto.\n\nÀs vezes, o final feliz é só conseguir cantar de novo.\n\nViktor, o Arauto das Máquinas.\n\nTexto.').map((s) => s.titulo)
  assert.deepEqual(titulos, ['K/DA', 'Viktor, o Arauto das Máquinas'])
})

test('pedido de correção: resposta só mexe em círculo que existe', async () => {
  const { lerCorrecao } = await import('../nucleo/capa/correcao.mjs')
  const r = lerCorrecao('ok {"resposta":"feito","mudancas":[{"n":0,"zoom":2},{"n":9,"item":"x"},{"item":"y"}]}', 2)
  assert.deepEqual(r, { resposta: 'feito', mudancas: [{ n: 0, zoom: 2 }] })
  assert.throws(() => lerCorrecao('sem json', 2))
})

test('pedido de correção: imagem nova entra a confirmar, segura a aprovação e descartar devolve o que havia', async () => {
  const { pedirCorrecao, esperarCorrecoes, decidirImagem, aprovarCapa, verCapa } = await import('../nucleo/capa/index.mjs')
  const { criarVideo } = await import('@studio/videos')
  const sharp = (await import('sharp')).default
  const pasta = await mkdtemp(join(tmpdir(), 'capa-'))
  try {
    await mkdir(join(pasta, 'x'), { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
    const { id: video } = await criarVideo('x', 'horizontal', { titulo: 'V' }, pasta)
    const dir = join(pasta, 'x', 'dados', 'videos', video)
    await mkdir(join(dir, 'roteiro'), { recursive: true })
    await writeFile(join(dir, 'roteiro', 'roteiro.md'), 'Alfa\n\nTexto.\n\nBeta\n\nTexto.\n')
    const png = await sharp({ create: { width: 1200, height: 1200, channels: 3, background: '#c33' } }).png().toBuffer()
    // O "download" põe um arquivo no acervo como item da internet, sem rede.
    const baixar = async () => {
      const { guardarClipe } = await import('@studio/acervo')
      const origem = join(pasta, 'nova.png')
      await writeFile(origem, png)
      return guardarClipe('x', origem, { nome: 'alfa.png', pagina: 'https://exemplo.test/alfa' }, pasta)
    }
    const claude = async (p) => (p.startsWith('Imagens baixadas')
      ? '{"0":{"serve":true,"x":0.3,"y":0.5,"zoom":1.2}}'
      : '{"resposta":"troquei","mudancas":[{"n":0,"links":[{"imagem":"https://exemplo.test/alfa.png","pagina":"https://exemplo.test/alfa"}]}]}')
    await pedirCorrecao('x', 'horizontal', video, 'falta imagem', pasta, { claude, baixar })
    await esperarCorrecoes()
    let capa = await verCapa('x', 'horizontal', video, pasta)
    assert.equal(capa.correcao.estado, 'feita', capa.correcao.erro)
    assert.ok(capa.itens[0].item && capa.itens[0].aConfirmar)
    await assert.rejects(aprovarCapa('x', 'horizontal', video, true, pasta), /confirmar/)
    capa = await decidirImagem('x', 'horizontal', video, 0, false, pasta)
    assert.equal(capa.itens[0].item, null)
    assert.equal(capa.itens[0].aConfirmar, undefined)
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {})
  }
})

test('pedido de correção na thumb: muda a palavra; campo desconhecido é ignorado', async () => {
  const { pedirCorrecao, esperarCorrecoes, verCapa } = await import('../nucleo/capa/index.mjs')
  const { criarVideo } = await import('@studio/videos')
  const pasta = await mkdtemp(join(tmpdir(), 'capa-'))
  try {
    await mkdir(join(pasta, 'x'), { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
    const { id: video } = await criarVideo('x', 'horizontal', { titulo: 'Por que' }, pasta)
    const dir = join(pasta, 'x', 'dados', 'videos', video, 'roteiro')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'roteiro.md'), 'Uma história corrida, sem capítulos, que vira thumb.\n')
    const claude = async () => '{"resposta":"troquei","mudanca":{"palavra":"NOVA","tentar":true}}'
    await pedirCorrecao('x', 'horizontal', video, 'troque a palavra', pasta, { claude })
    await esperarCorrecoes()
    const capa = await verCapa('x', 'horizontal', video, pasta)
    assert.equal(capa.correcao.estado, 'feita', capa.correcao.erro)
    assert.equal(capa.thumb.palavra, 'NOVA')
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {})
  }
})

test('pedido de correção: download recusado não mexe no círculo, tenta outro site e não diz que trocou', async () => {
  const { pedirCorrecao, esperarCorrecoes, verCapa } = await import('../nucleo/capa/index.mjs')
  const { criarVideo } = await import('@studio/videos')
  const pasta = await mkdtemp(join(tmpdir(), 'capa-'))
  try {
    await mkdir(join(pasta, 'x'), { recursive: true })
    await writeFile(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
    const { id: video } = await criarVideo('x', 'horizontal', { titulo: 'V' }, pasta)
    const dir = join(pasta, 'x', 'dados', 'videos', video, 'roteiro')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'roteiro.md'), 'Alfa\n\nTexto.\n\nBeta\n\nTexto.\n')
    const pedidos = []
    const claude = async (p) => {
      pedidos.push(p)
      const site = pedidos.length === 1 ? 'fechado.test' : 'outro.test'
      return `{"resposta":"troquei tudo","mudancas":[{"n":0,"zoom":2,"x":0.2,"links":[{"imagem":"https://${site}/a.png"}]}]}`
    }
    const baixar = async () => { throw new Error('o endereço não é de uma imagem') }
    await pedirCorrecao('x', 'horizontal', video, 'falta imagem', pasta, { claude, baixar })
    await esperarCorrecoes()
    const capa = await verCapa('x', 'horizontal', video, pasta)
    assert.equal(capa.itens[0].zoom, 1)
    assert.equal(capa.itens[0].x, null)
    assert.match(pedidos[1], /fechado\.test/)
    assert.match(capa.correcao.resposta, /^0 de 1 /)
    assert.doesNotMatch(capa.correcao.resposta, /troquei/)
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {})
  }
})
