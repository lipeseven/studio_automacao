// Fornecedor de dados do F1 horizontal: telemetria de voltas reais, pela OpenF1 (declarado em [dados.horizontal] do canal.toml).
// Contrato com o núcleo (nucleo/edicao/dados.mjs): nome, versao, instrucoes, rotulo(pedido) e buscar(pedido, { guardar, avisar }).
// Nada é inventado: volta sem telemetria, ou com buraco grande, vira erro com o motivo e o vídeo fica sem gráfico.
import { semAcento } from '@studio/base'
import { criarCliente, SemDado } from './openf1.mjs'

export const nome = 'Telemetria'
export const versao = 1 // muda quando o formato do arquivo muda: refaz o que foi guardado
const FONTE = 'OpenF1 (openf1.org)'
const PRIMEIRO_ANO = 2023
const MAX_PILOTOS = 3
const MARGEM = 1500 // ms antes e depois da volta, para interpolar o valor exato na linha de chegada
const MAIOR_BURACO = 2.5 // s sem amostra; acima disso o traço seria inventado
const MINIMO_POR_SEGUNDO = 2 // a OpenF1 dá cerca de 3,7

export const instrucoes = `Telemetria real de voltas de Fórmula 1 (velocidade, acelerador, freio, marcha, rotação e posição na pista), de ${PRIMEIRO_ANO} em diante.
Peça só quando a frase compara ou explica algo que a telemetria de UMA volta mostra: velocidade de reta ou de curva, ponto de freada, onde um piloto ganha do outro, o desenho da pista. Não serve para consumo, asa, pressão, temperatura de pneu nem para anos antes de ${PRIMEIRO_ANO}.
Use só ano, prova, sessão e pilotos que o roteiro diz ou que o contexto deixa sem dúvida; na dúvida, não peça.
Formato do pedido: {"ano":2024,"gp":"Suzuka","sessao":"Qualifying","pilotos":["VER","NOR"],"volta":"rapida"}
- gp: circuito, cidade ou nome do Grande Prêmio em inglês (Suzuka, Monza, Miami, Las Vegas, "Japanese Grand Prix").
- sessao: Practice 1, Practice 2, Practice 3, Qualifying, Sprint Qualifying (em 2023, Sprint Shootout), Sprint ou Race.
- pilotos: de 1 a ${MAX_PILOTOS}, pela sigla de três letras.
- volta: "rapida" (a mais rápida de cada um na sessão) ou o número da volta.`

const SESSOES = { 'practice 1': 'Treino livre 1', 'practice 2': 'Treino livre 2', 'practice 3': 'Treino livre 3', qualifying: 'Classificação', 'sprint qualifying': 'Classificação da sprint', 'sprint shootout': 'Classificação da sprint', sprint: 'Sprint', race: 'Corrida' }

export const rotulo = (p) => `${[p?.pilotos].flat().filter(Boolean).join(' x ')}, ${p?.gp} ${p?.ano}, ${p?.sessao}`

function conferirPedido(p) {
  const ano = Number(p?.ano)
  if (!Number.isInteger(ano) || ano < PRIMEIRO_ANO) throw new SemDado(`A OpenF1 só tem dados de ${PRIMEIRO_ANO} em diante (pedido: ${p?.ano}).`)
  const gp = String(p.gp ?? '').trim()
  const sessao = String(p.sessao ?? '').trim()
  const pilotos = [...new Set([p.pilotos].flat().map((x) => String(x ?? '').trim()).filter(Boolean))]
  if (!gp || !sessao) throw new Error('O pedido de telemetria precisa de prova e sessão.')
  if (!pilotos.length || pilotos.length > MAX_PILOTOS) throw new Error(`O pedido de telemetria precisa de 1 a ${MAX_PILOTOS} pilotos.`)
  const volta = p.volta === undefined || p.volta === 'rapida' ? 'rapida' : Number(p.volta)
  if (volta !== 'rapida' && !(Number.isInteger(volta) && volta > 0)) throw new Error(`Volta inválida: ${p.volta}.`)
  return { ano, gp, sessao, pilotos, volta }
}

