// Telemetria do F1 horizontal e o gancho de dados do núcleo. Sem rede, sem Claude e sem render.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { camposDaPeca } from '../nucleo/edicao/campos.mjs'
import { conferirDados, fornecedorDoCanal, prepararDados, textoDosDados } from '../nucleo/edicao/dados.mjs'
import * as telemetria from '../canais/f1/horizontal/telemetria/index.mjs'
import { criarCatraca, criarCliente } from '../canais/f1/horizontal/telemetria/openf1.mjs'

const CANAIS = fileURLToPath(new URL('../canais/', import.meta.url))
const pasta = async (corpo) => { const d = await mkdtemp(join(tmpdir(), 'telemetria-')); try { await corpo(d) } finally { await rm(d, { recursive: true, force: true }) } }
const resposta = (status, corpo, cabecalhos = {}) => ({ ok: status < 400, status, headers: new Headers(cabecalhos), json: async () => corpo })
const semEspera = { catraca: async () => {}, esperar: async () => {} }

// Uma "OpenF1" de mentira: pista circular, volta de 80 s, dois pilotos, o segundo com o começo de volta 0,3 s adiantado.
const T0 = Date.parse('2024-04-06T06:00:00.000Z')
const VOLTA = 80
const velocidade = (t) => 200 + 100 * Math.cos((2 * Math.PI * t) / VOLTA)
const amostras = (numero, inicioReal, corpo) => Array.from({ length: 340 }, (_, i) => { const t = -4 + i * 0.27; return { date: new Date(inicioReal + t * 1000).toISOString(), driver_number: numero, ...corpo(t) } })
const FALSA = {
  meetings: [{ meeting_key: 1, meeting_name: 'Japanese Grand Prix', location: 'Suzuka', circuit_short_name: 'Suzuka', country_name: 'Japan' }, { meeting_key: 2, meeting_name: 'Miami Grand Prix', location: 'Miami', circuit_short_name: 'Miami', country_name: 'United States' }, { meeting_key: 3, meeting_name: 'Las Vegas Grand Prix', location: 'Las Vegas', circuit_short_name: 'Las Vegas', country_name: 'United States' }],
  sessions: [{ session_key: 9, session_name: 'Qualifying', circuit_short_name: 'Suzuka', date_start: '2024-04-06T06:00:00+00:00' }],
  drivers: [{ driver_number: 1, name_acronym: 'VER', full_name: 'Max VERSTAPPEN', last_name: 'Verstappen', team_name: 'Red Bull Racing', team_colour: '3671C6' }, { driver_number: 4, name_acronym: 'NOR', full_name: 'Lando NORRIS', last_name: 'Norris', team_name: 'McLaren', team_colour: 'FF8000' }],
}
function openf1({ buraco = false } = {}) {
  const pedidos = []
  const rede = async (endereco) => {
    const u = decodeURIComponent(endereco)
    pedidos.push(u)
    const caminho = u.match(/v1\/(\w+)/)[1]
    if (FALSA[caminho]) return resposta(200, FALSA[caminho])
    const numero = Number(u.match(/driver_number=(\d+)/)[1])
    const real = T0 + numero * 100_000
    if (caminho === 'laps') return resposta(200, [
      { lap_number: 1, lap_duration: null, date_start: null },
      { lap_number: 2, lap_duration: 95, date_start: new Date(real - 200_000).toISOString() },
      { lap_number: 3, lap_duration: VOLTA, date_start: new Date(real - (numero === 4 ? 300 : 0)).toISOString() },
    ])
    if (caminho === 'car_data') return resposta(200, amostras(numero, real, (t) => ({ speed: velocidade(t), throttle: t > 10 && t < 10.3 ? 104 : 100, brake: 0, n_gear: 8, rpm: 11000 })).filter((_, i) => !buraco || i < 100 || i > 130))
    return resposta(200, amostras(numero, real, (t) => ({ x: 5000 * Math.cos((2 * Math.PI * t) / VOLTA), y: 5000 * Math.sin((2 * Math.PI * t) / VOLTA) })))
  }
  return { rede, pedidos }
}
const PEDIDO = { ano: 2024, gp: 'Suzuka', sessao: 'Qualifying', pilotos: ['VER', 'Norris'], volta: 'rapida' }

