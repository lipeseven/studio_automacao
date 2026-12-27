// Letra, manual, peças e histórico por formato: o que é de um formato (ou de canal de catálogo) não chega ao outro. Sem Claude e sem render.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { acharFonte } from '@studio/base'
import { estiloDoVideo, ler } from '@studio/canais'
import { arrumarIdentidade, contextoDaEdicao, pecasParaODiretor, promptDaIdentidade, promptDoCapitulo, resumoDaBiblioteca, resumoDoHistorico, validarLinha } from '@studio/edicao'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-formatos-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
function canal(id, toml) {
  mkdirSync(join(pasta, id, 'biblioteca'), { recursive: true })
  writeFileSync(join(pasta, id, 'canal.toml'), toml)
  writeFileSync(join(pasta, id, 'CLAUDE.md'), 'REGRA DO CANAL')
}
function peca(id, nome, dados) {
  mkdirSync(join(pasta, id, 'src/pecas', nome), { recursive: true })
  writeFileSync(join(pasta, id, 'src/pecas', nome, 'peca.tsx'), 'export const Peca = () => null')
  json(join(pasta, id, 'src/pecas', nome, 'peca.json'), { id: nome, nome, ...dados })
}
const video = (id, nome, formato) => { mkdirSync(join(pasta, id, 'dados/videos', nome), { recursive: true }); json(join(pasta, id, 'dados/videos', nome, 'video.json'), { formato }) }

// Os arquivos de letra são de mentira: só precisam existir.
const letra = (nome) => { const arq = join(pasta, nome).replaceAll('\\', '/'); writeFileSync(arq, 'x'); return arq }
canal('dois', `nome="Dois"
formatos=["horizontal","vertical"]
fps=60
[video]
fps=60
[video.horizontal]
fonte="${letra('impact.ttf')}"
familia="Impact"
[video.horizontal.fontes.dado]
familia="Bahnschrift, sans-serif"
peso=700
largura="75%"
uso="números"
[video.vertical]
fonte="${letra('segoe.ttf')}"
familia="Segoe UI"
`)
canal('lista', `nome="Lista"\nformatos=["horizontal"]\nfps=60\n[video]\nestilo="catalogo"\nfonte="${letra('comic.ttf')}"\nfamilia="Comic Sans MS"\n`)
canal('nu', 'nome="Nu"\nformatos=["horizontal"]\nfps=60\n')

const identidade = async (id, formato) => arrumarIdentidade({ paleta: {} }, estiloDoVideo(await ler(id, pasta), formato))

test('letra: cada formato usa a sua, com as extras só de quem as declara; sem declarar, entra a neutra', async () => {
  const h = await identidade('dois', 'horizontal')
  assert.equal(h.fonte.familia, 'Impact')
  assert.deepEqual(h.fontes, { dado: { familia: 'Bahnschrift, sans-serif', peso: 700, largura: '75%', uso: 'números' } })
  const v = await identidade('dois', 'vertical')
  assert.equal(v.fonte.familia, 'Segoe UI')
  assert.equal('fontes' in v, false)
  assert.equal((await identidade('lista', 'horizontal')).fonte.familia, 'Comic Sans MS')
  assert.doesNotMatch(JSON.stringify(await identidade('nu', 'horizontal')), /comic/i)
  const semArquivo = acharFonte('Z:/nao-existe.ttf', 'Comic Sans MS') // nome e arquivo andam juntos: nunca um nome com a letra de outro
  assert.equal(semArquivo.neutra, true)
  assert.doesNotMatch(JSON.stringify(semArquivo), /comic/i)
})

test('identidade: o pedido cita a letra configurada', async () => {
  const pedido = async (id, formato) => { const c = await ler(id, pasta); return promptDaIdentidade({ video: 'v', canal: c, config: estiloDoVideo(c, formato), direcao: { capitulos: [] }, pecas: [], historicoTexto: '' }) }
  const h = await pedido('dois', 'horizontal')
  assert.match(h, /Impact/)
  assert.match(h, /dado = Bahnschrift/)
  assert.doesNotMatch(h, /comic/i)
  assert.match(await pedido('lista', 'horizontal'), /Comic Sans MS/)
})