// A prova pedida, sem adivinhar: nome que serve a duas (Estados Unidos tem três) é erro com a lista.
export function acharProva(provas, gp) {
  const alvo = semAcento(gp)
  const nomes = (m) => [m.circuit_short_name, m.location, m.meeting_name, m.country_name].map((x) => semAcento(x ?? ''))
  let achadas = provas.filter((m) => nomes(m).includes(alvo))
  if (!achadas.length) achadas = provas.filter((m) => nomes(m).some((n) => n && n.includes(alvo)))
  // Os testes de pré-temporada usam o mesmo circuito de uma prova; só valem quando pedidos pelo nome.
  if (achadas.length > 1 && !/test/.test(alvo)) achadas = achadas.filter((m) => !/test/i.test(m.meeting_name ?? ''))
  if (!achadas.length) throw new SemDado(`Não achei "${gp}" entre as provas do ano na OpenF1.`)
  if (achadas.length > 1) throw new Error(`"${gp}" serve a mais de uma prova: ${achadas.map((m) => m.meeting_name).join(', ')}. Diga o circuito.`)
  return achadas[0]
}

export function acharPiloto(pilotos, quem) {
  const alvo = semAcento(quem)
  const p = pilotos.find((x) => semAcento(x.name_acronym ?? '') === alvo || String(x.driver_number) === alvo)
    ?? pilotos.find((x) => semAcento(x.last_name ?? '') === alvo || semAcento(x.full_name ?? '') === alvo)
  if (!p) throw new SemDado(`O piloto "${quem}" não está nesta sessão. Estão: ${pilotos.map((x) => x.name_acronym).join(', ')}.`)
  return p
}

export function escolherVolta(voltas, volta, sigla) {
  const boas = voltas.filter((v) => v.lap_duration > 0 && v.date_start)
  if (volta === 'rapida') {
    if (!boas.length) throw new SemDado(`${sigla} não tem volta cronometrada nesta sessão.`)
    return boas.reduce((a, b) => (b.lap_duration < a.lap_duration ? b : a))
  }
  const v = boas.find((x) => x.lap_number === volta)
  if (!v) throw new SemDado(`${sigla} não tem a volta ${volta} cronometrada nesta sessão.`)
  return v
}

// Recorta a volta e põe um ponto exato no começo e no fim (interpolado entre as duas amostras vizinhas). O resto são as amostras como vieram.
function recortar(linhas, inicio, duracao, campos, oque) {
  const todas = linhas.map((x) => ({ ...x, t: (Date.parse(x.date) - inicio) / 1000 })).filter((x) => Number.isFinite(x.t) && campos.every((c) => Number.isFinite(x[c]))).sort((a, b) => a.t - b.t)
  const pontos = todas.filter((x, i) => i === 0 || x.t > todas[i - 1].t)
  const em = (t) => {
    const k = pontos.findIndex((x) => x.t >= t)
    if (k < 0 || (k === 0 && pontos[0].t > t)) return null
    const b = pontos[k]
    const a = pontos[Math.max(0, k - 1)]
    const r = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t)
    return { t, ...Object.fromEntries(campos.map((c) => [c, a[c] + (b[c] - a[c]) * r])) }
  }
  const dentro = pontos.filter((x) => x.t > 0 && x.t < duracao)
  const pontas = [em(0), em(duracao)]
  if (!pontas[0] || !pontas[1] || dentro.length < duracao * MINIMO_POR_SEGUNDO) throw new SemDado(`${oque}: a volta está incompleta na OpenF1 (${dentro.length} amostras em ${duracao.toFixed(1)} s).`)
  const saida = [pontas[0], ...dentro, pontas[1]]
  const buraco = Math.max(...saida.slice(1).map((x, i) => x.t - saida[i].t))
  if (buraco > MAIOR_BURACO) throw new SemDado(`${oque}: faltam ${buraco.toFixed(1)} s seguidos de amostras no meio da volta.`)
  return saida
}