test('telemetria: a volta mais rápida sai com os números da fonte e os começos no mesmo ponto da pista', () => pasta(async (d) => {
  const { rede, pedidos } = openf1()
  const r = await telemetria.buscar(PEDIDO, { guardar: d, buscarNaRede: rede, ...semEspera })
  const [ver, nor] = r.dados.pilotos
  assert.deepEqual([ver.sigla, ver.volta, ver.tempo, ver.cor], ['VER', 3, VOLTA, '#3671C6'])
  assert.equal(nor.sigla, 'NOR')
  assert.ok(Math.abs(nor.acerto - 0.3) < 0.03, `acerto de ${nor.acerto} s`)
  for (const p of [ver, nor]) {
    assert.deepEqual([p.serie.t[0], p.serie.d[0], p.serie.t.at(-1), p.serie.d.at(-1)], [0, 0, VOLTA, 1])
    p.serie.t.forEach((t, i) => assert.ok(Math.abs(p.serie.velocidade[i] - velocidade(t)) < 1, `${p.sigla} em ${t} s`))
  }
  assert.ok(ver.serie.acelerador.includes(null) && !ver.serie.acelerador.includes(104), 'sinal que falhou fica vazio')
  const n = pedidos.length
  await telemetria.buscar(PEDIDO, { guardar: d, buscarNaRede: async () => { throw new Error('não era para usar a rede') }, ...semEspera })
  assert.equal(n, 9)
}))

test('telemetria: sem dado não há gráfico', () => pasta(async (d) => {
  const buscar = (p, rede = openf1().rede) => telemetria.buscar({ ...PEDIDO, ...p }, { guardar: join(d, Math.random().toString(36)), buscarNaRede: rede, ...semEspera })
  await assert.rejects(buscar({ ano: 2019 }), /2023 em diante/)
  await assert.rejects(buscar({ gp: 'Interlagos' }), /Não achei/)
  await assert.rejects(buscar({ gp: 'United States' }), /Miami Grand Prix, Las Vegas Grand Prix/)
  await assert.rejects(buscar({ pilotos: ['SEN'] }), /não está nesta sessão/)
  await assert.rejects(buscar({ volta: 1 }), /não tem a volta 1/)
  await assert.rejects(buscar({}, openf1({ buraco: true }).rede), /faltam .* s seguidos/)
}))

test('openf1: espera no limite, tenta de novo e explica a recusa', () => pasta(async (d) => {
  let n = 0
  const pausas = []
  const pedir = criarCliente({ guardar: d, catraca: async () => {}, esperar: async (ms) => pausas.push(ms), buscarNaRede: async () => (++n === 1 ? resposta(429, {}, { 'retry-after': '7' }) : n === 2 ? resposta(503, null) : resposta(200, [{ a: 1 }])) })
  assert.deepEqual(await pedir('laps', ['session_key=1']), [{ a: 1 }])
  assert.deepEqual(pausas, [7000, 5000])
  const recusa = (status, corpo) => criarCliente({ guardar: d, ...semEspera, buscarNaRede: async () => resposta(status, corpo) })('sessions', ['year=2024'])
  await assert.rejects(recusa(404, { detail: 'No results found.' }), /não tem esse dado/)
  await assert.rejects(recusa(401, { detail: 'live' }), /recusou o acesso gratuito/)
}))

test('openf1: a catraca não passa de 27 pedidos por minuto', async () => {
  let relogio = 0
  const horas = []
  const catraca = criarCatraca({ agora: () => relogio, esperar: async (ms) => { relogio += ms } })
  for (let i = 0; i < 60; i++) { await catraca(); horas.push(relogio) }
  horas.forEach((h, i) => { if (i) assert.ok(h - horas[i - 1] >= 400); if (i >= 27) assert.ok(h - horas[i - 27] >= 60_000) })
})

