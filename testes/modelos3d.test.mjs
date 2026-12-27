// Modelos 3D na montagem: lista por formato, arquivo levado para o vídeo, conferência e troca na Direção. Pasta temporária, sem Claude e sem render.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'
import { ler } from '@studio/canais'
import { aplicarTrocas, contextoDaEdicao, editarCena, promptDoCapitulo, validarLinha, verRascunho } from '@studio/edicao'
import { camposDaPeca } from '../nucleo/edicao/campos.mjs'
import { AJUDA_3D, canalTemModelos, conferirModelos, gravarFichas, lerModelo, mesmoModelo, modelosDoFormato, PECA_3D, resolverModelos, textoDosModelos } from '../nucleo/edicao/modelos3d.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-3d-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const canal = join(pasta, 'x')
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' || Buffer.isBuffer(d) ? d : JSON.stringify(d)) }

function glb(nome) {
  let json = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ children: [1], scale: [2, 2, 2] }, { name: nome, mesh: 0, translation: [1, 0, 0] }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }], materials: [{ name: 'pneu' }], accessors: [{ min: [0, 0, 0], max: [1, 2, 3] }] })
  json = json.padEnd(Math.ceil(json.length / 4) * 4)
  const cab = Buffer.alloc(20)
  cab.write('glTF', 0, 'latin1')
  cab.writeUInt32LE(2, 4)
  cab.writeUInt32LE(20 + json.length, 8)
  cab.writeUInt32LE(json.length, 12)
  cab.write('JSON', 16, 'latin1')
  return Buffer.concat([cab, Buffer.from(json)])
}
const AZUL = 'modelos3d/carros/carro_azul.glb'
grava(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal","vertical"]\nfps=60\n[direcao.horizontal]\nmodelos3d="modelos3d"\n')
grava(join(canal, 'acervo', AZUL), glb('roda'))
grava(join(canal, 'acervo/modelos3d/pistas/pista.glb'), glb('asfalto'))
const v = (nome, formato) => { grava(join(canal, 'dados/videos', nome, 'video.json'), { id: nome, titulo: nome, formato, atual: 2 }); return join(canal, 'dados/videos', nome, 'edicao') }

test('a lista chega só ao formato que a declara, e só o modelo usado vai para o vídeo', async () => {
  const c = await ler('x', pasta)
  assert.ok(canalTemModelos(c))
  assert.ok(!canalTemModelos(await ler('runeterra')))
  assert.deepEqual(await modelosDoFormato(c, 'vertical', pasta), [])
  const modelos = await modelosDoFormato(c, 'horizontal', pasta)
  assert.deepEqual(modelos.map((m) => [m.nome, m.tipo, m.arquivo]), [['carro azul', 'carros', AZUL], ['pista', 'pistas', 'modelos3d/pistas/pista.glb']])
  const pub = join(pasta, 'pub')
  const [cena] = await resolverModelos([{ id: 'a', props: { modelo: AZUL, lista: [{ arquivo: AZUL }], legenda: 'modelos3d/carros/outro.glb' } }], { id: 'x', pasta, pub, modelos })
  assert.match(cena.props.modelo, /^modelos\/carros-carro-azul-[0-9a-f]{8}\.glb$/)
  assert.equal(cena.props.lista[0].arquivo, cena.props.modelo)
  assert.ok(mesmoModelo(cena.props.modelo, AZUL))
  assert.deepEqual(readdirSync(join(pub, 'modelos')), [cena.props.modelo.slice(8)])
  assert.equal(conferirModelos({ cenas: [cena] }, pub).length, 1) // o caminho que não está na lista
  assert.deepEqual(conferirModelos({ cenas: [{ id: 'b', peca: PECA_3D, props: { modelo: cena.props.modelo, modelo2: '' } }] }, pub), [])
  assert.match(conferirModelos({ cenas: [{ id: 'b', peca: PECA_3D, props: {} }] }, pub)[0], /sem o campo "modelo"/)
  assert.equal(conferirModelos({ cenas: [{ id: 'b', peca: 'p', props: { m: 'modelos/../../fora.glb' } }] }, pub).length, 1)
})

test('ficha do modelo: medidas com a escala dos nós e os nomes das partes', async () => {
  assert.deepEqual(await lerModelo(join(canal, 'acervo', AZUL)), { medidas: [2, 4, 6], partes: ['roda', 'pneu'] })
  const c = await ler('x', pasta)
  await gravarFichas('x', pasta, await modelosDoFormato(c, 'horizontal', pasta), join(pasta, 'fichas.txt'))
  assert.match(readFileSync(join(pasta, 'fichas.txt'), 'utf8'), /carro_azul\.glb \| .*2 x 4 x 6 \| partes: roda, pneu/)
})

test('manual e pedido: o 3D e os dados entram no capítulo de quem os tem', async () => {
  const c = await ler('x', pasta)
  assert.match(await contextoDaEdicao(c, 'horizontal', pasta), /# Modelos 3D/)
  assert.doesNotMatch(await contextoDaEdicao(c, 'vertical', pasta), /Cena3D|modelo-3d/)
  const base = { id: 'x', formato: 'horizontal', video: 'v', canal: c, capitulo: { titulo: 'T', duracao: 5 }, posicao: 0, total: 1, trechos: [], identidade: {}, pecas: [], historicoTexto: '', dirRel: 'd' }
  assert.doesNotMatch(promptDoCapitulo(base), /undefined|Modelos 3D/)
  const texto = promptDoCapitulo({ ...base, dados: '\nDADOS AQUI\n', modelos: textoDosModelos(await modelosDoFormato(c, 'horizontal', pasta), 'fichas.txt') })
  assert.ok(texto.indexOf('Direção aprovada') < texto.indexOf('DADOS AQUI') && texto.indexOf('DADOS AQUI') < texto.indexOf(AZUL) && texto.indexOf(AZUL) < texto.indexOf('Posição:'))
})

test('peça do sistema: campos do tipo modelo são lidos e todo campo tem dica', async () => {
  const campos = await camposDaPeca(fileURLToPath(new URL('../motores/remotion/base/PecaModelo3D.tsx', import.meta.url)))
  assert.equal(campos.modelo.tipo, 'modelo')
  assert.deepEqual(Object.keys(campos).filter((k) => !AJUDA_3D[k]), [])
})

test('conferência: cena 3D também troca no começo da frase', () => {
  const linha = { cenas: [{ id: 'a', peca: 'imagem', inicio: 0, fim: 2, props: {} }, { id: 'b', peca: PECA_3D, inicio: 2, fim: 5, props: { modelo: 'modelos/a-12345678.glb' } }] }
  const conferir = (inicios) => validarLinha(linha, { capitulo: { duracao: 5 }, pecasIds: new Set(['imagem', PECA_3D]), pub: pasta, inicios })
  assert.deepEqual(conferir([0, 2]), [])
  assert.match(conferir([0, 3])[0], /não é começo de frase/)
})

test('direção: pôr imagem no lugar do modelo muda a cena 3D, e tirar a imagem devolve o modelo', async () => {
  const dir = join(pasta, 'cap-01')
  const arquivo = 'modelos/carros-carro-azul-12345678.glb'
  const trecho = { id: 't1', inicio: 0, fim: 3, tipo: 'modelo3d', situacao: 'modelo3d', item: null, modelo: { nome: 'carro azul', arquivo: AZUL } }
  const linha = () => JSON.parse(readFileSync(join(dir, 'linha.json'), 'utf8'))
  grava(join(dir, 'linha.json'), { cenas: [{ id: 'c1', peca: 'minha-peca', inicio: 0, fim: 3, props: { carro: arquivo } }] })
  grava(join(dir, 'meta.json'), { itens: { t1: null } })
  const midias = { aaaaaaaaaaaa: { arquivo: 'img/aaaaaaaaaaaa.jpg', tipo: 'imagem', largura: 1920, altura: 1080 } }
  assert.equal((await aplicarTrocas({ takes: [trecho] }, dir, midias, { [AZUL]: arquivo })).trocadas, 0)
  await aplicarTrocas({ takes: [{ ...trecho, situacao: 'validado', item: 'aaaaaaaaaaaa', manual: true }] }, dir, midias, {})
  assert.deepEqual([linha().cenas[0].peca, linha().cenas[0].props.imagem], ['imagem', 'img/aaaaaaaaaaaa.jpg'])
  await aplicarTrocas({ takes: [trecho] }, dir, midias, { [AZUL]: arquivo })
  assert.deepEqual([linha().cenas[0].peca, linha().cenas[0].props.modelo], [PECA_3D, arquivo])
})

test('editor: troca o modelo pela lista do canal e recusa o que não está nela', async () => {
  const dir = v('v1', 'horizontal')
  const c = await ler('x', pasta)
  const modelos = await modelosDoFormato(c, 'horizontal', pasta)
  const props = await resolverModelos({ modelo: AZUL, modelo2: '' }, { id: 'x', pasta, pub: join(dir, 'public'), modelos })
  grava(join(dir, 'cap-01', 'linha.json'), { titulo: 'T', duracao: 3, cenas: [{ id: 'c1', peca: PECA_3D, inicio: 0, fim: 3, props }] })
  const r = await verRascunho('x', 'horizontal', 'v1', pasta)
  assert.deepEqual(r.camposDeModelo, { [PECA_3D]: ['modelo', 'modelo2'] })
  assert.equal(r.rotulosDosCampos[PECA_3D].modelo, 'Modelo 3D')
  assert.equal(r.modelos3d.length, 2)
  const editar = (modelos, props = {}) => editarCena('x', 'horizontal', 'v1', 0, 'c1', { props, modelos }, pasta)
  await editar({ modelo: 'modelos3d/pistas/pista.glb', modelo2: AZUL })
  const cena = JSON.parse(readFileSync(join(dir, 'cap-01', 'linha.json'), 'utf8')).cenas[0]
  assert.match(cena.props.modelo, /^modelos\/pistas-pista-/)
  assert.ok(existsSync(join(dir, 'public', cena.props.modelo2)))
  await assert.rejects(editar({ modelo: 'modelos3d/carros/inventado.glb' }), /não está na lista/)
  await assert.rejects(editar({ modelo: '' }), /sem o campo "modelo"/)
  await assert.rejects(editar({ palavra: AZUL }), /não é um modelo 3D/)
  await assert.rejects(editar(undefined, { modelo: 'modelos/x.glb' }), /não está na lista/)
  v('v2', 'vertical')
  assert.deepEqual((await verRascunho('x', 'vertical', 'v2', pasta)).modelos3d, [])
})

test('Cena3D espera o modelo pelo gancho: as funções soltas são ignoradas no render rápido e a cena entrava vazia', () => {
  const codigo = readFileSync(new URL('../motores/remotion/base/Cena3D.tsx', import.meta.url), 'utf8')
  const importados = codigo.match(/import \{([^}]*)\} from 'remotion'/)[1].split(',').map((x) => x.trim())
  assert.ok(importados.includes('useDelayRender'))
  assert.ok(!importados.some((x) => ['delayRender', 'continueRender', 'cancelRender'].includes(x)))
})
