// ffmpeg da gravação: tirar o áudio do vídeo do OBS sem perda, medir o volume, preparar a escuta da tela e gravar o áudio cortado.
import { spawn } from 'node:child_process'
import { rm, writeFile } from 'node:fs/promises'
import { FUSAO, fundir } from './pedacos.mjs'

function rodar(comando, args, { binario = false } = {}) {
  return new Promise((ok, falha) => {
    const p = spawn(comando, args, { windowsHide: true })
    const saida = []
    let erro = ''
    p.stdout.on('data', (d) => saida.push(d))
    p.stderr.on('data', (d) => (erro = (erro + d).slice(-4000)))
    p.on('error', falha)
    p.on('close', (c) => {
      if (c !== 0) return falha(new Error(erro.trim().split('\n').slice(-2).join(' ').slice(0, 300) || `${comando} saiu com ${c}`))
      ok(binario ? Buffer.concat(saida) : { saida: Buffer.concat(saida).toString('utf8'), erro })
    })
  })
}

export const duracaoDoArquivo = async (arquivo) => Number((await rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo])).saida)

// Tira o áudio para FLAC de 24 bits (o que sai do decodificador, sem recomprimir). O OBS pode gravar várias faixas: vale a primeira com som.
export async function extrairAudio(origem, destino) {
  const faixas = (await rodar('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', origem])).saida.split('\n').filter((l) => l.trim()).length
  if (!faixas) throw new Error('Esse arquivo não tem áudio nenhum. Confira no OBS se o microfone estava ligado na gravação.')
  for (let f = 0; f < faixas; f++) {
    // aresample=async preenche buracos do relógio do OBS; volumedetect só mede.
    const { erro } = await rodar('ffmpeg', ['-v', 'info', '-hide_banner', '-nostats', '-y', '-i', origem, '-map', `0:a:${f}`, '-vn', '-af', 'aresample=async=1:first_pts=0,volumedetect', '-c:a', 'flac', '-sample_fmt', 's32', '-map_metadata', '-1', destino])
    const pico = Number(erro.match(/max_volume: (-?[\d.]+|-inf) dB/)?.[1] ?? -91)
    if (pico > -55) return duracaoDoArquivo(destino)
  }
  await rm(destino, { force: true })
  throw new Error('O áudio desse arquivo está mudo. Confira no OBS se o microfone estava ligado e na faixa certa.')
}

// Junta gravações numa só, na ordem, com um segundo de silêncio entre elas. Os arquivos de origem não mudam.
export async function emendar(arquivos, destino) {
  const filtro = arquivos.map((_, i) => `[${i}:a]asetpts=N/SR/TB,aresample=48000,aformat=sample_fmts=s32:channel_layouts=stereo${i < arquivos.length - 1 ? ',apad=pad_dur=1' : ''}[a${i}]`).join(';')
  await rodar('ffmpeg', ['-v', 'error', '-y', ...arquivos.flatMap((a) => ['-i', a]), '-filter_complex', `${filtro};${arquivos.map((_, i) => `[a${i}]`).join('')}concat=n=${arquivos.length}:v=0:a=1[f]`, '-map', '[f]', '-c:a', 'flac', '-sample_fmt', 's32', destino])
  return duracaoDoArquivo(destino)
}

// Complemento: entra no fim da gravação que já existe, numa gravação só.
export const emendarNoFim = (primeiro, segundo, destino) => emendar([primeiro, segundo], destino)

// Volume a cada 10 ms, de 0 (silêncio) a 90 (máximo), e o limiar acima do qual há voz.
export async function medirNivel(arquivo) {
  const bruto = await rodar('ffmpeg', ['-v', 'error', '-i', arquivo, '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], { binario: true })
  const amostras = new Int16Array(bruto.buffer, bruto.byteOffset, Math.floor(bruto.length / 2))
  const nivel = []
  for (let k = 0; k < amostras.length; k += 80) {
    let soma = 0
    const fim = Math.min(k + 80, amostras.length)
    for (let x = k; x < fim; x++) soma += amostras[x] ** 2
    const db = 10 * Math.log10(soma / (fim - k) / 32768 ** 2 + 1e-9)
    nivel.push(Math.max(0, Math.min(90, Math.round(db + 90))))
  }
  return { nivel, limiar: limiarDaVoz(nivel) }
}

export function limiarDaVoz(nivel) {
  const ordem = [...nivel].sort((a, b) => a - b)
  const em = (x) => ordem[Math.floor((ordem.length - 1) * x)] ?? 0
  const [piso, teto] = [em(0.1), em(0.95)]
  return Math.round(Math.min(teto - 12, Math.max(teto - 35, piso + 0.35 * (teto - piso))))
}

// Cópia leve para a tela tocar com os cortes na hora (mono; 48 kHz até 15 minutos, 24 kHz acima disso, para caber na memória).
export const prepararEscuta = (arquivo, destino, duracao) => rodar('ffmpeg', ['-v', 'error', '-y', '-i', arquivo, '-ac', '1', '-ar', duracao > 900 ? '24000' : '48000', '-c:a', 'flac', '-sample_fmt', 's16', destino])

// O áudio final: os pedaços na ordem, com entrada e saída suaves em cada emenda, sem recomprimir. Termina num quadro inteiro do vídeo (60 fps),
// para a voz não adiantar de um capítulo para o outro. Devolve a duração em segundos.
export async function gravarCorte(original, pedacos, destino, fps = 60) {
  const trechos = fundir(pedacos)
  if (!trechos.length) throw new Error('Não sobrou nada no áudio deste capítulo.')
  const total = trechos.reduce((t, p) => t + p.ate - p.de, 0)
  const inteiro = Math.ceil(total * fps - 1e-6) / fps
  const filtro = `${trechos.map((p, i) => `[0:a]atrim=${p.de.toFixed(3)}:${p.ate.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=${FUSAO},afade=t=out:st=${Math.max(0, p.ate - p.de - FUSAO).toFixed(3)}:d=${FUSAO}[a${i}]`).join(';')};${trechos.map((_, i) => `[a${i}]`).join('')}concat=n=${trechos.length}:v=0:a=1,apad=whole_dur=${inteiro.toFixed(5)}[fim]`
  const roteiro = `${destino}.filtro.txt`
  await writeFile(roteiro, filtro) // muitos cortes não cabem na linha de comando
  try {
    await rodar('ffmpeg', ['-v', 'error', '-y', '-i', original, '-/filter_complex', roteiro, '-map', '[fim]', '-c:a', 'flac', '-sample_fmt', 's32', destino])
  } finally {
    await rm(roteiro, { force: true })
  }
  return Math.floor(inteiro * 1000) / 1000 // para baixo: a conta de quadros do vídeo dá o mesmo número
}
