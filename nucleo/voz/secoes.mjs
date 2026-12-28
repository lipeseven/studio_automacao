// Os capítulos narrados do roteiro de agora: o título (dito no começo da voz) e os parágrafos.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pastaDoVideo } from '@studio/canais'
import { secoesDoRoteiro } from '@studio/roteiro'

export async function secoesDoVideo(id, video, pasta) {
  const texto = await readFile(join(pastaDoVideo(id, video, pasta), 'roteiro', 'roteiro.md'), 'utf8').catch(() => '')
  return secoesDoRoteiro(texto).map((s, n) => ({ n, titulo: s.titulo ?? 'Roteiro', paragrafos: s.titulo ? [`${s.titulo}.`, ...s.paragrafos] : s.paragrafos })).filter((s) => s.paragrafos.length)
}
