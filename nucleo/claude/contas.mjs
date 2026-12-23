// Contas do Claude da Oficina: quando a cota de uma acaba, o trabalho segue em outra (sozinho ou pelo botão).
// Cada conta extra tem a sua pasta de login (CLAUDE_CONFIG_DIR), fora do projeto: os agentes leem a raiz e não podem ver credencial.
// A conta "principal" é o login normal do PC, o mesmo do Claude Code; a Oficina nunca troca nem apaga esse login.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { criarTranca, gravarJson, lerJson } from '@studio/base'

const PASTA = process.env.OFICINA_CONTAS ?? join(homedir(), '.oficina', 'claude')
const ARQUIVO = join(PASTA, 'contas.json')
const INSTALADO = join(process.env.APPDATA ?? '', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')
export const EXE = existsSync(INSTALADO) ? INSTALADO : 'claude'
const PRINCIPAL = 'principal'
const ESPERA_MAXIMA = 30 * 60_000
const tranca = criarTranca()

export class ErroDeConta extends Error {}

export function ambienteDaConta(id, base = process.env) {
  const env = { ...base }
  if (id === PRINCIPAL) return env
  // Token ou chave no ambiente passaria por cima do login da pasta.
  delete env.CLAUDE_CODE_OAUTH_TOKEN
  delete env.ANTHROPIC_API_KEY
  delete env.ANTHROPIC_AUTH_TOKEN
  env.CLAUDE_CONFIG_DIR = join(PASTA, id)
  return env
}

// Só a cota do plano troca de conta; limite de pedidos por minuto e outros erros não.
export const acabouACota = (texto) => /hit your [\w -]{0,30}limit|usage limit reached/i.test(String(texto ?? ''))

async function ler() {
  const d = await lerJson(ARQUIVO, {})
  const contas = [PRINCIPAL, ...(d.contas ?? []).filter((c) => /^conta-\d+$/.test(c))]
  return { contas, ativa: contas.includes(d.ativa) ? d.ativa : PRINCIPAL, automatica: d.automatica !== false }
}

const mudar = (fn) => tranca('contas', async () => {
  const d = await ler()
  const saida = await fn(d)
  await mkdir(PASTA, { recursive: true })
  await gravarJson(ARQUIVO, d)
  return saida
})

// ----- quem está logado -----
const situacoes = new Map()

function rodar(id, args, segundos = 30) {
  return new Promise((ok) => {
    const filho = spawn(EXE, args, { windowsHide: true, env: ambienteDaConta(id) })
    let saida = ''
    const limite = setTimeout(() => filho.kill(), segundos * 1000)
    filho.stdout.setEncoding('utf8').on('data', (d) => (saida += d))
    filho.on('error', () => (clearTimeout(limite), ok('')))
    filho.on('close', () => (clearTimeout(limite), ok(saida)))
  })
}

async function consultar(id) {
  try {
    const s = JSON.parse(await rodar(id, ['auth', 'status']))
    return { logada: s.loggedIn === true, email: s.email ?? '', plano: s.subscriptionType ?? '' }
  } catch {
    return { logada: false, email: '', plano: '' }
  }
}

function situacao(id) {
  const guardada = situacoes.get(id)
  if (guardada && Date.now() - guardada.quando < 60_000) return guardada.promessa
  const promessa = consultar(id)
  situacoes.set(id, { quando: Date.now(), promessa })
  return promessa
}

// ----- avisos e espera pelo botão -----
const eventos = []
let numeroDoEvento = 0
const esperas = new Set()

function avisar(tipo, dados) {
  eventos.push({ n: ++numeroDoEvento, quando: Date.now(), tipo, ...dados })
  if (eventos.length > 20) eventos.shift()
}

// Hora em que a cota volta, lida do aviso ("resets 5:10am", "resets 3pm"). Aviso com data (limite semanal) não entra.
export function horaDaVolta(texto, agora = new Date()) {
  const m = /resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(String(texto ?? ''))
  if (!m) return null
  const volta = new Date(agora)
  volta.setHours((Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0), Number(m[2] ?? 0), 0, 0)
  if (volta <= agora) volta.setDate(volta.getDate() + 1)
  return volta - agora <= 6 * 3600_000 ? volta : null
}

const esperarTroca = (conta, motivo, ms = ESPERA_MAXIMA, aoFim = false) => new Promise((ok) => {
  const espera = { conta, motivo, desde: Date.now() }
  espera.responder = (seguir) => {
    clearTimeout(espera.limite)
    esperas.delete(espera)
    ok(seguir)
  }
  espera.limite = setTimeout(() => espera.responder(aoFim), ms)
  esperas.add(espera)
})

export const desistir = () => [...esperas].forEach((e) => e.responder(false))

// Roda `tentar(conta, ambiente)` na conta ativa; se a cota acabar, passa para outra e refaz. Cada conta é tentada uma vez.
// `aoEsperar(hora)`: trabalho longo que, sem conta livre, espera a cota voltar e segue sozinho.
export async function comTrocaDeConta(tentar, { olhar = situacao, aoEsperar = null } = {}) {
  const tentadas = new Set()
  const voltas = []
  let conta = (await ler()).ativa
  for (;;) {
    try {
      return await tentar(conta, ambienteDaConta(conta))
    } catch (e) {
      if (!acabouACota(e.message)) throw e
      tentadas.add(conta)
      const volta = horaDaVolta(e.message)
      if (volta) voltas.push({ volta, conta })
      const { contas, ativa, automatica } = await ler()
      const livres = []
      for (const c of contas) if (!tentadas.has(c) && (await olhar(c)).logada) livres.push(c)
      if (!livres.length && aoEsperar && voltas.length) {
        const { volta: quando, conta: primeira } = voltas.sort((a, b) => a.volta - b.volta)[0]
        const hora = quando.toTimeString().slice(0, 5)
        avisar('esperando-cota', { de: conta, ate: hora, motivo: e.message })
        await aoEsperar(hora)
        // O botão de trocar de conta também acorda a espera; "Desistir" encerra.
        if (!(await esperarTroca(conta, `${e.message} (retomo sozinho às ${hora})`, quando - Date.now() + 60_000, true))) throw e
        tentadas.clear()
        voltas.length = 0
        // Volta na conta cuja cota retorna primeiro; se o Felipe trocou de conta na espera, vale a escolha dele.
        const agora = (await ler()).ativa
        conta = agora !== ativa ? agora : primeira
        continue
      }
      if (!livres.length) {
        avisar('sem-conta', { de: conta, motivo: e.message })
        throw new ErroDeConta(`${e.message} (nenhuma outra conta disponível: veja "Conta do Claude")`)
      }
      // Outra tarefa (ou o Felipe) já trocou: segue na ativa.
      if (livres.includes(ativa)) conta = ativa
      else if (automatica) {
        await mudar((d) => { d.ativa = livres[0] })
        avisar('trocou', { de: conta, para: livres[0], motivo: e.message })
        conta = livres[0]
      } else {
        if (!(await esperarTroca(conta, e.message))) throw e
        conta = (await ler()).ativa
      }
    }
  }
}

// ----- o que a tela faz -----
export async function verContas() {
  const { contas, ativa, automatica } = await ler()
  return {
    ativa,
    automatica,
    contas: await Promise.all(contas.map(async (id) => ({ id, ...(await situacao(id)) }))),
    esperando: [...esperas].map(({ conta, motivo, desde }) => ({ conta, motivo, desde })),
    eventos,
    login: login && { id: login.id, url: login.url, rodando: login.rodando, erro: login.erro },
  }
}

export async function ativarConta(id) {
  if (!(await situacao(id)).logada) throw new ErroDeConta('Entre nessa conta antes de usar.')
  await mudar((d) => {
    if (!d.contas.includes(id)) throw new ErroDeConta('Essa conta não existe.')
    d.ativa = id
  })
  for (const e of [...esperas]) if (e.conta !== id) e.responder(true)
}

export const definirAutomatica = async (ligada) => {
  await mudar((d) => { d.automatica = ligada === true })
  // Ligou com tarefa parada: ela já pode trocar sozinha.
  if (ligada !== true) return
  for (const e of [...esperas]) {
    const { contas } = await ler()
    for (const c of contas) if (c !== e.conta && (await situacao(c)).logada) { await ativarConta(c); break }
  }
}

export const adicionarConta = () => mudar((d) => {
  const n = Math.max(1, ...d.contas.map((c) => Number(c.split('-')[1]) || 1)) + 1
  d.contas.push(`conta-${n}`)
  return `conta-${n}`
})

export async function removerConta(id) {
  if (id === PRINCIPAL) throw new ErroDeConta('A conta principal é o login do PC e não sai daqui.')
  if (!(await ler()).contas.includes(id)) throw new ErroDeConta('Essa conta não existe.')
  if (login?.id === id) login.filho.kill()
  await rodar(id, ['auth', 'logout'])
  await rm(join(PASTA, id), { recursive: true, force: true })
  await mudar((d) => {
    d.contas = d.contas.filter((c) => c !== id)
    if (d.ativa === id) d.ativa = PRINCIPAL
  })
  situacoes.delete(id)
}

// ----- entrar numa conta: o CLI abre o navegador; se não voltar sozinho, o Felipe cola o código -----
let login = null

export async function entrarNaConta(id) {
  if (!(await ler()).contas.includes(id)) throw new ErroDeConta('Essa conta não existe.')
  if (id === PRINCIPAL && (await situacao(id)).logada) throw new ErroDeConta('A conta principal já está conectada.')
  login?.filho.kill()
  await mkdir(join(PASTA, id), { recursive: true })
  const filho = spawn(EXE, ['auth', 'login', '--claudeai'], { windowsHide: true, env: ambienteDaConta(id) })
  const este = (login = { id, filho, url: '', rodando: true, erro: '' })
  let saida = ''
  const limite = setTimeout(() => filho.kill(), 10 * 60_000)
  const ouvir = (d) => {
    saida = (saida + d).slice(-4000)
    este.url ||= saida.match(/https:\/\/\S+(?=\s)/)?.[0] ?? ''
  }
  filho.stdout.setEncoding('utf8').on('data', ouvir)
  filho.stderr.setEncoding('utf8').on('data', ouvir)
  filho.stdin.on('error', () => {})
  const acabar = async (erro) => {
    clearTimeout(limite)
    situacoes.delete(id)
    este.rodando = false
    if (!(await situacao(id)).logada) este.erro = erro || 'O login não foi concluído.'
  }
  filho.on('error', (e) => acabar(e.message))
  filho.on('close', (codigo) => acabar(codigo ? saida.trim().split(/\r?\n/).pop().slice(0, 200) : ''))
}

export function enviarCodigo(codigo) {
  if (!login?.rodando) throw new ErroDeConta('Não há login esperando código.')
  login.filho.stdin.write(`${String(codigo ?? '').trim().slice(0, 500)}\n`)
}
