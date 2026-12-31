// Gravação do Felipe (horizontal): corte pelo roteiro, edição à mão, aprovação e ressincronização. Sem Whisper, sem render e sem Claude.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { sha } from '@studio/base'
import { aprovarVoz, destravarCapitulo, editarCena, editarEntrada, pedirRessincronizacao, travarDeNovo, ressincronizar, retomarRascunhos } from '@studio/edicao'
import { avancarVideo, moverVideo, travarVideo, verVideo } from '@studio/videos'
import { aprovarGravacao, desfazerGravacao, editarGravacao, verGravacao, verGravacaoDoCapitulo } from '@studio/voz'
import { publicarVideo } from '@studio/publicacao'
import { travarRenderizados } from '@studio/voz'
import { levarAlteracoes } from '../nucleo/edicao/ressincronizar.mjs'
import { cortarPeloRoteiro, conferirCorte, naGravacao } from '../nucleo/voz/tomadas.mjs'
import { bordaFinal, bordaInicial, conferirPedacos, devolver, duracaoDe, faixaDasPalavras, fundir, moverBorda, noComecoDaFala, situacao, tirar, usarTomada } from '../nucleo/voz/pedacos.mjs'

// "|" é uma pausa de 0,7 s na fala; cada palavra dura 0,3 s.
export const falar = (texto) => {
  let t = 0.5
  return texto.split(' ').flatMap((p) => { if (p === '|') { t += 0.7; return [] } const w = { p, i: +t.toFixed(3), f: +(t + 0.28).toFixed(3) }; t += 0.3; return [w] })
}
const cortar = (roteiro, audio) => { const o = falar(audio); return { ...cortarPeloRoteiro(roteiro.split(' '), o, { duracao: o.at(-1).f + 0.5 }), ouvidas: o } }
// O que sobra no áudio, na ordem em que toca.
const fica = (r) => r.pedacos.flatMap((p) => r.ouvidas.filter((w) => (w.i + w.f) / 2 >= p.de && (w.i + w.f) / 2 <= p.ate)).map((w) => w.p).join(' ')
const saida = (roteiro, audio) => fica(cortar(roteiro, audio))

test('sai o que ele fala ao errar, recomeçar ou se preparar', () => {
  const roteiro = 'O dragão voou sobre a cidade. Ninguém viu nada.'
  for (const audio of [
    'um dois três gravando | O dragão voou sobre a cidade. | Ninguém viu nada.',
    '1, 2, 3, gravando | O dragão voou sobre a cidade. | Ninguém viu nada. | pronto acabou',
    'O dragão voou sobre a ah caramba errei | O dragão voou sobre a cidade. | Ninguém viu nada.',
    'O dragão voou sobre a cidade. | vou regravar | O dragão voou sobre a cidade. | Ninguém viu nada.',
    'O dragão voou sobre a cidade. | Ninguém viu | essa parte não vou refazer | Ninguém viu nada.',
    'O dragão voou vou refazer | O dragão voou sobre a cidade. | Ninguém viu ninguém | errei | Ninguém viu nada.',
  ]) assert.equal(saida(roteiro, audio), roteiro, audio)
})

test('sobra no meio da frase, sem recomeçar do início, também sai', () => {
  const roteiro = 'O dragão voou sobre a cidade inteira.'
  assert.equal(saida(roteiro, 'O dragão voou ah caramba sobre a cidade inteira.'), roteiro)
  assert.equal(saida(roteiro, 'O dragão voou sobre | errei de novo | sobre a cidade inteira.'), roteiro)
  assert.equal(saida(roteiro, 'O dragão dragão voou é sobre a cidade inteira.'), roteiro)
})

test('sobra que lembra palavra do roteiro não passa', () => {
  // "vou" parece "voou", e "refazer" e "parte" existem no roteiro em outra frase.
  const roteiro = 'O guerreiro voou alto. Ele vai refazer essa parte da história.'
  assert.equal(saida(roteiro, 'O guerreiro vou refazer | O guerreiro voou alto. | essa parte não | Ele vai refazer essa parte da história.'), roteiro)
  // No lugar de uma palavra que faltou: não vale como "ouvida de outro jeito".
  assert.equal(saida('A lenda voltou vorazmente ao trono de pedra.', 'A lenda voltou vou refazer ao trono de pedra.'), 'A lenda voltou ao trono de pedra.')
  assert.equal(saida('Foram três guerreiros. Todos morreram.', '1 2 3 gravando | Foram três guerreiros. | Todos morreram.'), 'Foram três guerreiros. Todos morreram.')
})

