import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const pasta = await mkdtemp(join(tmpdir(), 'contas-'))
process.env.OFICINA_CONTAS = pasta
const c = await import('../nucleo/claude/contas.mjs')
after(() => rm(pasta, { recursive: true, force: true }))

const todasLogadas = async () => ({ logada: true })
const semCota = (ruins) => async (conta) => {
  if (ruins.includes(conta)) throw new Error("You've hit your session limit · resets 3pm")
  return conta
}

test('reconhece só a cota do plano', () => {
  assert.ok(c.acabouACota("You've hit your weekly limit"))
  assert.ok(c.acabouACota('Claude AI usage limit reached|123'))
  assert.ok(!c.acabouACota('rate_limit_error: too many requests'))
  assert.ok(!c.acabouACota('o Claude parou com código 1'))
})

test('conta extra usa pasta própria; a principal fica como o PC', () => {
  assert.equal(c.ambienteDaConta('principal', { ANTHROPIC_API_KEY: 'x' }).CLAUDE_CONFIG_DIR, undefined)
  const env = c.ambienteDaConta('conta-2', { ANTHROPIC_API_KEY: 'x', CLAUDE_CODE_OAUTH_TOKEN: 'y' })
  assert.equal(env.CLAUDE_CONFIG_DIR, join(pasta, 'conta-2'))
  assert.equal(env.ANTHROPIC_API_KEY, undefined)
  assert.equal(env.CLAUDE_CODE_OAUTH_TOKEN, undefined)
})

test('cota acabada passa para a outra conta e fica nela', async () => {
  assert.equal(await c.adicionarConta(), 'conta-2')
  assert.equal(await c.comTrocaDeConta(semCota(['principal']), { olhar: todasLogadas }), 'conta-2')
  assert.equal(await c.comTrocaDeConta(semCota([]), { olhar: todasLogadas }), 'conta-2')
})

test('sem conta livre o erro explica, sem repetir sem fim', async () => {
  await assert.rejects(c.comTrocaDeConta(semCota(['principal', 'conta-2']), { olhar: todasLogadas }), /nenhuma outra conta/)
})

test('outro erro não troca de conta', async () => {
  let vezes = 0
  await assert.rejects(c.comTrocaDeConta(async () => { vezes++; throw new Error('prazo') }, { olhar: todasLogadas }), /prazo/)
  assert.equal(vezes, 1)
})

test('troca desligada espera o botão; desistir encerra com o erro da cota', async () => {
  await c.definirAutomatica(false)
  const tarefa = c.comTrocaDeConta(semCota(['principal', 'conta-2']), { olhar: todasLogadas })
  const falha = assert.rejects(tarefa, /session limit/)
  await new Promise((ok) => setTimeout(ok, 300))
  c.desistir()
  await falha
})

test('sem conta livre, trabalho longo espera a cota voltar e refaz; desistir encerra', async () => {
  let vezes = 0
  const agora = new Date(); agora.setMinutes(agora.getMinutes() + 30)
  const hora = `${agora.getHours() % 12 || 12}:${String(agora.getMinutes()).padStart(2, '0')}${agora.getHours() < 12 ? 'am' : 'pm'}`
  const semCotaAte = async () => { if (++vezes < 3) throw new Error(`You've hit your 5-hour limit · resets ${hora}`); return 'foi' }
  await c.definirAutomatica(true)
  assert.equal(await c.comTrocaDeConta(semCotaAte, { olhar: todasLogadas, aoEsperar: () => setTimeout(() => c.definirAutomatica(true), 50) }), 'foi')
  await assert.rejects(c.comTrocaDeConta(async () => { throw new Error(`hit your 5-hour limit · resets ${hora}`) }, { olhar: todasLogadas, aoEsperar: () => setTimeout(c.desistir, 50) }))
})