test('dados do vídeo: pede uma vez, guarda, avisa o erro e entrega só ao capítulo certo', () => pasta(async (d) => {
  const dir = join(d, 'edicao')
  let buscas = 0
  let perguntas = 0
  const fornecedor = { nome: 'Fonte', versao: 1, instrucoes: 'x', rotulo: (p) => p.q, buscar: async (p, { avisar }) => { buscas++; avisar('indo', 50); if (p.q === 'ruim') throw new Error('não existe'); return { nome: 'Série Á', dados: { v: [1, 2] }, resumo: 'dois números', pecas: ['grafico'] } } }
  const atividade = []
  const chamar = (extra = {}) => prepararDados({ canal: { id: 'c' }, dir, fornecedor, capitulos: [{ n: 0, titulo: 'A', takes: [{ id: 't1', texto: 'a' }] }, { n: 1, titulo: 'B', takes: [{ id: 't2', texto: 'b' }] }], registrar: async (t, tipo) => atividade.push([tipo, t]),
    perguntar: async () => { perguntas++; return 'ok {"pedidos":[{"capitulo":0,"trecho":"t1","pedido":{"q":"bom"}},{"capitulo":1,"trecho":"t2","pedido":{"q":"ruim"}},{"capitulo":5,"trecho":"zz","pedido":{"q":"fora"}}]}' }, ...extra })
  const r = await chamar()
  assert.equal(r.length, 2)
  assert.match(r[0].arquivo, /^dados\/serie-a-[0-9a-f]{8}\.json$/)
  assert.deepEqual(JSON.parse(await readFile(join(dir, 'public', r[0].arquivo), 'utf8')), { v: [1, 2] })
  assert.equal(r[1].erro, 'não existe')
  assert.ok(atividade.some(([tipo, t]) => tipo === 'aviso' && t.includes('não existe')))
  assert.ok(textoDosDados(r, 0).includes(r[0].arquivo) && !textoDosDados(r, 0).includes('SEM DADO') && textoDosDados(r, 1).includes('SEM DADO') && textoDosDados(r, 2) === '')
  await chamar({ perguntar: null })
  assert.deepEqual([perguntas, buscas], [1, 3], 'o que deu certo não é buscado de novo; o que falhou é')
  const pub = join(dir, 'public')
  assert.deepEqual(conferirDados({ cenas: [{ id: 'a', props: { dados: r[0].arquivo } }] }, pub), [])
  assert.equal(conferirDados({ cenas: [{ id: 'a', props: { dados: 'dados/inventado.json' } }] }, pub).length, 1)
}))

test('dados do vídeo: Diretor que falha não derruba a montagem', () => pasta(async (d) => {
  const avisos = []
  assert.deepEqual(await prepararDados({ canal: { id: 'c' }, dir: d, fornecedor: { nome: 'F', instrucoes: '' }, capitulos: [], perguntar: async () => { throw new Error('cota') }, registrar: async (t) => avisos.push(t) }), [])
  assert.match(avisos[0], /cota/)
}))

test('fornecedor: só o formato que declara, e só de dentro da pasta do canal', () => pasta(async (d) => {
  await mkdir(join(d, 'c'))
  await writeFile(join(d, 'fora.mjs'), '')
  const canal = (dados) => ({ id: 'c', formatos: ['horizontal', 'vertical'], dados })
  assert.equal(await fornecedorDoCanal(canal(undefined), 'horizontal', d), null)
  assert.equal(await fornecedorDoCanal(canal({ horizontal: { fornecedor: 'x.mjs' } }), 'vertical', d), null)
  await assert.rejects(fornecedorDoCanal(canal({ horizontal: { fornecedor: '../fora.mjs' } }), 'horizontal', d), /dentro da pasta/)
  await assert.rejects(fornecedorDoCanal(canal({ horizontal: { fornecedor: 'x.mjs' } }), 'horizontal', d), /não existe/)
}))

test('peças de telemetria declaram os campos e não herdam a letra', async () => {
  for (const id of ['telemetria-velocidade', 'telemetria-tracado']) {
    const casa = join(CANAIS, 'f1', 'src', 'pecas', id)
    const campos = await camposDaPeca(join(casa, 'peca.tsx'))
    assert.ok(campos.dados && campos.imagem && campos.tempoDestaque, id)
    const { ajuda } = JSON.parse(await readFile(join(casa, 'peca.json'), 'utf8'))
    for (const k of Object.keys(ajuda)) assert.ok(campos[k], `${id}: dica de campo que não existe (${k})`)
  }
  assert.ok(existsSync(join(CANAIS, 'f1', 'horizontal', 'telemetria', 'desenho.tsx')))
})