test('fica a última tomada completa; a incompleta depois dela não derruba', () => {
  const r = cortar('O dragão voou sobre a cidade. Fim da história.', 'O dragão voou sobre a cidade. | O dragão voou sobre a cidade. | O dragão voou | ai errei | Fim da história.')
  assert.equal(fica(r), 'O dragão voou sobre a cidade. Fim da história.')
  assert.deepEqual(r.frases[0].tomadas.map((t) => t.completa), [true, true, false])
  assert.equal(r.frases[0].escolhida, r.frases[0].tomadas[1].id)
})

test('recomeço curto não aparece como frase repetida; duas tomadas inteiras aparecem', () => {
  const r = cortar('Pylas morre ao alcançar o cume.', 'Pilas morre ao Pilas morre ao alcançar o cume.')
  assert.equal(fica(r), 'Pilas morre ao alcançar o cume.')
  assert.equal(situacao(r, r.pedacos).frases[0].repetida, false)
  const d = cortar('O dragão voou sobre a cidade.', 'O dragão voou sobre a cidade. | O dragão voou sobre a cidade.')
  assert.equal(situacao(d, [{ de: 0, ate: 9, frase: 0 }]).frases[0].repetida, true)
})

test('frase regravada no fim do arquivo volta para o lugar dela', () => {
  assert.equal(saida('Primeiro vem a guerra. Depois vem a paz. E tudo termina bem.', 'Primeiro vem a guera | Depois vem a paz. | E tudo termina bem. | vou regravar a primeira | Primeiro vem a guerra.'), 'Primeiro vem a guerra. Depois vem a paz. E tudo termina bem.')
})

test('frase igual em dois lugares do roteiro: cada uma com a sua', () => {
  const roteiro = 'Ele não caiu ali. A guerra seguiu por anos. Ele não caiu ali. O trono ficou vazio.'
  const r = cortar(roteiro, roteiro)
  assert.equal(fica(r), roteiro)
  assert.equal(situacao(r, r.pedacos).faltam, 0)
  // Gravada uma vez só: a outra aparece como não gravada, nunca com o áudio emprestado.
  const uma = cortar(roteiro, 'Ele não caiu ali. A guerra seguiu por anos. | O trono ficou vazio.')
  assert.equal(situacao(uma, uma.pedacos).faltam, 1)
})

test('nome e número escritos de outro jeito pelo Whisper ficam', () => {
  assert.equal(saida("Kha'Zix caçou Rek'Sai em 1998 no deserto.", 'Cazix caçou Requi Sai em mil novecentos e noventa e oito no deserto.'), 'Cazix caçou Requi Sai em mil novecentos e noventa e oito no deserto.')
  assert.equal(saida('Morreu o velho Aurelion Sol.', 'Morreu o velho Aurélio Sol.'), 'Morreu o velho Aurélio Sol.')
})

test('nome que o Whisper não conhece fica; bastidor no lugar do nome sai', () => {
  const roteiro = 'Pantheon, o Aspecto da Guerra. O povo Rakkor caiu ali.'
  assert.equal(saida(roteiro, 'três gravando Penfian, o Aspecto da Guerra. O povo Hachior caiu ali.'), 'Penfian, o Aspecto da Guerra. O povo Hachior caiu ali.')
  assert.equal(saida(roteiro, 'Penfian, o Aspecto da Guerra. | O povo errei caiu ali.'), 'Penfian, o Aspecto da Guerra. O povo caiu ali.')
  assert.equal(saida('Antigos guerreiros-deuses presos em armas.', 'Antigos guerreiros deuses presos em armas.'), 'Antigos guerreiros deuses presos em armas.')
})

test('frase não gravada é apontada; palavra trocada vira aviso', () => {
  const r = cortar('Primeira frase bem aqui. Segunda nunca foi dita. Terceira frase logo depois.', 'Primeira frase bem aqui. | Terceira frase logo depois.')
  const s = situacao(r, r.pedacos)
  assert.deepEqual(s.frases.map((f) => f.estado), ['ok', 'falta', 'ok'])
  const t = cortar('O rei antigo perdeu a coroa dourada ontem.', 'O rei antigo perdeu a bicicleta dourada ontem.')
  assert.equal(situacao(t, t.pedacos).frases[0].estado, 'incompleta')
  assert.equal(t.frases[0].tomadas[0].avisos[0].tipo, 'trocou')
})

