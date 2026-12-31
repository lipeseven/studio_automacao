// Vertical com mais de um áudio: os arquivos se completam, o lote só é cortado inteiro e os originais ficam. Sem Whisper, sem Claude, com ffmpeg.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { sha } from '@studio/base'
import { aoEntrarNoPasso, limparRodando, marcarRodando, verVideo } from '@studio/videos'
import { ajusteAutomatico, aplicarAjuste, caminhoDaEscutaDoAjuste, caminhoDoAudio, cortarAudios, desfazerAjuste, editarAjuste, esperarCorte, ferramentasDoCorte, mudarAudios, receberAudio, verAjuste, verVoz, vozesDoVideo } from '@studio/voz'
import { cortarConjunto } from '../nucleo/voz/conjunto.mjs'
import { fundir, moverBorda, tirar, usarTomada } from '../nucleo/voz/pedacos.mjs'

aoEntrarNoPasso('rascunho', () => {})
const pasta = mkdtempSync(join(tmpdir(), 'oficina-varios-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const gravar = (arq, dado) => { mkdirSync(dirname(arq), { recursive: true }); writeFileSync(arq, typeof dado === 'string' ? dado : JSON.stringify(dado)) }
gravar(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal", "vertical"]\nfps = 60\n')

// "|" é uma pausa de 0,7 s; cada palavra dura 0,3 s.
const falar = (texto) => {
  let t = 0.5
  const palavras = texto.split(' ').flatMap((p) => { if (p === '|') { t += 0.7; return [] } const w = { p, i: +t.toFixed(3), f: +(t + 0.28).toFixed(3) }; t += 0.3; return [w] })
  return { palavras, duracao: +(t + 0.5).toFixed(3) }
}
const A = 'O carro saiu forte da largada.'
const B = 'Ninguém conseguiu acompanhar o ritmo dele.'
const C = 'No fim a vitória veio fácil.'
const ROTEIRO = `${A} ${B} ${C}`

// ---- só as contas
const juntar = (...textos) => { const fontes = textos.map(falar); const r = cortarConjunto(ROTEIRO.split(' '), fontes); return { ...r, fica: r.pedacos.flatMap((p) => r.ouvidas.filter((w) => (w.i + w.f) / 2 >= p.de && (w.i + w.f) / 2 <= p.ate)).map((w) => w.p).join(' ') } }

test('um arquivo completa o outro, em qualquer ordem', () => {
  for (const lista of [[`${A} | ${B}`, C], [C, `${A} | ${B}`], [`${A} | ${C}`, B], [B, `um dois gravando | ${A} | errei | ${C}`], [C, A, B]]) {
    const r = juntar(...lista)
    assert.equal(r.fica, ROTEIRO, lista.join(' + '))
    assert.deepEqual(r.faltam, [])
  }
})

test('frase repetida em dois arquivos: vale a última tomada completa', () => {
  const r = juntar(`${A} | ${B} | ${C}`, B)
  assert.equal(r.fica, ROTEIRO)
  const [, b] = r.pedacos
  assert.ok(b.de >= r.inicios[1], 'a do segundo arquivo')
  const s = juntar(`${A} | ${B} | ${C}`, 'Ninguém conseguiu | errei')
  assert.equal(s.fica, ROTEIRO)
  assert.ok(s.pedacos.every((p) => p.ate <= s.inicios[1]), 'a incompleta não derruba a completa')
  assert.equal(s.usados[1], 0)
})

test('frase partida entre dois arquivos aparece mesmo com eles fora de ordem', () => {
  const [x, y] = [`${A} | Ninguém conseguiu acompanhar`, `o ritmo dele. | ${C}`]
  assert.equal(juntar(x, y).fica, ROTEIRO)
  assert.equal(juntar(y, x).fica, ROTEIRO)
})

test('o que ninguém gravou é apontado; o título não falado, não', () => {
  assert.deepEqual(juntar(A, C).faltam, [B])
  const r = cortarConjunto(`Largada. ${ROTEIRO}`.split(' '), [falar(`${A} | ${B}`), falar(`${C} | que largada | pronto`)], new Set(['Largada.']))
  assert.deepEqual(r.faltam, [])
  assert.ok(!r.pedacos.some((p) => p.frase === 0), 'a palavra solta não vira o título')
})

// ---- com o card: o Whisper é trocado pelo texto que cada arquivo "fala"
const falas = new Map()
let ouvidos = []
let segurar = null
Object.assign(ferramentasDoCorte, {
  esperarMemoria: async () => true,
  enfileirar: (tarefa) => tarefa({ etapa() {}, nome() {} }),
  transcrever: async (trabalhos) => {
    await segurar
    for (const { audio, saida } of trabalhos) {
      const nome = basename(audio)
      const fala = falas.get(sha(readFileSync(audio)))
      if (nome.startsWith('original-')) ouvidos.push(fala?.nome)
      writeFileSync(saida, JSON.stringify(falar(fala?.texto ?? ROTEIRO)))
    }
  },
})
let serie = 0
const audio = (nome, texto) => {
  const arq = join(pasta, `${nome}-${serie}.wav`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=f=${300 + 10 * serie++}:d=${falar(texto).duracao}:r=16000`, arq], { windowsHide: true })
  const conteudo = readFileSync(arq)
  falas.set(sha(conteudo), { nome, texto })
  return conteudo
}
function card(id, voz) {
  const dir = join(pasta, 'c', 'vertical', 'dados', 'videos', id)
  gravar(join(dir, 'video.json'), { titulo: id, formato: 'vertical', criado: '2026-01-01', esteira: 'vertical', atual: 0, alcancado: 0 })
  gravar(join(dir, 'roteiro', 'roteiro.md'), `${ROTEIRO}\n`)
  gravar(join(dir, 'roteiro', 'estado.json'), { etapa: 'aprovado' })
  if (voz) gravar(join(dir, 'voz', 'voz.json'), voz)
  ouvidos = []
  return dir
}
const passo = async (id) => { const v = await verVideo('c', 'vertical', id, pasta); return v.passos[v.atual].id }
const voz = (id) => verVoz('c', 'vertical', id, pasta)
const mandar = (id, nome, conteudo, opcoes) => receberAudio('c', 'vertical', id, `${nome}.wav`, conteudo, pasta, opcoes)
const lote = { aguardar: true }
const cortar = (id) => cortarAudios('c', 'vertical', id, pasta)
const terminar = async (id) => { for (let c = esperarCorte('c', id); c; c = esperarCorte('c', id)) await c }

test('lote: nada é cortado antes do último, e os dois juntos levam o card ao Rascunho', async () => {
  const dir = card('lote')
  const [um, dois] = [audio('um', `${A} | ${B}`), audio('dois', C)]
  await mandar('lote', 'dois', dois, { ...lote, gravado: Date.parse('2026-02-02') })
  const v = await mandar('lote', 'um', um, { ...lote, gravado: Date.parse('2026-02-01') })
  assert.deepEqual(v.arquivos.map((a) => a.nome), ['um.wav', 'dois.wav'], 'na ordem da gravação, não na do envio')
  assert.equal(v.pendente, true)
  assert.equal(v.gerando, false)
  assert.deepEqual(ouvidos, [])
  await cortar('lote')
  await terminar('lote')
  const fim = await voz('lote')
  assert.equal(fim.erro, '')
  assert.equal(fim.pronta, true)
  assert.deepEqual(fim.avisos, [])
  assert.ok(fim.arquivos.every((a) => a.usado > 1 && a.duracao >= a.usado), JSON.stringify(fim.arquivos))
  assert.equal(await passo('lote'), 'rascunho')
  assert.ok(existsSync(await caminhoDoAudio('c', 'lote', 0, pasta)))
  assert.ok(!readdirSync(join(dir, 'voz')).some((a) => a.startsWith('.juntos')))
  for (const c of [um, dois]) assert.ok(readFileSync(join(dir, 'voz', `original-${sha(c).slice(0, 8)}.wav`)).equals(c), 'original intacto')
})

test('recusado por frase não gravada: o complemento resolve e só ele é ouvido', async () => {
  card('falta')
  await mandar('falta', 'um', audio('um', `${A} | ${C}`))
  await terminar('falta')
  assert.match((await voz('falta')).erro, /Faltou gravar: "Ninguém conseguiu/)
  assert.equal(await passo('falta'), 'roteiro')
  await mandar('falta', 'extra', audio('extra', B))
  await terminar('falta')
  assert.equal((await voz('falta')).erro, '')
  assert.equal(await passo('falta'), 'rascunho')
  assert.deepEqual(ouvidos, ['um', 'extra'])
})

test('complemento enviado durante o corte entra no seguinte, sem recusar nem avançar antes', async () => {
  card('durante')
  let soltar
  segurar = new Promise((ok) => (soltar = ok))
  await mandar('durante', 'um', audio('um', `${A} | ${B}`))
  const v = await mandar('durante', 'dois', audio('dois', C))
  assert.equal(v.gerando, true)
  assert.equal(v.depois, true)
  soltar()
  segurar = null
  await terminar('durante')
  const fim = await voz('durante')
  assert.deepEqual([fim.erro, fim.pronta, fim.arquivos.length, fim.pendente], ['', true, 2, false])
  assert.equal(await passo('durante'), 'rascunho')
})

test('áudio enviado no formato antigo vale, e aceita complemento, tirar, desfazer, repetido e substituir', async () => {
  const antigo = audio('antigo', ROTEIRO)
  const hash = sha(antigo)
  const dir = card('velho', { enviado: { arquivo: 'original-velho.wav', nome: 'antigo.wav', hash, em: '2026-01-02T00:00:00.000Z' }, capitulos: [{ n: 0, hash: sha(`enviada|${hash}|${ROTEIRO}`), arquivo: 'voz.flac', duracao: 2 }] })
  writeFileSync(join(dir, 'voz', 'original-velho.wav'), antigo)
  writeFileSync(join(dir, 'voz', 'voz.flac'), 'x')
  let v = await voz('velho')
  assert.deepEqual([v.pronta, v.arquivo.nome, v.arquivos.length, v.pendente], [true, 'antigo.wav', 1, false])
  v = await mandar('velho', 'de novo', antigo, lote)
  assert.deepEqual([v.repetido, v.arquivos.length, v.pendente], [true, 1, false])
  const novo = audio('novo', B)
  v = await mandar('velho', 'novo', novo, lote)
  assert.deepEqual([v.pronta, v.arquivos.length, v.pendente], [true, 2, true], 'até o corte, vale o anterior')
  v = await mudarAudios('c', 'vertical', 'velho', { ordem: [sha(novo), hash] }, pasta)
  assert.equal(v.arquivos[0].nome, 'novo.wav')
  await assert.rejects(mudarAudios('c', 'vertical', 'velho', { ordem: [hash, hash] }, pasta), /mudou/)
  v = await mudarAudios('c', 'vertical', 'velho', { tirar: hash }, pasta)
  assert.deepEqual(v.arquivos.map((a) => a.nome), ['novo.wav'])
  assert.ok(existsSync(join(dir, 'voz', 'original-velho.wav')))
  v = await mudarAudios('c', 'vertical', 'velho', { desfazer: true }, pasta)
  assert.deepEqual([v.arquivos.map((a) => a.nome), v.pendente], [['antigo.wav'], false])
  v = await mandar('velho', 'outro', audio('outro', ROTEIRO), { ...lote, substituir: true })
  assert.deepEqual(v.arquivos.map((a) => a.nome), ['outro.wav'])
  await cortar('velho')
  await terminar('velho')
  assert.equal(await passo('velho'), 'rascunho')
  assert.equal((await voz('velho')).arquivo.nome, 'outro.wav')
})

// ---- o corte ajustado à mão
const ajuste = (id) => verAjuste('c', 'vertical', id, pasta)
const editar = (id, pedacos, revisao) => editarAjuste('c', 'vertical', id, { pedacos, revisao }, pasta)
const aplicar = (id, opcoes) => aplicarAjuste('c', 'vertical', id, opcoes, pasta)
const vozDe = async (id) => (await vozesDoVideo('c', id, pasta)).get(0)
async function comDois(id) {
  const dir = card(id)
  const [um, dois] = [audio('um', `${A} | ${B}`), audio('dois', `${B} | ${C}`)]
  await mandar(id, 'um', um, { ...lote, gravado: Date.parse('2026-02-01') })
  await mandar(id, 'dois', dois, { ...lote, gravado: Date.parse('2026-02-02') })
  await cortar(id)
  await terminar(id)
  assert.equal(await passo(id), 'rascunho')
  return { dir, um, dois }
}

test('ajuste no Rascunho: escolher o arquivo de uma frase, arrastar borda, desfazer e aplicar', async () => {
  const { dir, um, dois } = await comDois('ajuste')
  const antes = await vozDe('ajuste')
  const a = await ajuste('ajuste')
  assert.deepEqual([a.arquivos.map((x) => x.nome), a.aprovado, a.automatico, a.desfazer], [['um.wav', 'dois.wav'], true, true, 0])
  assert.ok(existsSync(await caminhoDaEscutaDoAjuste('c', 'ajuste', pasta)))
  const frase = a.frases[1]
  assert.equal(frase.tomadas.length, 2, 'uma em cada arquivo')
  const segundo = a.arquivos[1].desde
  assert.ok(a.pedacos.find((p) => p.frase === 1).ate > segundo + 1)
  // A frase 2 passa a vir do primeiro arquivo; depois uma borda do segundo é arrastada.
  let r = await editar('ajuste', usarTomada(a.pedacos, 1, frase.tomadas[0]), a.revisao)
  assert.ok(r.pedacos.find((p) => p.frase === 1).ate < segundo)
  assert.deepEqual([r.aprovado, r.desfazer], [false, 1])
  await assert.rejects(editar('ajuste', a.pedacos, a.revisao), /outra janela/)
  const trechos = fundir(r.pedacos)
  const alvo = trechos.at(-1).ate - 0.2
  r = await editar('ajuste', moverBorda(r.pedacos, trechos.length - 1, 'ate', alvo, a.duracao), r.revisao)
  assert.ok(Math.abs(r.pedacos.at(-1).ate - alvo) < 0.002)
  assert.deepEqual(await vozDe('ajuste'), antes, 'até aplicar, o vídeo segue com a voz que tinha')
  assert.equal((await voz('ajuste')).ajuste.pendente, true)
  const curto = r.pedacos
  assert.equal((await desfazerAjuste('c', 'vertical', 'ajuste', pasta)).desfazer, 1)
  r = await editar('ajuste', curto, (await ajuste('ajuste')).revisao)
  // Com trabalho rodando, recusa e guarda o ajuste.
  marcarRodando('c', 'ajuste', 'rascunho', 'O Diretor está escrevendo')
  await assert.rejects(aplicar('ajuste'), /trabalho rodando agora \(O Diretor está escrevendo\)/)
  limparRodando('c', 'ajuste', 'O Diretor está escrevendo')
  const feito = await aplicar('ajuste', { revisao: r.revisao })
  assert.deepEqual([feito.mudou, feito.aprovado], [true, true])
  const depois = await vozDe('ajuste')
  assert.notEqual(depois.hash, antes.hash, 'a identidade da voz muda: direção e montagem percebem')
  assert.ok(existsSync(depois.arquivo) && !existsSync(antes.arquivo))
  const v = await voz('ajuste')
  assert.deepEqual([v.pronta, v.ajuste.pendente, v.capitulos.length], [true, false, 1])
  assert.ok(Math.abs(v.duracao - curto.reduce((t, p) => t + p.ate - p.de, 0)) < 1)
  assert.equal(await passo('ajuste'), 'rascunho')
  assert.equal((await aplicar('ajuste')).mudou, false, 'aplicar de novo não refaz nada')
  for (const c of [um, dois]) assert.ok(readFileSync(join(dir, 'voz', `original-${sha(c).slice(0, 8)}.wav`)).equals(c), 'original intacto')
  // Voltar ao automático e aplicar: outra voz, de novo.
  assert.equal((await ajusteAutomatico('c', 'vertical', 'ajuste', pasta)).automatico, true)
  await aplicar('ajuste')
  assert.notEqual((await vozDe('ajuste')).hash, depois.hash)
})

test('complemento depois do ajuste: a frase mexida à mão continua como ele deixou', async () => {
  await comDois('herda')
  const a = await ajuste('herda')
  const r = await editar('herda', usarTomada(a.pedacos, 1, a.frases[1].tomadas[0]), a.revisao)
  const dele = r.pedacos.find((p) => p.frase === 1)
  await mandar('herda', 'tres', audio('tres', C), { gravado: Date.parse('2026-02-03') })
  await terminar('herda')
  const b = await ajuste('herda')
  assert.equal(b.arquivos.length, 3)
  assert.ok(b.revisao > r.revisao)
  const agora = b.pedacos.find((p) => p.frase === 1)
  assert.equal(agora.de, dele.de)
  assert.ok(Math.abs(agora.ate - Math.min(dele.ate, a.arquivos[0].duracao)) < 0.01, 'o silêncio entre os arquivos não vem junto')
  assert.ok(b.pedacos.find((p) => p.frase === 2).de >= b.arquivos[2].desde - 0.15, 'a frase regravada vem do complemento')
  assert.equal(b.aprovado, true, 'o corte novo já está no vídeo')
})

test('card cortado antes de o ajuste existir abre sem reenviar nem ouvir de novo; frase faltando pede confirmação', async () => {
  const { dir } = await comDois('antigo')
  rmSync(join(dir, 'voz', 'faixa'), { recursive: true })
  assert.deepEqual((await voz('antigo')).ajuste, { revisao: 0, pendente: false, aplicando: '' })
  const antes = ouvidos.length
  const a = await ajuste('antigo')
  assert.deepEqual([ouvidos.length, a.aprovado], [antes, true])
  const p = a.pedacos.find((x) => x.frase === 1)
  await editar('antigo', tirar(a.pedacos, p.de, p.ate), a.revisao)
  await assert.rejects(aplicar('antigo'), /Falta 1 frase/)
  assert.equal((await aplicar('antigo', { mesmoFaltando: true })).mudou, true)
  await assert.rejects(editar('antigo', [], a.revisao + 1), /sem áudio nenhum/)
})

test('corte recusado por frase que ele gravou de outro jeito: o ajuste aplicado leva o card adiante', async () => {
  card('recusado')
  await mandar('recusado', 'um', audio('um', `${A} | ${C}`))
  await terminar('recusado')
  assert.match((await voz('recusado')).erro, /Faltou gravar/)
  await ajuste('recusado')
  await aplicar('recusado', { mesmoFaltando: true })
  assert.deepEqual([(await voz('recusado')).erro, await passo('recusado')], ['', 'rascunho'])
})