test('manual: o estilo de catálogo só chega a quem o declara', async () => {
  const h = await contextoDaEdicao(await ler('dois', pasta), 'horizontal', pasta)
  assert.match(h, /REGRA DO CANAL/)
  assert.doesNotMatch(h, /comic|contorno preto|fundo branco|esfera|catálogo|câmera virtual|derruba/i)
  const c = await contextoDaEdicao(await ler('lista', pasta), 'horizontal', pasta)
  for (const parte of [/Comic Sans Bold/, /contorno preto por padrão/, /Fundo branco, título do capítulo no topo/, /empurra, derruba, puxa/, /curva e tremor/, /câmera virtual sobre a capa/]) assert.match(c, parte)
  const base = { video: 'v', capitulo: { titulo: 'T', duracao: 5 }, posicao: 0, total: 1, trechos: [], identidade: {}, pecas: [], historicoTexto: '', dirRel: 'x' }
  assert.doesNotMatch(promptDoCapitulo({ ...base, id: 'dois', formato: 'horizontal', canal: await ler('dois', pasta) }), /esfera/i)
  assert.match(promptDoCapitulo({ ...base, id: 'lista', formato: 'horizontal', canal: await ler('lista', pasta) }), /não tem esfera/)
})

test('peças e histórico: um formato não vê os do outro, e reprovada não é oferecida', async () => {
  video('dois', 'velho-h', 'horizontal')
  peca('dois', 'p-h', { estado: 'disponivel', formato: 'horizontal' })
  peca('dois', 'p-v', { estado: 'disponivel', formato: 'vertical' })
  peca('dois', 'a-mao', { estado: 'disponivel', formatos: ['horizontal'], origem: null })
  peca('dois', 'antiga-h', { estado: 'candidata', origem: { video: 'velho-h' } }) // de antes de a peça guardar o formato
  peca('dois', 'orfa', { estado: 'disponivel', origem: { video: 'apagado' } })
  peca('dois', 'ruim', { estado: 'reprovada', formato: 'horizontal', origem: { video: 'velho-h' } })
  const ids = async (id, f) => (await pecasParaODiretor(id, f, pasta)).map((p) => p.id).sort()
  assert.deepEqual(await ids('dois', 'horizontal'), ['a-mao', 'antiga-h', 'p-h'])
  assert.deepEqual(await ids('dois', 'vertical'), ['p-v'])
  assert.doesNotMatch(resumoDaBiblioteca(await pecasParaODiretor('dois', 'horizontal', pasta), 'velho-h'), /ruim/)
  json(join(pasta, 'dois/biblioteca/historico.json'), [
    { video: 'velho-h', sequencia: ['antiga-h', 'ruim', 'p-h'] },
    { video: 'b', formato: 'vertical', sequencia: ['p-v'] },
    { video: 'c', formato: 'horizontal', sequencia: ['ruim'] },
  ])
  assert.equal(await resumoDoHistorico('dois', 'horizontal', pasta), '- velho-h: antiga-h → p-h')
  assert.equal(await resumoDoHistorico('dois', 'vertical', pasta), '- b: p-v')

  // Canal de um formato só: tudo continua valendo, com ou sem o formato gravado.
  peca('lista', 'sem-formato', { estado: 'disponivel' })
  json(join(pasta, 'lista/biblioteca/historico.json'), [{ video: 'x', sequencia: ['sem-formato'] }])
  assert.deepEqual(await ids('lista', 'horizontal'), ['sem-formato'])
  assert.equal(await resumoDoHistorico('lista', 'horizontal', pasta), '- x: sem-formato')
})

test('montagem: cena que usa peça reprovada ou de outro formato volta para correção', () => {
  const linha = { cenas: [{ id: 'c1', peca: 'ruim', inicio: 0, fim: 2, props: {} }] }
  const conferir = (vetadas) => validarLinha(linha, { capitulo: { duracao: 2 }, pecasIds: new Set(['ruim']), vetadas, pub: pasta })
  assert.match(conferir(new Set(['ruim'])).join(), /reprovada ou é de outro formato/)
  assert.deepEqual(conferir(new Set()), [])
})
