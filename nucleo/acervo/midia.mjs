// Leitura de imagens e vídeos do acervo com ffmpeg/ffprobe: medidas, miniatura e assinatura visual.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
// Para o sharp a imagem vai na memória: aberta pelo caminho, o Windows segura o arquivo e a repetida não pode ser apagada (EBUSY).
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import sharp from 'sharp'

export const IMAGENS = new Set(['.jpg', '.jpeg', '.jfif', '.jpe', '.png', '.webp', '.gif', '.bmp', '.avif'])
export const VIDEOS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'])
export const AUDIOS = new Set(['.mp3', '.wav', '.flac', '.ogg', '.opus', '.m4a', '.aac'])
export const tipoDe = (arquivo) => {
  const ext = extname(arquivo).toLowerCase()
  return IMAGENS.has(ext) ? 'imagem' : VIDEOS.has(ext) ? 'video' : AUDIOS.has(ext) ? 'audio' : null
}

export function rodar(comando, args, { minutos = 3 } = {}) {
  return new Promise((ok, falhou) => {
    const filho = spawn(comando, args, { windowsHide: true })
    const partes = []
    let erros = ''
    const limite = setTimeout(() => filho.kill(), minutos * 60_000)
    filho.stdout.on('data', (p) => partes.push(p))
    filho.stderr.setEncoding('utf8').on('data', (p) => (erros = (erros + p).slice(-2000)))
    filho.on('error', (e) => (clearTimeout(limite), falhou(e)))
    filho.on('close', (codigo) => {
      clearTimeout(limite)
      if (codigo === 0) ok(Buffer.concat(partes))
      else falhou(new Error(erros.trim().split(/\r?\n/).pop() || `${comando} parou com código ${codigo}`))
    })
  })
}

export const hashDe = (arquivo) =>
  new Promise((ok, falhou) => {
    const h = createHash('sha1')
    createReadStream(arquivo)
      .on('data', (p) => h.update(p))
      .on('error', falhou)
      .on('end', () => ok(h.digest('hex')))
  })

export async function medir(arquivo) {
  const dados = JSON.parse(
    (await rodar('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', arquivo])).toString('utf8'),
  )
  const v = dados.streams?.find((s) => s.codec_type === 'video')
  const duracao = Number(dados.format?.duration)
  const tempo = Number.isFinite(duracao) ? Math.round(duracao * 100) / 100 : null
  if (v?.width && v?.height) return { largura: v.width, altura: v.height, duracao: tempo }
  if (dados.streams?.some((s) => s.codec_type === 'audio')) return { largura: null, altura: null, duracao: tempo }
  throw new Error('não consegui ler as medidas')
}

// Fundo vazado de verdade: algum ponto da imagem deixa ver o que está atrás. Ter o canal alfa todo opaco não conta.
export async function temTransparencia(arquivo) {
  try {
    const imagem = sharp(await readFile(arquivo), { failOn: 'none' })
    return (await imagem.metadata()).hasAlpha === true && !(await imagem.stats()).isOpaque
  } catch {
    return false // formato que o sharp não lê (bmp)
  }
}

// GIF com mais de um quadro: no vídeo ele continua sendo GIF (copiado como está).
export async function gifAnimado(arquivo) {
  try {
    const m = await sharp(await readFile(arquivo), { failOn: 'none' }).metadata()
    return m.format === 'gif' && m.pages > 1
  } catch {
    return false
  }
}

// Impressão visual: dHash de 64 bits (forma) mais as cores médias de uma grade 4x4.
// O hash comum ignora cor, então a cor entra na comparação para a mesma imagem com outra cor contar como outra.
export async function assinatura(arquivo) {
  const forma = await rodar('ffmpeg', ['-v', 'error', '-i', arquivo, '-vf', 'scale=9:8:flags=area,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'])
  const cor = await rodar('ffmpeg', ['-v', 'error', '-i', arquivo, '-vf', 'scale=4:4:flags=area,format=rgb24', '-frames:v', '1', '-f', 'rawvideo', '-'])
  if (forma.length < 72 || cor.length < 48) throw new Error('assinatura incompleta')
  let bits = 0n
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits = (bits << 1n) | (forma[y * 9 + x] > forma[y * 9 + x + 1] ? 1n : 0n)
  return { dhash: bits.toString(16).padStart(16, '0'), cor: [...cor.subarray(0, 48)], alfa: await temTransparencia(arquivo) }
}

const bitsDiferentes = (a, b) => {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`)
  let n = 0
  while (x) (n += Number(x & 1n)), (x >>= 1n)
  return n
}

// Mesma imagem em qualidades diferentes: forma igual, cor igual e mesma proporção. A vazada e a de fundo cheio são duas (quem compara o alfa é o acervo).
export function mesmaImagem(a, b) {
  if (!a.dhash || !b.dhash || !a.cor || !b.cor) return false
  const proporcao = Math.abs(a.largura / a.altura - b.largura / b.altura) / (a.largura / a.altura)
  if (proporcao > 0.04) return false
  if (bitsDiferentes(a.dhash, b.dhash) > 6) return false
  const dif = a.cor.reduce((s, v, i) => s + Math.abs(v - b.cor[i]), 0) / a.cor.length
  return dif <= 14
}

// Miniatura de até 640 px de largura; em vídeo, um quadro do meio. `momento` (0 a 1) escolhe o quadro.
export async function miniatura(arquivo, destino, { tipo, duracao, momento = 0.35 }) {
  if (tipo === 'audio') {
    // áudio não tem quadro: a miniatura é o desenho da forma de onda
    await rodar('ffmpeg', ['-v', 'error', '-y', '-i', arquivo, '-filter_complex', 'aformat=channel_layouts=mono,showwavespic=s=640x360:colors=0x9b7bff', '-frames:v', '1', '-q:v', '4', destino])
    return
  }
  const args = ['-v', 'error', '-y']
  if (tipo === 'video') args.push('-ss', String(Math.max(0.3, (duracao ?? 2) * momento).toFixed(2)))
  args.push('-i', arquivo, '-vf', "scale='min(640,iw)':-2", '-frames:v', '1', '-q:v', '4', destino)
  await rodar('ffmpeg', args)
}
