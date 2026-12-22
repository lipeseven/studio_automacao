// Uso da máquina: indicadores do painel e a conferência de memória antes de tarefa pesada.
import { execFile } from 'node:child_process'
import { statfs } from 'node:fs/promises'
import { freemem, totalmem } from 'node:os'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const executar = promisify(execFile)
const DISCO = fileURLToPath(new URL('.', import.meta.url)) // o disco onde o Studio está

// Sem placa ou sem resposta, o indicador fica vazio em vez de derrubar os outros.
const gpu = () =>
  executar('nvidia-smi', ['--query-gpu=utilization.gpu', '--format=csv,noheader,nounits'], { timeout: 3000, windowsHide: true })
    .then(({ stdout }) => Number.parseInt(stdout, 10))
    .then((uso) => (Number.isFinite(uso) ? uso : null))
    .catch(() => null)

async function ler() {
  const [uso, disco] = await Promise.all([gpu(), statfs(DISCO).catch(() => null)])
  return {
    gpu: uso,
    ram: Math.round((1 - freemem() / totalmem()) * 100),
    discoLivreGB: disco && Math.floor((disco.bavail * disco.bsize) / 1024 ** 3),
  }
}

// Várias abas perguntando ao mesmo tempo viram uma leitura só.
let ultima = null
let quando = 0
// Antes de tarefa pesada: espera RAM e memória da placa livres, por um tempo limitado (nada trava: passou do prazo, segue).
const memoriaDaPlacaLivre = () =>
  executar('nvidia-smi', ['--query-gpu=memory.free', '--format=csv,noheader,nounits'], { timeout: 3000, windowsHide: true })
    .then(({ stdout }) => Number.parseInt(stdout, 10))
    .catch(() => NaN)
export async function esperarMemoria(avisar, { ramMaxima = 96, placaMinimaMB = 1000, prazoS = 120, ler = async () => ({ ram: (1 - freemem() / totalmem()) * 100, placa: await memoriaDaPlacaLivre() }), pausaMs = 10_000 } = {}) {
  for (const fim = Date.now() + prazoS * 1000; ; ) {
    const { ram, placa } = await ler()
    if (ram < ramMaxima && !(placa < placaMinimaMB)) return true // sem placa ou sem resposta, vale só a RAM
    if (Date.now() + pausaMs > fim) return false
    avisar?.(ram >= ramMaxima ? 'Esperando memória livre' : 'Esperando memória da placa livre')
    await new Promise((ok) => setTimeout(ok, pausaMs))
  }
}

export function estado() {
  if (Date.now() - quando > 2000) {
    quando = Date.now()
    ultima = ler()
  }
  return ultima
}
