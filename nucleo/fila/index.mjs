// Fila única: uma tarefa pesada por vez, na ordem de chegada, mesmo com mais de um servidor aberto.
import { mkdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const TRAVA = fileURLToPath(new URL('../../dados/fila.lock', import.meta.url))

const vivo = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

// Quem está com a vez renova a data da trava a cada 10 s. Trava sem renovação há mais de 1 min é de quem caiu, mesmo que o Windows tenha
// dado o número do processo dele a outro programa. (Trava só com o número, sem "vivo", é de uma Oficina antiga: vale a regra do processo.)
const RENOVAR = 10_000
const VELHA = 60_000
export async function travaAbandonada(arquivo = TRAVA, agora = Date.now()) {
  const [texto, info] = await Promise.all([readFile(arquivo, 'utf8').catch(() => null), stat(arquivo).catch(() => null)])
  if (texto === null || !info) return false // já foi solta
  const dono = Number.parseInt(texto, 10)
  if (!dono) return agora - info.mtimeMs > RENOVAR // vazia: quem criou caiu antes de escrever
  if (dono === process.pid) return true // aqui dentro é uma tarefa por vez: se a trava é "minha" antes de eu pegar, sobrou de um processo antigo
  return !vivo(dono) || (texto.includes('vivo') && agora - info.mtimeMs > VELHA)
}

async function pegar() {
  await mkdir(dirname(TRAVA), { recursive: true })
  for (;;) {
    try {
      await writeFile(TRAVA, `${process.pid} vivo`, { flag: 'wx' })
      const relogio = setInterval(() => { const d = new Date(); utimes(TRAVA, d, d).catch(() => {}) }, RENOVAR)
      relogio.unref()
      return relogio
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
    if (await travaAbandonada()) await rm(TRAVA, { force: true })
    else await new Promise((ok) => setTimeout(ok, 3000))
  }
}

// Registro do que passou pela fila neste servidor, para a tela Fila mostrar. O núcleo não sabe de quem é a tarefa:
// quem enfileira diz o nome, o canal e o tipo.
const registro = []
const GUARDADAS = 40
let contador = 0

let fila = Promise.resolve()
// meta: { nome, canal, tipo }. A tarefa recebe { etapa(texto, pct), nome(texto) } para contar o andamento.
export function enfileirar(tarefa, meta = {}) {
  const item = { id: ++contador, nome: meta.nome ?? 'Tarefa', canal: meta.canal ?? null, tipo: meta.tipo ?? 'tarefa', estado: 'esperando', etapa: '', pct: null, entrou: Date.now(), inicio: null, fim: null, erro: '' }
  registro.push(item)
  const andamento = {
    etapa: (texto, pct) => Object.assign(item, { etapa: texto ?? '', ...(pct !== undefined && { pct }) }),
    nome: (texto) => texto && (item.nome = texto),
  }
  const vez = fila.then(async () => {
    const relogio = await pegar()
    Object.assign(item, { estado: 'rodando', inicio: Date.now() })
    try {
      const r = await tarefa(andamento)
      item.estado = 'feita'
      item.pct = 100
      return r
    } catch (e) {
      Object.assign(item, { estado: 'erro', erro: String(e?.message ?? e).slice(0, 300) })
      throw e
    } finally {
      item.fim = Date.now()
      clearInterval(relogio)
      await rm(TRAVA, { force: true })
      // Guarda só as últimas terminadas.
      const feitas = registro.filter((x) => x.fim)
      for (const velha of feitas.slice(0, Math.max(0, feitas.length - GUARDADAS))) registro.splice(registro.indexOf(velha), 1)
    }
  })
  fila = vez.catch(() => {})
  return vez
}

// Tarefa leve (voz na nuvem, busca, download): aparece na tela Fila, mas roda em paralelo, sem esperar a vez nem segurar a trava.
// Devolve { etapa(texto, pct), nome(texto), fim(erro?) }; chamar fim() ao acabar, com a mensagem de erro se falhou.
export function acompanhar(meta = {}) {
  const item = { id: ++contador, nome: meta.nome ?? 'Tarefa', canal: meta.canal ?? null, tipo: meta.tipo ?? 'tarefa', paralela: true, estado: 'rodando', etapa: '', pct: null, entrou: Date.now(), inicio: Date.now(), fim: null, erro: '' }
  registro.push(item)
  return {
    etapa: (texto, pct) => Object.assign(item, { etapa: texto ?? '', ...(pct !== undefined && { pct }) }),
    nome: (texto) => texto && (item.nome = texto),
    fim: (erro) => {
      if (item.fim) return
      Object.assign(item, erro ? { estado: 'erro', erro: String(erro).slice(0, 300) } : { estado: 'feita', pct: 100 }, { fim: Date.now() })
      const feitas = registro.filter((x) => x.fim)
      for (const velha of feitas.slice(0, Math.max(0, feitas.length - GUARDADAS))) registro.splice(registro.indexOf(velha), 1)
    },
  }
}

// Atalho: roda `corpo(tarefa)` como tarefa acompanhada e fecha com sucesso ou erro. Tudo que demora passa por aqui ou por enfileirar().
export async function comTarefa(meta, corpo) {
  const tarefa = acompanhar(meta)
  try {
    const r = await corpo(tarefa)
    tarefa.fim()
    return r
  } catch (e) {
    tarefa.fim(e?.message ?? e)
    throw e
  }
}

// Estado da fila para a tela: o que roda, o que espera, o que terminou, e se outro servidor está com a vez.
export async function estadoDaFila() {
  const dono = Number.parseInt(await readFile(TRAVA, 'utf8').catch(() => '0'), 10)
  const agora = Date.now()
  const vista = (x) => ({ ...x, decorrido: x.inicio ? Math.round(((x.fim ?? agora) - x.inicio) / 1000) : null })
  return {
    rodando: registro.filter((x) => x.estado === 'rodando').map(vista),
    esperando: registro.filter((x) => x.estado === 'esperando').map(vista),
    terminadas: registro.filter((x) => x.fim).map(vista).reverse(),
    outroServidor: Boolean(dono && dono !== process.pid && vivo(dono)),
  }
}
