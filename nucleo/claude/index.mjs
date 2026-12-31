// Toda chamada da Oficina ao Claude passa por aqui (`claude -p`, login do plano; nunca --bare, que exige API paga).
// A chamada vai isolada: sem o CLAUDE.md da raiz (regras do painel e do código, que não servem a quem etiqueta ou dirige),
// sem memória e sem configurações pessoais. O que a tarefa precisa saber vai no pedido ou em `contexto`.
// O gasto de cada chamada fica em dados/uso-claude.jsonl, por tarefa.
import { spawn } from 'node:child_process'
import { appendFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EXE, comTrocaDeConta } from './contas.mjs'

export * from './contas.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const USO = join(RAIZ, 'dados', 'uso-claude.jsonl')
export const MODELOS = { opus: 'claude-opus-5-6', sonnet: 'claude-sonnet-5-6' }
const SISTEMA_SIMPLES = 'Você é um agente da Oficina, um estúdio de vídeos. Cumpra a tarefa pedida usando só as ferramentas disponíveis e responda apenas no formato pedido. Quando houver várias leituras independentes, faça todas na mesma mensagem.'

// tarefa: nome curto para a medição. ferramentas: nomes. escrever: pastas (a partir da raiz) onde pode gravar.
// cwd: outra pasta de trabalho (a cópia do projeto nas Correções); ler e gravar ficam presos a ela.
// contexto: texto igual entre chamadas parecidas; vai no prompt de sistema, onde o cache o reaproveita de uma chamada para a outra.
// simples: troca o prompt de sistema padrão por um curto (tarefas de ler e responder; quem escreve código fica com o padrão).
export function argumentos({ modelo = 'opus', esforco = 'medium', ferramentas = [], escrever = [], simples = false, arquivoDeContexto = null }) {
  // Ler dentro da raiz já é permitido; só busca na internet e escrita precisam de permissão.
  const permitidas = [...ferramentas.filter((f) => f.startsWith('Web')), ...escrever.map((p) => `Edit(${p}/**)`)]
  return ['-p', '--model', MODELOS[modelo], '--effort', esforco, '--output-format', 'json',
    '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands',
    '--tools', ferramentas.join(','), '--permission-mode', 'dontAsk', ...(permitidas.length ? ['--allowedTools', permitidas.join(',')] : []),
    ...(simples ? ['--system-prompt', SISTEMA_SIMPLES] : []),
    ...(arquivoDeContexto ? ['--append-system-prompt-file', arquivoDeContexto] : [])]
}

const ultimaLinha = (t) => t.trim().split(/\r?\n/).pop()?.slice(0, 300) ?? ''

// A saída json é um objeto de resultado, ou a lista de mensagens com ele no fim.
export function lerResultado(saida) {
  try {
    const dados = JSON.parse(saida)
    return (Array.isArray(dados) ? dados.findLast((x) => x?.type === 'result') : dados) ?? null
  } catch {
    return null
  }
}

async function anotarUso(tarefa, modelo, conta, r, segundos, erro) {
  const u = r?.usage ?? {}
  const linha = { quando: new Date().toISOString(), tarefa, modelo, conta, turnos: r?.num_turns ?? null, entrada: u.input_tokens ?? null, cacheEscrito: u.cache_creation_input_tokens ?? null, cacheLido: u.cache_read_input_tokens ?? null, saida: u.output_tokens ?? null, segundos, ...(erro && { erro: erro.slice(0, 160) }) }
  try {
    await mkdir(join(RAIZ, 'dados'), { recursive: true })
    await appendFile(USO, JSON.stringify(linha) + '\n')
  } catch (e) {
    console.error(`uso do Claude: ${e.message}`) // medir nunca derruba a tarefa
  }
}

function executar(args, pedido, minutos, env, cwd = RAIZ) {
  return new Promise((ok, falha) => {
    const filho = spawn(EXE, args, { cwd, windowsHide: true, env: { ...env, PYTHONIOENCODING: 'utf-8', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' } })
    let saida = ''
    let erros = ''
    let estourou = false
    const limite = setTimeout(() => { estourou = true; filho.kill() }, minutos * 60_000)
    filho.stdout.setEncoding('utf8').on('data', (d) => (saida += d))
    filho.stderr.setEncoding('utf8').on('data', (d) => (erros = (erros + d).slice(-4000)))
    filho.stdin.on('error', () => {}) // o processo morreu antes de ler o pedido: o motivo vem no close
    filho.on('error', (e) => (clearTimeout(limite), falha(e)))
    filho.on('close', (codigo) => (clearTimeout(limite), ok({ codigo, saida, erros, estourou })))
    filho.stdin.end(pedido)
  })
}

// Devolve o texto da resposta final. Erro vem com o motivo (prazo, cota, login). Cota acabada troca de conta (contas.mjs).
export async function pedirAoClaude(pedido, { tarefa = 'outra', minutos = 15, contexto = '', aoEsperar = null, cwd, ...opcoes } = {}) {
  let pasta = null
  try {
    if (contexto) {
      pasta = await mkdtemp(join(tmpdir(), 'oficina-'))
      await writeFile(join(pasta, 'contexto.md'), contexto)
    }
    const args = argumentos({ ...opcoes, arquivoDeContexto: pasta && join(pasta, 'contexto.md') })
    // Cada tentativa (uma por conta) entra na medição.
    return await comTrocaDeConta(async (conta, env) => {
      const inicio = Date.now()
      // Pedido em função é montado a cada tentativa: a que vem depois de um corte aproveita o que ficou no disco.
      const texto = typeof pedido === 'function' ? await pedido() : pedido
      let resultado = null
      let erro = ''
      try {
        const { codigo, saida, erros, estourou } = await executar(args, texto, minutos, env, cwd)
        resultado = lerResultado(saida)
        if (estourou) throw new Error(`o Claude passou de ${minutos} min e foi interrompido`)
        if (codigo !== 0 || !resultado || resultado.is_error) {
          throw new Error(ultimaLinha(String(resultado?.result ?? '')) || ultimaLinha(erros) || ultimaLinha(resultado ? '' : saida) || `o Claude parou com código ${codigo}`)
        }
        return String(resultado.result ?? '')
      } catch (e) {
        erro = e.message
        throw e
      } finally {
        await anotarUso(tarefa, opcoes.modelo ?? 'opus', conta, resultado, Math.round((Date.now() - inicio) / 1000), erro)
      }
    }, { aoEsperar })
  } finally {
    if (pasta) await rm(pasta, { recursive: true, force: true }).catch(() => {})
  }
}
