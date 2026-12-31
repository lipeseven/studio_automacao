// yt-dlp: consulta, download inteiro e download de um trecho. Só o que o site entrega a qualquer visitante: sem cookies, sem login,
// sem proxy, sem fingir outro país (--xff never) e sem configuração pessoal. O que o site recusa é respeitado, sem nova tentativa.
import { spawn } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { criarTranca } from '@studio/base'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
export const programa = { comando: join(RAIZ, '.venv', 'Scripts', 'python.exe'), args: ['-m', 'yt_dlp'], pausa: 4000 } // o teste troca por um falso
const COMUNS = ['--ignore-config', '--no-cookies', '--xff', 'never', '--js-runtimes', 'node', '--no-playlist']
const RECUSA = /sign in|log ?in|private|members|\bage\b|age-restricted|unavailable|not available|blocked|copyright|\bdrm\b|premium|payment|forbidden|\b40[13]\b|\b429\b|unsupported url/i

const umPorVez = criarTranca()
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

// O ffmpeg é filho do yt-dlp: ao estourar o prazo, a árvore inteira precisa parar.
const parar = (filho) => (process.platform === 'win32' ? spawn('taskkill', ['/PID', String(filho.pid), '/T', '/F'], { windowsHide: true }).on('error', () => filho.kill()) : filho.kill())

function rodar(args, { minutos, aoTexto = () => {} }) {
  return new Promise((ok, falhou) => {
    const filho = spawn(programa.comando, [...programa.args, ...COMUNS, ...args], { cwd: RAIZ, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
    let saida = ''
    let erros = ''
    let estourou = false
    const limite = setTimeout(() => { estourou = true; parar(filho) }, minutos * 60_000)
    filho.stdout.setEncoding('utf8').on('data', (p) => { saida += p; aoTexto(p) })
    filho.stderr.setEncoding('utf8').on('data', (p) => { erros = (erros + p).slice(-6000); aoTexto(p) })
    filho.on('error', (e) => (clearTimeout(limite), falhou(e)))
    filho.on('close', (codigo) => {
      clearTimeout(limite)
      if (codigo === 0 && !estourou) return ok(saida)
      const linhas = erros.trim().split(/[\r\n]+/)
      const motivo = estourou ? `passou de ${minutos} min` : (linhas.findLast((l) => l.startsWith('ERROR:')) ?? linhas.at(-1)) || `parou com código ${codigo}`
      falhou(new Error(motivo.replace(/^ERROR:\s*/, '').slice(0, 200)))
    })
  })
}

// Falha de rede ou de ffmpeg tenta de novo com calma; recusa do site sobe na hora.
async function insistir(tarefa, vezes) {
  for (let n = 1; ; n++) {
    try {
      return await tarefa()
    } catch (e) {
      if (n >= vezes || RECUSA.test(e.message)) throw e
      await espera(programa.pausa * n)
    }
  }
}

// Os dados de um link ou de uma busca, sem baixar nada.
export const consultar = (alvo, extras = []) => insistir(async () => JSON.parse(await rodar(['-J', ...extras, alvo], { minutos: 3 })), 2)

// Um download por vez: dois ao mesmo tempo já derrubaram o ffmpeg.
const baixar = (args, opcoes, depois) => umPorVez('download', () => insistir(async () => depois(await rodar(args, opcoes)), 3))

export const baixarInteiro = (dir, link) => baixar(['-N', '8', '-f', 'bv*[height<=?1080]+ba/b[height<=?1080]', '--merge-output-format', 'mp4', '--windows-filenames',
  '--no-simulate', '--print', 'after_move:filepath', '-o', join(dir, '%(title).80B [%(id)s].%(ext)s'), link], { minutos: 60 }, (saida) => {
  const caminho = saida.trim().split(/\r?\n/).pop()
  if (!caminho) throw new Error('o yt-dlp não disse onde salvou o arquivo')
  return caminho
})

// Só o áudio de um vídeo, para transcrever. `dir` é uma pasta sem outro arquivo "audio.*". Devolve o caminho.
export const baixarAudio = (dir, link) => baixar(['-f', 'ba/b', '--force-overwrites', '-o', join(dir, 'audio.%(ext)s'), link], { minutos: 30 }, async () => {
  const nome = (await readdir(dir)).find((n) => /^audio\.\w+$/.test(n) && !n.endsWith('.part'))
  if (!nome) throw new Error('o áudio não foi baixado')
  return join(dir, nome)
})

// Só o pedaço de `de` a `ate` (segundos), só a imagem, até 1080p. `dir` é uma pasta vazia desta chamada. Devolve o caminho.
export function baixarTrecho({ link, de, ate, dir, aoProgresso = () => {} }) {
  const aoTexto = (texto) => {
    const t = [...texto.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1)
    if (t) aoProgresso(Math.min(99, Math.round(((t[1] * 3600 + t[2] * 60 + Number(t[3])) / (ate - de)) * 100)))
  }
  return baixar(['-f', 'bv/b', '-S', 'res:1080', '--download-sections', `*${de}-${ate}`, '--force-overwrites', '-o', join(dir, 'trecho.%(ext)s'), link], { minutos: 10, aoTexto }, async () => {
    const nome = (await readdir(dir)).find((n) => /^trecho\.\w+$/.test(n) && !n.endsWith('.part'))
    if (!nome) throw new Error('o trecho não foi baixado')
    return join(dir, nome)
  })
}
