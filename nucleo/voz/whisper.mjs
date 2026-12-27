// Whisper (transcrever.py, pela .venv). Cada trabalho é { audio, saida }; a saída é { duracao, palavras: [{ p, i, f }] }.
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PYTHON = join(RAIZ, '.venv', 'Scripts', 'python.exe')

export function transcrever(trabalhos, aoProgresso = () => {}) {
  return new Promise((ok, falha) => {
    const lista = join(RAIZ, 'dados', `alinhar-${process.pid}.json`)
    mkdir(join(RAIZ, 'dados'), { recursive: true })
      .then(() => writeFile(lista, JSON.stringify(trabalhos)))
      .then(() => {
        const filho = spawn(PYTHON, [fileURLToPath(new URL('../direcao/transcrever.py', import.meta.url)), lista], { cwd: RAIZ, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
        let saida = ''
        let erro = ''
        filho.stdout.setEncoding('utf8').on('data', (d) => {
          saida += d
          for (const m of d.matchAll(/^ok (\d+)/gm)) aoProgresso(Number(m[1]))
        })
        filho.stderr.setEncoding('utf8').on('data', (d) => (erro = (erro + d).slice(-1500)))
        filho.on('error', falha)
        filho.on('close', (c) => (rm(lista, { force: true }), c === 0 ? ok() : falha(new Error(erro.trim().split('\n').pop()?.slice(0, 300) || saida.trim().split('\n').pop() || `o Whisper parou com código ${c}`))))
      })
      .catch(falha)
  })
}