// O começo de volta da OpenF1 é aproximado (a diferença entre dois pilotos chega a uns 0,3 s, 20 m de pista) e isso falsearia a comparação de
// quem freia antes. O começo dos outros pilotos vai para o instante em que passam no mesmo ponto da pista em que o primeiro começou.
const MAIOR_ACERTO = 1 // s
export function acertarInicio(referencia, outro) {
  const lugar = (posicao, ms) => {
    const p = posicao.map((x) => ({ x: x.x, y: x.y, ms: Date.parse(x.date) })).sort((a, b) => a.ms - b.ms)
    const k = p.findIndex((x) => x.ms >= ms)
    if (k < 1) return null
    const r = (ms - p[k - 1].ms) / (p[k].ms - p[k - 1].ms || 1)
    return { x: p[k - 1].x + (p[k].x - p[k - 1].x) * r, y: p[k - 1].y + (p[k].y - p[k - 1].y) * r }
  }
  const alvo = lugar(referencia.posicao, Date.parse(referencia.volta.date_start))
  const inicio = Date.parse(outro.volta.date_start)
  let melhor = { ms: 0, longe: Infinity }
  for (let ms = -MAIOR_ACERTO * 1000; alvo && ms <= MAIOR_ACERTO * 1000; ms += 10) {
    const p = lugar(outro.posicao, inicio + ms)
    const longe = p ? Math.hypot(p.x - alvo.x, p.y - alvo.y) : Infinity
    if (longe < melhor.longe) melhor = { ms, longe }
  }
  return Math.abs(melhor.ms) < MAIOR_ACERTO * 1000 ? melhor.ms : 0 // no limite da janela não achou o ponto: fica como veio
}

const casas = (x, n) => Math.round(x * 10 ** n) / 10 ** n

// Uma volta de um piloto, em listas paralelas. `d` é a fração da volta (0 a 1), da velocidade somada no tempo.
export function montarVolta({ piloto, volta, carro, posicao, acerto = 0 }) {
  const inicio = Date.parse(volta.date_start) + acerto
  const sigla = piloto.name_acronym
  const s = recortar(carro, inicio, volta.lap_duration, ['speed'], sigla)
  const soma = [0]
  for (let i = 1; i < s.length; i++) soma.push(soma[i - 1] + ((s[i].speed + s[i - 1].speed) / 2 / 3.6) * (s[i].t - s[i - 1].t))
  const total = soma.at(-1)
  if (!(total > 1000)) throw new SemDado(`${sigla}: a velocidade desta volta veio zerada da OpenF1.`)
  // Os outros canais podem faltar numa amostra (o acelerador vem 104 quando o sinal falha): ali fica vazio, nunca um chute.
  const canal = (campo, max) => s.map((x) => (Number.isFinite(x[campo]) && x[campo] >= 0 && x[campo] <= max ? x[campo] : null))
  const lugar = recortar(posicao, inicio, volta.lap_duration, ['x', 'y'], `${sigla}, posição na pista`)
  return {
    sigla, nome: piloto.full_name, numero: piloto.driver_number, equipe: piloto.team_name, cor: piloto.team_colour ? `#${piloto.team_colour}` : '',
    volta: volta.lap_number, tempo: volta.lap_duration, inicio: volta.date_start, acerto: acerto / 1000, setores: [volta.duration_sector_1, volta.duration_sector_2, volta.duration_sector_3],
    maxima: Math.max(...s.map((x) => x.speed)), minima: Math.round(Math.min(...s.map((x) => x.speed))), distancia: Math.round(total),
    serie: { t: s.map((x) => casas(x.t, 3)), d: soma.map((x) => casas(x / total, 5)), velocidade: s.map((x) => casas(x.speed, 1)), acelerador: canal('throttle', 100), freio: canal('brake', 100), marcha: canal('n_gear', 8), rotacao: canal('rpm', 20000) },
    pista: { t: lugar.map((x) => casas(x.t, 3)), x: lugar.map((x) => casas(x.x, 1)), y: lugar.map((x) => casas(x.y, 1)) },
  }
}

const semFuso = (ms) => new Date(ms).toISOString().replace('Z', '')

