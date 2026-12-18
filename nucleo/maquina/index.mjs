// Uso da máquina: indicadores do painel (e, depois, a conferência antes de tarefa pesada).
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
export function estado() {
  if (Date.now() - quando > 2000) {
    quando = Date.now()
    ultima = ler()
  }
  return ultima
}