test('palavras seguidas não ganham emenda e a pausa natural fica', () => {
  const r = cortar('Uma frase aqui. Outra frase ali.', 'Uma frase aqui. | Outra frase ali.')
  assert.equal(fundir(r.pedacos).length, 1)
})

test('o corte cai no silêncio e não come a palavra', () => {
  // Voz de 1,00 a 1,50 s; o Whisper disse 1,10 a 1,40.
  const nivel = Array.from({ length: 300 }, (_, k) => (k >= 100 && k <= 150 ? 60 : 10))
  assert.ok(bordaInicial(nivel, 35, 1.1, 0) <= 1.0)
  assert.ok(bordaInicial(nivel, 35, 1.1, 0) >= 0.85)
  assert.ok(bordaFinal(nivel, 35, 1.4, 3, 3) >= 1.5)
  assert.ok(bordaFinal(nivel, 35, 1.4, 3, 3) <= 1.7)
  // Duas palavras emendadas: corta no ponto mais baixo entre elas.
  const junto = Array.from({ length: 300 }, (_, k) => (k === 120 ? 40 : 60))
  assert.ok(Math.abs(bordaInicial(junto, 35, 1.22, 1.19) - 1.2) < 0.02)
})

test('voz que o Whisper não escreveu, num vão, é cortada', () => {
  const o = [{ p: 'Uma', i: 0.5, f: 0.8 }, { p: 'frase', i: 0.8, f: 1.2 }, { p: 'inteira.', i: 2.0, f: 2.5 }]
  const voz = (t) => (t >= 0.5 && t <= 1.2) || (t >= 1.4 && t <= 1.8) || (t >= 2 && t <= 2.5)
  const nivel = Array.from({ length: 300 }, (_, k) => (voz(k / 100) ? 60 : 10))
  const r = cortarPeloRoteiro(['Uma', 'frase', 'inteira.'], o, { nivel, limiar: 35, duracao: 3 })
  assert.equal(fundir(r.pedacos).length, 2)
  assert.ok(!r.pedacos.some((p) => p.de < 1.6 && p.ate > 1.6))
})

test('edição à mão: tirar, devolver, trocar a tomada e arrastar a borda', () => {
  const r = cortar('O dragão voou sobre a cidade. Fim da história.', 'O dragão voou sobre a cidade. | errei | O dragão voou sobre a cidade. | Fim da história.')
  const total = r.ouvidas.at(-1).f + 0.5
  const errei = r.ouvidas.findIndex((w) => w.p === 'errei')
  const cap = { ouvidas: r.ouvidas, nivel: null, limiar: 0, duracao: total }
  const faixa = faixaDasPalavras(cap, [errei])
  const com = devolver(r.pedacos, faixa.de, faixa.ate)
  assert.equal(fica({ ...r, pedacos: com }), 'errei O dragão voou sobre a cidade. Fim da história.')
  assert.deepEqual(situacao(r, com).sobras.map((s) => s.texto), ['errei'])
  assert.equal(duracaoDe(devolver(com, faixa.de, faixa.ate)), duracaoDe(com), 'devolver de novo não repete')
  assert.equal(fica({ ...r, pedacos: tirar(com, faixa.de, faixa.ate) }), 'O dragão voou sobre a cidade. Fim da história.')
  const outra = usarTomada(r.pedacos, 0, r.frases[0].tomadas[0])
  assert.ok(outra[0].de < 1)
  assert.equal(fica({ ...r, pedacos: outra }), 'O dragão voou sobre a cidade. Fim da história.')
  const menor = moverBorda(r.pedacos, 0, 'de', fundir(r.pedacos)[0].de + 0.1, total)
  assert.ok(Math.abs(duracaoDe(r.pedacos) - duracaoDe(menor) - 0.1) < 0.002)
  assert.ok(conferirPedacos(outra, total))
  assert.equal(conferirPedacos([{ de: 0, ate: 2 }, { de: 1, ate: 3 }], 5), null)
  assert.equal(conferirPedacos([{ de: 0, ate: 9 }], 5), null)
})