export async function buscar(pedido, { guardar, avisar = () => {}, ...rede }) {
  const p = conferirPedido(pedido)
  const pedir = criarCliente({ guardar, ...rede })
  const passos = 3 + p.pilotos.length * 3
  let feitos = 0
  const passo = async (texto, caminho, filtros) => {
    const pct = Math.round((feitos / passos) * 100)
    avisar(texto, pct)
    const r = await pedir(caminho, filtros, (t) => avisar(t, pct))
    feitos++
    return r
  }
  const prova = acharProva(await passo(`Procurando a prova: ${p.gp} ${p.ano}`, 'meetings', [`year=${p.ano}`]), p.gp)
  const sessoes = await passo('Procurando a sessão', 'sessions', [`meeting_key=${prova.meeting_key}`])
  const sessao = sessoes.find((s) => semAcento(s.session_name) === semAcento(p.sessao))
  if (!sessao) throw new SemDado(`${prova.meeting_name} ${p.ano} não tem a sessão "${p.sessao}". Tem: ${sessoes.map((s) => s.session_name).join(', ')}.`)
  const daSessao = `session_key=${sessao.session_key}`
  const inscritos = await passo('Lendo os pilotos da sessão', 'drivers', [daSessao])
  const brutos = []
  for (const quem of p.pilotos) {
    const piloto = acharPiloto(inscritos, quem)
    const dele = [daSessao, `driver_number=${piloto.driver_number}`]
    const volta = escolherVolta(await passo(`Lendo as voltas de ${piloto.name_acronym}`, 'laps', dele), p.volta, piloto.name_acronym)
    const inicio = Date.parse(volta.date_start)
    const janela = [...dele, `date>=${semFuso(inicio - MARGEM)}`, `date<=${semFuso(inicio + volta.lap_duration * 1000 + MARGEM)}`]
    const carro = await passo(`Baixando a telemetria de ${piloto.name_acronym}, volta ${volta.lap_number}`, 'car_data', janela)
    const posicao = await passo(`Baixando a posição na pista de ${piloto.name_acronym}`, 'location', janela)
    brutos.push({ piloto, volta, carro, posicao })
  }
  const pilotos = brutos.map((b, i) => montarVolta({ ...b, acerto: i ? acertarInicio(brutos[0], b) : 0 }))
  const dados = {
    tipo: 'telemetria', fonte: FONTE, consultado: new Date().toISOString(),
    sessao: { ano: p.ano, prova: prova.meeting_name, circuito: sessao.circuit_short_name, nome: SESSOES[semAcento(sessao.session_name)] ?? sessao.session_name, data: sessao.date_start.slice(0, 10), chave: sessao.session_key },
    pilotos,
  }
  return { nome: `${pilotos.map((x) => x.sigla).join('-')}-${dados.sessao.circuito}-${p.ano}`, dados, resumo: resumir(dados), pecas: ['telemetria-velocidade', 'telemetria-tracado'] }
}

// O que o Diretor lê para decidir a cena: só números do arquivo, nunca as listas inteiras.
export function resumir(dados) {
  const s = dados.sessao
  return [`${s.prova} ${s.ano}, ${s.circuito}, ${s.nome} (${s.data}). Fonte: ${dados.fonte}.`,
    ...dados.pilotos.map((p) => {
      const pontos = curvasLentas(p).map((c) => `${c.velocidade} km/h em ${c.em}%`).join(', ')
      return `${p.sigla} (${p.nome}, ${p.equipe}): volta ${p.volta} em ${p.tempo.toFixed(3)} s; máxima ${p.maxima} km/h; mínima ${p.minima} km/h; velocidades mínimas de curva ao longo da volta: ${pontos}.`
    })].join('\n')
}

// Mínimos locais da velocidade (as freadas mais fortes), com a posição em % da volta: é o que serve de destaque no gráfico.
export function curvasLentas({ serie: { d, velocidade: v } }, quantas = 8, queda = 40) {
  const saida = []
  let topo = v[0]
  let fundo = null
  for (let i = 1; i < v.length; i++) {
    if (fundo && v[i] - fundo.v >= queda) { saida.push(fundo); topo = v[i]; fundo = null; continue }
    if (!fundo) { if (v[i] > topo) topo = v[i]; else if (topo - v[i] >= queda) fundo = { v: v[i], d: d[i] } }
    else if (v[i] < fundo.v) fundo = { v: v[i], d: d[i] }
  }
  if (fundo) saida.push(fundo)
  return saida.sort((a, b) => a.v - b.v).slice(0, quantas).sort((a, b) => a.d - b.d).map((c) => ({ velocidade: Math.round(c.v), em: casas(c.d * 100, 1) }))
}
