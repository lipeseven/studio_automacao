// Peças que viram clipe (HyperFrames e Direto): a cena é montada numa pasta temporária, desenhada como vídeo mudo e o capítulo do
// Remotion a toca. Aqui fica o que os dois motores usam igual.
import { execFile } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

const executar = promisify(execFile)
// O clipe ainda passa pelo render do capítulo: sai do motor com folga de qualidade, para essa segunda passada não aparecer.
export const CQ_DO_CLIPE = 12

/** Copia a peça para uma pasta temporária, com a fonte do vídeo e a mídia que a cena usa nos mesmos caminhos de public/. */
export async function montarCena({ peca, campos, publico, fonte, prefixo }) {
  const dir = await mkdtemp(join(tmpdir(), prefixo))
  await cp(peca, dir, { recursive: true })
  const arquivos = [fonte, ...Object.values(campos).filter((v) => typeof v === 'string' && /^(img|vid|esfera)\//.test(v))]
  for (const a of arquivos) {
    if (!a || !existsSync(join(publico, a))) continue
    await mkdir(dirname(join(dir, a)), { recursive: true })
    await copyFile(join(publico, a), join(dir, a))
  }
  return { dir, remover: () => rm(dir, { recursive: true, force: true }).catch(() => {}) }
}

/**
 * Grava em `saida` o vídeo como a cena o mostra: os trechos escolhidos em sequência (o último segue até o fim da cena).
 * trechos: [{ de, ate }] em segundos do vídeo; um só, sem `ate`, é o instante em que ele começa.
 */
export async function cortarVideo(entrada, saida, trechos, segundos) {
  const partes = trechos.map((t, i) => `[0:v]trim=start=${t.de}${i < trechos.length - 1 ? `:end=${t.ate}` : ''},setpts=PTS-STARTPTS[p${i}]`)
  const filtro = `${partes.join(';')};${trechos.map((_, i) => `[p${i}]`).join('')}concat=n=${trechos.length}:v=1:a=0[v]`
  await mkdir(dirname(saida), { recursive: true })
  const parcial = `${saida}.parcial.mp4`
  try {
    await executar('ffmpeg', ['-v', 'error', '-y', '-i', entrada, '-filter_complex', filtro, '-map', '[v]', '-t', String(segundos),
      '-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', String(CQ_DO_CLIPE), '-b:v', '0', '-pix_fmt', 'yuv420p', '-g', '30', parcial], { windowsHide: true, maxBuffer: 16 * 2 ** 20 })
    await copyFile(parcial, saida)
  } finally {
    await rm(parcial, { force: true })
  }
}