test('a conferência do áudio cortado aponta a sobra e a falta, e acha o lugar na gravação', () => {
  const roteiro = 'O dragão voou sobre a cidade. Ninguém viu nada disso.'.split(' ')
  const limpo = conferirCorte(roteiro, falar('O dragão voou sobre a cidade. Ninguém viu nada disso.'))
  assert.deepEqual([limpo.sobras.length, limpo.faltas.length], [0, 0])
  const sujo = conferirCorte(roteiro, falar('O dragão voou caramba errei sobre a cidade. Ninguém'))
  assert.equal(sujo.sobras[0].texto, 'caramba errei')
  assert.equal(sujo.faltas[0].texto, 'viu nada disso.')
  assert.equal(naGravacao([{ de: 10, ate: 12 }, { de: 20, ate: 25 }], 3), 21)
})

// ---------------------------------------------------------------- a esteira: aprovação, volta e ressincronização
const TEXTO = 'O dragão voou sobre a cidade. Ninguém viu nada.'
async function videoGravado(t, { aprovado = false } = {}) {
  const pasta = await mkdtemp(join(tmpdir(), 'oficina-gv-'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  await mkdir(join(pasta, 'c'), { recursive: true })
  await writeFile(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal"]\nfps = 60\n')
  const dir = join(pasta, 'c', 'dados', 'videos', 'v')
  const gravar = async (arq, dados) => { await mkdir(dirname(join(dir, arq)), { recursive: true }); await writeFile(join(dir, arq), typeof dados === 'string' ? dados : JSON.stringify(dados)) }
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 3, alcancado: 3 })
  await gravar('roteiro/roteiro.md', TEXTO)
  await gravar('roteiro/estado.json', { aprovado: true })
  // A voz guia dizia tudo em ritmo mais lento.
  const guia = TEXTO.split(' ').map((p, k) => ({ p, i: k, f: k + 0.5, ok: true }))
  await gravar('direcao/alinhamento/cap-01.json', { duracao: 9, palavras: guia })
  await gravar('direcao/direcao.json', { capitulos: [{ n: 0, titulo: '', duracao: 9, takes: [{ id: 't1', a: 0, b: 5, texto: 'O dragão voou sobre a cidade.', inicio: 0, fim: 5.5 }, { id: 't2', a: 6, b: 8, texto: 'Ninguém viu nada.', inicio: 6, fim: 8.5 }] }] })
  await gravar('edicao/cap-01/linha.json', { duracao: 9, cenas: [
    { id: 'c1', peca: 'x', inicio: 0, fim: 6, camada: 0, props: { tempoVoa: 2, tempoNunca: -1, tempoDepois: 99 } },
    { id: 'c2', peca: 'x', inicio: 6, fim: 9, camada: 0, props: { temposDestaque: '1 2' } },
  ] })
  const ouvidas = falar(`um dois gravando | O dragão voou errei | ${TEXTO}`)
  const duracao = ouvidas.at(-1).f + 0.5
  const corte = cortarPeloRoteiro(TEXTO.split(' '), ouvidas, { duracao })
  await mkdir(join(dir, 'voz', 'gravacao', 'cap-a'), { recursive: true })
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=d=${duracao}:r=48000`, join(dir, 'voz', 'gravacao', 'cap-a', 'fonte.flac')])
  await gravar('voz/gravacao/cap-a/cap.json', { titulo: '', textoHash: sha(TEXTO), original: 'fonte.flac', fontes: [], duracao, limiar: 30, ouvidas, ...corte, automatico: corte.pedacos, revisao: 1, aprovado: null })
  if (aprovado) await aprovarGravacao('c', 'horizontal', 'v', 0, {}, pasta)
  const passo = async () => { const v = await verVideo('c', 'horizontal', 'v', pasta); return v.passos[v.atual].id }
  const ler = async (arq) => JSON.parse(await readFile(join(dir, arq), 'utf8'))
  return { pasta, dir, passo, ler, gravar }
}
// O Whisper de mentira ouve o áudio cortado: as palavras certas, coladas.
const ouvir = async (trabalhos) => { for (const w of trabalhos) await writeFile(w.saida, JSON.stringify({ palavras: falar(TEXTO).map((x) => ({ ...x, i: x.i - 0.4, f: x.f - 0.4 })) })) }

test('sem aprovar o áudio, nem o botão nem arrastar o card levam a voz ao vídeo', async (t) => {
  const { pasta, passo, ler } = await videoGravado(t)
  const antes = await ler('edicao/cap-01/linha.json')
  await assert.rejects(pedirRessincronizacao('c', 'horizontal', 'v', pasta), /Aprove o áudio/)
  await avancarVideo('c', 'horizontal', 'v', 'gravacao', pasta)
  assert.equal(await passo(), 'gravacao')
  await moverVideo('c', 'horizontal', 'v', 'revisao', pasta).catch(() => {})
  await new Promise((r) => setTimeout(r, 300))
  assert.equal(await passo(), 'gravacao')
  assert.deepEqual(await ler('edicao/cap-01/linha.json'), antes)
})

test('editar desfaz a aprovação; voltar ao mesmo corte a devolve', async (t) => {
  const { pasta } = await videoGravado(t, { aprovado: true })
  const c = await verGravacaoDoCapitulo('c', 'horizontal', 'v', 0, pasta)
  assert.equal(c.aprovado, true)
  const r = await editarGravacao('c', 'horizontal', 'v', 0, { pedacos: tirar(c.pedacos, c.pedacos[0].de, c.pedacos[0].de + 0.3), revisao: c.revisao }, pasta)
  assert.equal(r.aprovado, false)
  assert.equal((await verGravacao('c', 'horizontal', 'v', pasta)).pronta, false)
  await assert.rejects(editarGravacao('c', 'horizontal', 'v', 0, { pedacos: c.pedacos, revisao: c.revisao }, pasta), /outra janela/)
  assert.equal((await desfazerGravacao('c', 'horizontal', 'v', 0, pasta)).aprovado, true)
})

test('frase faltando só é aprovada com a confirmação dele', async (t) => {
  const { pasta } = await videoGravado(t)
  const c = await verGravacaoDoCapitulo('c', 'horizontal', 'v', 0, pasta)
  const f = c.frases[1].tomadas.at(-1)
  await editarGravacao('c', 'horizontal', 'v', 0, { pedacos: tirar(c.pedacos, f.de - 0.1, f.ate + 0.2), revisao: c.revisao }, pasta)
  await assert.rejects(aprovarGravacao('c', 'horizontal', 'v', 0, {}, pasta), /Falta 1 frase/)
  assert.equal((await aprovarGravacao('c', 'horizontal', 'v', 0, { mesmoFaltando: true }, pasta)).pronta, true)
})

test('ressincronizar prende cenas, tempos e direção à fala nova e renderiza sem o Claude', async (t) => {
  const { pasta, ler, gravar } = await videoGravado(t, { aprovado: true })
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  const pedidos = []
  const rodar = () => ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: async (...a) => pedidos.push(a[3]) })
  await rodar()
  const linha = await ler('edicao/cap-01/linha.json')
  const al = await ler('direcao/alinhamento/cap-01.json')
  assert.deepEqual(pedidos, [{ semClaude: true }])
  const [c1, c2] = linha.cenas
  assert.ok(Math.abs(c2.inicio - al.palavras[6].i) < 0.02 && c1.inicio === 0 && c1.fim === c2.inicio)
  assert.ok(Math.abs(c1.inicio + c1.props.tempoVoa - al.palavras[2].i) < 0.02)
  assert.equal(c1.props.tempoNunca, -1) // -1 é "não acontece": não vira o começo da cena
  assert.ok(c1.props.tempoDepois > c1.fim - c1.inicio)
  assert.ok(Math.abs(c2.fim - linha.duracao) < 0.01)
  const d = await ler('direcao/direcao.json')
  assert.ok(Math.abs(d.capitulos[0].takes[1].inicio - al.palavras[6].i) < 0.02)
  assert.equal((await verGravacao('c', 'horizontal', 'v', pasta)).noVideo, true)
  // De novo, sem nada novo: os tempos não andam.
  await rodar()
  assert.deepEqual((await ler('edicao/cap-01/linha.json')).cenas, linha.cenas)
})

// O render de mentira deixa o que o de verdade deixa: o vídeo e o estado.
const renderDeMentira = (dir, gravar, etapa = 'pronta') => async () => {
  if (etapa === 'pronta') execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=s=64x64:r=60:d=3', '-f', 'lavfi', '-i', 'sine=d=3:r=48000', '-shortest', join(dir, 'edicao', 'rascunho.mp4')])
  await gravar('edicao/estado.json', { etapa, erro: etapa === 'erro' ? 'o render falhou' : '' })
  await gravar('edicao/editados.json', [])
}
const ateQue = async (ok) => { for (let i = 0; i < 100; i++) { if (await ok()) return true; await new Promise((r) => setTimeout(r, 100)) } return false }

test('com a voz no vídeo, o card vai sozinho até a Publicação, no volume final', async (t) => {
  const { pasta, dir, passo, ler, gravar } = await videoGravado(t, { aprovado: true })
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: renderDeMentira(dir, gravar) })
  assert.ok(await ateQue(async () => (await passo()) === 'publicacao'), await passo())
  assert.ok(Math.abs((await ler('edicao/volume.json')).lufs + 14) < 0.5)
})

test('render que falha segura o card, com o motivo; o vídeo pronto segue ao tentar de novo ou ao ligar', async (t) => {
  const { pasta, dir, passo, gravar } = await videoGravado(t, { aprovado: true })
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: renderDeMentira(dir, gravar, 'erro') })
  assert.equal(await passo(), 'ressincronizacao')
  await renderDeMentira(dir, gravar)()
  await retomarRascunhos(pasta)
  assert.ok(await ateQue(async () => (await passo()) === 'publicacao'), await passo())
})

test('aprovar o último capítulo já começa a finalizar; desfazer a aprovação não', async (t) => {
  const { pasta, passo } = await videoGravado(t)
  await aprovarVoz('c', 'horizontal', 'v', 0, { aprovar: false }, pasta)
  assert.equal(await passo(), 'gravacao')
  // Travado: o card passa para o próximo passo, que só começa ao destravar (o teste não ouve nem renderiza nada).
  await travarVideo('c', 'horizontal', 'v', true, pasta)
  await aprovarVoz('c', 'horizontal', 'v', 0, {}, pasta)
  assert.equal(await passo(), 'ressincronizacao')
})

test('áudio que não combina com o roteiro para a ressincronização sem tocar no vídeo', async (t) => {
  const { pasta, ler, gravar } = await videoGravado(t, { aprovado: true })
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  const antes = await ler('edicao/cap-01/linha.json')
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir: async (l) => { for (const w of l) await writeFile(w.saida, JSON.stringify({ palavras: falar('bolo de cenoura com chocolate') })) }, renderizarVideo: async () => assert.fail('não era para renderizar') })
  assert.equal((await ler('edicao/ressincronizacao.json')).etapa, 'erro')
  assert.deepEqual((await ler('edicao/cap-01/linha.json')).cenas, antes.cenas)
  assert.equal((await verGravacao('c', 'horizontal', 'v', pasta)).noVideo, false)
})

test('o que o Desfazer guarda passa para os tempos novos uma vez só', () => {
  const velhas = TEXTO.split(' ').map((p, k) => ({ p, i: k, f: k + 0.5 }))
  const novas = velhas.map((w) => ({ ...w, i: w.i / 2, f: w.f / 2 }))
  const lista = [{ cap: 1, tipo: 'cena', antes: { id: 'c2', inicio: 6, fim: 9, props: {} } }, { cap: 2, tipo: 'cena', antes: { id: 'c1', inicio: 6, fim: 9, props: {} } }]
  const uma = levarAlteracoes(lista, 1, 'h', velhas, 9, novas, 4.5)
  assert.deepEqual([uma[0].antes.inicio, uma[0].antes.fim, uma[1].antes.inicio], [3, 4.5, 6])
  assert.deepEqual(levarAlteracoes(uma, 1, 'h', velhas, 9, novas, 4.5), uma)
})

test('barulho junto da palavra: cortado o barulho, a palavra que continua no áudio conta como presente', () => {
  const frases = [{ n: 0, texto: 'Um aspecto.', tomadas: [{ id: 'a', partes: [], palavras: [[0], [1]], avisos: [], completa: true }] }]
  const ouvidas = [{ p: 'Um', i: 1, f: 1.58 }, { p: 'aspecto.', i: 1.58, f: 2.2 }]
  // fungada entre 1.0 e 1.37 cortada: o meio do tempo de "Um" (1.29) caiu no corte
  assert.deepEqual(situacao({ frases, ouvidas }, [{ de: 1.37, ate: 2.3, frase: 0 }]).dentro, [true, true])
  // cortada a palavra inteira, a margem do pedaço seguinte não a traz de volta
  assert.deepEqual(situacao({ frases, ouvidas }, [{ de: 1.5, ate: 2.3, frase: 0 }]).dentro, [false, true])
})

test('pausa que o Whisper junta à palavra: o começo dela vai para onde a voz começa', () => {
  const nivel = [...Array(100).fill(10), ...Array(30).fill(70)]
  const [so, junto] = noComecoDaFala([{ p: 'Só', i: 0.2, f: 1.3 }, { p: 'que', i: 1.0, f: 1.3 }], nivel, 44)
  assert.equal(so.i, 0.92)
  assert.equal(junto.i, 1.0)
  const comSobra = [...Array(26).fill(70), ...Array(74).fill(10), ...Array(30).fill(70)]
  assert.equal(noComecoDaFala([{ p: "Só", i: 0.2, f: 1.3 }], comSobra, 44)[0].i, 0.92)
})

test('capítulo aprovado é adiantado ainda na Gravação; no final não se renderiza de novo', async (t) => {
  const { pasta, dir, passo, ler, gravar } = await videoGravado(t, { aprovado: true })
  let renders = 0
  const render = async () => { renders++; await renderDeMentira(dir, gravar)() }
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: render, parcial: true })
  assert.equal(renders, 1)
  assert.equal(await passo(), 'gravacao')
  assert.deepEqual(await ler('edicao/ressincronizacao.json').then((e) => [e.etapa, e.renderizar]), ['parcial', false])
  assert.equal((await verGravacao('c', 'horizontal', 'v', pasta)).noVideo, true)
  assert.equal((await verGravacao('c', 'horizontal', 'v', pasta)).capitulos[0].travado, true)
  await assert.rejects(aprovarGravacao('c', 'horizontal', 'v', 0, { aprovar: false }, pasta), /travado/)
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: render })
  assert.equal(renders, 1)
  assert.ok(await ateQue(async () => (await passo()) === 'publicacao'), await passo())
})

test('capítulo travado é destravado só para imagem: a voz fica, o card sai da Publicação e volta', async (t) => {
  const { pasta, dir, passo, ler, gravar } = await videoGravado(t, { aprovado: true })
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: renderDeMentira(dir, gravar), parcial: true })
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 4, alcancado: 4 })
  await ressincronizar('c', 'horizontal', 'v', pasta, { ouvir, renderizarVideo: renderDeMentira(dir, gravar) })
  assert.ok(await ateQue(async () => (await passo()) === 'publicacao'), await passo())
  const cap = async () => (await verGravacao('c', 'horizontal', 'v', pasta)).capitulos[0]
  const cena = (await ler('edicao/cap-01/linha.json')).cenas[0]
  await assert.rejects(editarCena('c', 'horizontal', 'v', 0, cena.id, { props: {} }, pasta), /travado/)

  const aberto = await destravarCapitulo('c', 'horizontal', 'v', 0, pasta)
  assert.deepEqual([aberto.capitulos[0].travado, aberto.capitulos[0].corrigindo], [false, true])
  assert.equal(await passo(), 'render')
  assert.deepEqual([(await cap()).estado, (await cap()).noVideo], ['aprovado', true])
  await assert.rejects(aprovarGravacao('c', 'horizontal', 'v', 0, { aprovar: false }, pasta), /travado/)
  await assert.rejects(editarCena('c', 'horizontal', 'v', 0, cena.id, { inicio: cena.inicio + 0.2 }, pasta), /só para trocar imagem/)
  await assert.rejects(editarEntrada('c', 'horizontal', 'v', 0, null, pasta), /só para trocar imagem/)
  await gravar('video.json', { titulo: 'v', formato: 'horizontal', criado: '2026-01-01', atual: 6, alcancado: 6 })
  await assert.rejects(publicarVideo('c', 'horizontal', 'v', pasta), /destravado/)

  // Ligar a Oficina não fecha a correção; um render terminado fecha.
  await travarRenderizados('c', 'v', pasta)
  assert.equal((await cap()).travado, true)
  assert.equal((await destravarCapitulo('c', 'horizontal', 'v', 0, pasta)).capitulos[0].corrigindo, true)
  await travarRenderizados('c', 'v', pasta, { depoisDoRender: true })
  assert.equal((await destravarCapitulo('c', 'horizontal', 'v', 0, pasta)).capitulos[0].corrigindo, true)
  await travarDeNovo('c', 'horizontal', 'v', 0, pasta)
  assert.ok(await ateQue(async () => (await passo()) === 'publicacao'), await passo())
  assert.equal((await cap()).travado, true)
})
