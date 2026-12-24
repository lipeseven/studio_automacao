// Cena HyperFrames: a composição (composicao.html da peça) vira um clipe mudo, que o capítulo do Remotion toca como vídeo comum.
// No HTML, __DURACAO__ é trocado pela duração da cena em segundos; os campos da cena chegam por getVariables().
import { execFile } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { normalizar, FPS } from '../comum/video.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const executar = promisify(execFile)

export async function renderCena({ peca, campos, quadros, publico, fonte, saida }) {
  const tmp = await mkdtemp(join(tmpdir(), 'oficina-hf-'))
  try {
    await cp(peca, tmp, { recursive: true })
    const html = await readFile(join(peca, 'composicao.html'), 'utf8')
    await writeFile(join(tmp, 'index.html'), html.replaceAll('__DURACAO__', String(quadros / FPS)))
    await rm(join(tmp, 'composicao.html'))
    await copyFile(join(RAIZ, 'node_modules', 'gsap', 'dist', 'gsap.min.js'), join(tmp, 'gsap.min.js'))
    // Só a fonte do vídeo e a mídia que a cena usa vão junto, nos mesmos caminhos de public/.
    const arquivos = [fonte, ...Object.values(campos).filter((v) => typeof v === 'string' && /^(img|vid|esfera)\//.test(v))]
    for (const a of arquivos) {
      if (!a || !existsSync(join(publico, a))) continue
      await mkdir(dirname(join(tmp, a)), { recursive: true })
      await copyFile(join(publico, a), join(tmp, a))
    }
    await writeFile(join(tmp, 'variaveis.json'), JSON.stringify(campos))
    const bruto = join(tmp, 'bruto.mp4')
    try {
      await executar(process.execPath, [join(RAIZ, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs'), 'render', tmp, '-o', bruto,
        '--fps', String(FPS), '--gpu', '--browser-gpu', '--quality', 'high', '--variables-file', join(tmp, 'variaveis.json'), '--no-best-effort', '--quiet'],
      { cwd: tmp, windowsHide: true, maxBuffer: 16 * 2 ** 20, env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_SKIP_SKILLS: '1' } })
    } catch (e) {
      throw new Error(`HyperFrames: ${String(e.stderr || e.stdout || e.message).trim().slice(-1200)}`)
    }
    await mkdir(dirname(saida), { recursive: true })
    await normalizar(bruto, saida, quadros)
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }
}
