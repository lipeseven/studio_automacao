// Do vídeo da internet ao clipe: a prévia do site com o segundo escrito em cada quadro, e o corte final (tempo e área) sem áudio.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rodar } from './midia.mjs'

const LETRA = "fontfile='C\\:/Windows/Fonts/arialbd.ttf'"

// A prévia que o player mostra ao arrastar a barra: a mais nítida que caiba em poucas folhas. Null se o site não tem.
export function escolherPrevia(formatos, maximoDeFolhas = 14) {
  const previas = (formatos ?? []).filter((f) => f.ext === 'mhtml' && f.width >= 100 && f.rows && f.columns && f.fps > 0 && f.fragments?.length && f.fragments.length <= maximoDeFolhas)
  return previas.sort((a, b) => b.width - a.width)[0] ?? null
}

// Folhas da prévia com o segundo do vídeo em cada quadro. Devolve os nomes dos arquivos em `dir`.
export async function folhasDaPrevia(previa, dir) {
  const { rows, columns, fps, fragments } = previa
  const escala = Math.max(1, Math.round(320 / previa.width))
  const [largura, altura] = [previa.width * escala, previa.height * escala]
  return Promise.all(fragments.map(async (f, j) => {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'video-search/1.0' } })
    if (!r.ok) throw new Error(`o site recusou a prévia do vídeo (${r.status})`)
    const cru = join(dir, `previa${j + 1}.cru`)
    await writeFile(cru, Buffer.from(await r.arrayBuffer()))
    const rotulos = Array.from({ length: rows * columns }, (_, k) => `drawtext=${LETRA}:text='${Math.round((j * rows * columns + k) / fps)}':x=${(k % columns) * largura + 6}:y=${Math.floor(k / columns) * altura + 5}:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=5`)
    const nome = `previa${j + 1}.jpg`
    await rodar('ffmpeg', ['-v', 'error', '-y', '-i', cru, '-frames:v', '1', '-vf', [`scale=iw*${escala}:-1`, ...rotulos].join(','), '-q:v', '4', join(dir, nome)])
    return nome
  }))
}

export const quadroGrande = (arquivo, segundo, destino) =>
  rodar('ffmpeg', ['-v', 'error', '-y', '-ss', String(segundo), '-i', arquivo, '-frames:v', '1', '-vf', "scale='min(1280,iw)':-2", '-q:v', '3', destino])

// `area`: { x, y, l, a } em frações do quadro (null = quadro inteiro). Recodifica uma vez só, em alta, para o corte cair no quadro exato.
export function cortar(arquivo, destino, { de, ate, area = null }) {
  const recorte = area ? ['-vf', `crop=trunc(iw*${area.l}/2)*2:trunc(ih*${area.a}/2)*2:trunc(iw*${area.x}/2)*2:trunc(ih*${area.y}/2)*2`] : []
  return rodar('ffmpeg', ['-v', 'error', '-y', '-ss', String(de), '-i', arquivo, '-t', String(ate - de), '-map', '0:v:0', '-an', ...recorte, '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', destino], { minutos: 10 })
}
