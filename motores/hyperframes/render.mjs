// Cena HyperFrames: a composição (composicao.html da peça) vira um clipe mudo, que o capítulo do Remotion toca como vídeo comum.
// No HTML, __DURACAO__ é trocado pela duração da cena em segundos; os campos da cena chegam por getVariables().
import { execFile } from 'node:child_process'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { normalizar, FPS } from '../comum/video.mjs'
import { CQ_DO_CLIPE, montarCena } from '../comum/clipe.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const executar = promisify(execFile)
// Número fixo de navegadores: no automático o HyperFrames gasta uns 4 s por clipe calibrando antes de começar (medido; mesma imagem).
const NAVEGADORES = '6'

export async function renderCena({ peca, campos, quadros, publico, fonte, saida }) {
  const { dir: tmp, remover } = await montarCena({ peca, campos, publico, fonte, prefixo: 'oficina-hf-' })
  try {
    const html = await readFile(join(peca, 'composicao.html'), 'utf8')
    await writeFile(join(tmp, 'index.html'), html.replaceAll('__DURACAO__', String(quadros / FPS)))
    await rm(join(tmp, 'composicao.html'))
    await copyFile(join(RAIZ, 'node_modules', 'gsap', 'dist', 'gsap.min.js'), join(tmp, 'gsap.min.js'))
    await writeFile(join(tmp, 'variaveis.json'), JSON.stringify(campos))
    const bruto = join(tmp, 'bruto.mp4')
    try {
      await executar(process.execPath, [join(RAIZ, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs'), 'render', tmp, '-o', bruto,
        '--fps', String(FPS), '--gpu', '--browser-gpu', '--quality', 'high', '--workers', NAVEGADORES, '--variables-file', join(tmp, 'variaveis.json'), '--no-best-effort', '--quiet'],
      { cwd: tmp, windowsHide: true, maxBuffer: 16 * 2 ** 20, env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_SKIP_SKILLS: '1' } })
    } catch (e) {
      throw new Error(`HyperFrames: ${String(e.stderr || e.stdout || e.message).trim().slice(-1200)}`)
    }
    await mkdir(dirname(saida), { recursive: true })
    await normalizar(bruto, saida, quadros, CQ_DO_CLIPE)
  } finally {
    await remover()
  }
}
