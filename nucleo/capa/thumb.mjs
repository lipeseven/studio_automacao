// Capa em thumb: fundo de estúdio, uma palavra gigante, a figura na frente dela e marcas de destaque.
// Sem nada de assunto: fonte e modelos vêm do canal. Aqui só o desenho (sharp) e a chamada ao render do modelo (Blender).
import { spawn } from 'node:child_process'
import { existsSync, lstatSync, readdirSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { escapar } from './desenho.mjs'

// Cada estilo é um jeito de montar; a vista é a que combina com ele (dá para trocar).
export const ESTILOS = {
  perfil: { nome: 'Perfil (fundo claro, palavra em cima)', vista: 'lado', escuro: false, texto: { y: 0.4, alto: 0.42 }, figura: { base: 0.9, largura: 0.9, alto: 0.6 } },
  planta: { nome: 'Planta (grade técnica, palavra embaixo)', vista: 'cima', escuro: false, texto: { y: 0.8, alto: 0.24 }, figura: { base: 0.64, largura: 0.86, alto: 0.56 } },
  palco: { nome: 'Palco (fundo escuro, palavra em cima)', vista: 'tres_quartos', escuro: true, texto: { y: 0.32, alto: 0.42 }, figura: { base: 0.93, largura: 0.86, alto: 0.64 } },
}
export const VISTAS = { lado: 'De lado', cima: 'De cima', tres_quartos: 'Três quartos', frente: 'De frente' }
export const MARCAS = { cantos: 'Cantos de destaque', circulo: 'Círculo à mão', seta: 'Seta' }

const svg = (corpo, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${corpo}</svg>`)

function fundo(estilo, L, A) {
  const tela = (corpo) => svg(corpo, L, A)
  const degrade = (a, b) => `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${L}" height="${A}" fill="url(#g)"/>`
  if (estilo === 'palco') {
    return tela(`<defs><radialGradient id="r" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#4a4b4f"/><stop offset="1" stop-color="#141518"/></radialGradient>
      <linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8c92" stop-opacity="0"/><stop offset="0.35" stop-color="#8a8c92" stop-opacity="0.45"/><stop offset="1" stop-color="#1b1c20" stop-opacity="0.2"/></linearGradient></defs>
      <rect width="${L}" height="${A}" fill="url(#r)"/><rect y="${A * 0.66}" width="${L}" height="${A * 0.34}" fill="url(#c)"/>`)
  }
  if (estilo === 'planta') {
    const linhas = []
    for (let x = 0; x <= L; x += 60) linhas.push(`<path d="M${x} 0V${A}" stroke="#7d8494" stroke-opacity="${x % 300 ? 0.16 : 0.34}" stroke-width="1.5"/>`)
    for (let y = 0; y <= A; y += 60) linhas.push(`<path d="M0 ${y}H${L}" stroke="#7d8494" stroke-opacity="${y % 300 ? 0.16 : 0.34}" stroke-width="1.5"/>`)
    for (const r of [260, 520]) linhas.push(`<circle cx="${L * 0.78}" cy="${A * 0.28}" r="${r}" fill="none" stroke="#7d8494" stroke-opacity="0.25" stroke-width="1.5" stroke-dasharray="14 8"/>`)
    return tela(degrade('#d9dce2', '#c3c7cf') + linhas.join(''))
  }
  // perfil: parede clara e piso com perspectiva
  const piso = []
  for (let i = -14; i <= 14; i++) piso.push(`<path d="M${L / 2 + i * 90} ${A * 0.74}L${L / 2 + i * 330} ${A}" stroke="#8d929c" stroke-opacity="0.22" stroke-width="1.5"/>`)
  for (const f of [0.76, 0.8, 0.86, 0.94]) piso.push(`<path d="M0 ${A * f}H${L}" stroke="#8d929c" stroke-opacity="0.2" stroke-width="1.5"/>`)
  return tela(degrade('#d6d8dc', '#b4b7bd') + `<rect y="${A * 0.74}" width="${L}" height="${A * 0.26}" fill="#c9ccd1" opacity="0.6"/>` + piso.join(''))
}

// Texto branco no tamanho que enche a caixa, depois pintado com o degradê (dest-in).
async function letras(texto, { largura, alto, fonte, familia, cores, espaco = 0 }) {
  const marcacao = `<span foreground="#ffffff"${espaco ? ` letter_spacing="${espaco}"` : ''}>${escapar(texto)}</span>`
  const forma = await sharp({ text: { text: marcacao, font: familia, ...(fonte && existsSync(fonte) ? { fontfile: fonte } : {}), width: Math.round(largura), height: Math.round(alto), rgba: true } }).png().toBuffer()
  const { width, height } = await sharp(forma).metadata()
  const tinta = svg(`<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="${cores[0]}"/><stop offset="1" stop-color="${cores[1]}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#t)"/>`, width, height)
  return { input: await sharp(tinta).composite([{ input: forma, blend: 'dest-in' }]).png().toBuffer(), width, height }
}

// sharp não aceita camada maior que a tela nem posição que saia dela sem corte: recorta a parte que aparece.
async function camada(input, width, height, left, top, L, A) {
  left = Math.round(left)
  top = Math.round(top)
  const x = Math.max(0, -left)
  const y = Math.max(0, -top)
  const w = Math.min(width - x, L - Math.max(0, left))
  const h = Math.min(height - y, A - Math.max(0, top))
  if (w < 1 || h < 1) return null
  const corte = x || y || w !== width || h !== height ? await sharp(input).extract({ left: x, top: y, width: w, height: h }).png().toBuffer() : input
  return { input: corte, left: Math.max(0, left), top: Math.max(0, top) }
}

export function desenhoDaMarca({ tipo, x = 0.5, y = 0.5, t = 1 }, { cor, escuro, largura: L = 1920, altura: A = 1080 }) {
  const tela = (corpo) => svg(corpo, L, A)
  const cx = x * L
  const cy = y * A
  if (tipo === 'circulo') {
    const r = 115 * t
    return tela(`<g fill="none" stroke="#d81f26" stroke-linecap="round" stroke-width="${7 * t}"><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.9}" transform="rotate(-12 ${cx} ${cy})"/><ellipse cx="${cx + 7 * t}" cy="${cy - 4 * t}" rx="${r * 1.05}" ry="${r * 0.86}" transform="rotate(9 ${cx} ${cy})" stroke-width="${4 * t}"/></g>`)
  }
  if (tipo === 'seta') {
    // A ponta fica em (x, y); o rabo desce para a esquerda.
    const p = (dx, dy) => `${cx + dx * t} ${cy + dy * t}`
    return tela(`<g fill="none" stroke="${escuro ? '#ffffff' : '#15161a'}" stroke-width="${11 * t}" stroke-linecap="round" stroke-linejoin="round"><path d="M${p(-130, 190)}Q${p(5, 120)} ${p(0, 0)}"/><path d="M${p(-48, 42)}L${p(0, 0)}L${p(30, 60)}"/></g>`)
  }
  const m = 95 * t
  const b = 40 * t
  const canto = (sx, sy) => `<path d="M${cx + sx * m} ${cy + sy * (m - b)}V${cy + sy * m}H${cx + sx * (m - b)}"/>`
  const cantos = [canto(-1, -1), canto(1, -1), canto(-1, 1), canto(1, 1)].join('')
  return tela(`<g fill="none" stroke-linecap="square"><g stroke="${cor}" stroke-opacity="0.35" stroke-width="${24 * t}">${cantos}</g><g stroke="${cor}" stroke-width="${11 * t}">${cantos}</g></g>`)
}

// O render deixa uma névoa quase invisível no chão inteiro: sem tirar, vira um retângulo no fundo claro e encolhe a figura.
// E a sombra chega à borda do render ainda visível (de cima, principalmente), virando um corte reto: ela some aos poucos
// antes da borda, em cantos arredondados. O que é quase opaco (o modelo) não muda.
async function semNevoa(figura, piso = 16) {
  const k = 255 / (255 - piso)
  const { data, info } = await sharp(figura, { failOn: 'none' }).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const faixa = Math.max(1, Math.round(h * 0.12))
  for (let y = 0, i = 3; y < h; y++) {
    const dy = Math.max(0, faixa - Math.min(y, h - 1 - y)) / faixa
    for (let x = 0; x < w; x++, i += 4) {
      let a = Math.max(0, (data[i] - piso) * k)
      if (a < 200) {
        const dx = Math.max(0, faixa - Math.min(x, w - 1 - x)) / faixa
        if (dx || dy) {
          const fica = 1 - Math.min(1, Math.hypot(dx, dy))
          a *= fica * fica * (3 - 2 * fica)
        }
      }
      data[i] = Math.round(a)
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer()
}

// Onde está o que é sólido na figura (sem a sombra), em frações dela.
async function miolo(png) {
  const { data, info } = await sharp(png).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  let x0 = w, x1 = -1, y0 = h, y1 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[y * w + x] < 230) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      y1 = y
    }
  }
  if (x1 < 0) return { x: 0.5, y: 0.5, w: 1, h: 1 }
  return { x: (x0 + x1 + 1) / 2 / w, y: (y0 + y1 + 1) / 2 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h }
}

// Caixa de cada marca (meio e tamanho, em frações da tela), para o ímã.
export function caixaDaMarca({ tipo, x = 0.5, y = 0.5, t = 1 }, L = 1920, A = 1080) {
  if (tipo === 'seta') return { x: x - (50 * t) / L, y: y + (95 * t) / A, w: (160 * t) / L, h: (190 * t) / A }
  const [w, h] = tipo === 'circulo' ? [242 * t, 207 * t] : [190 * t, 190 * t]
  return { x, y, w: w / L, h: h / A }
}

// caixas: se vier um objeto, sai com o meio e o tamanho da figura, da palavra e das marcas (frações da tela), para o ímã da prévia.
// dados: a thumb guardada. figura: caminho da imagem (com fundo vazado: fica na frente da palavra; sem: vira o fundo) ou null.
export async function desenharThumb(dados, figura, { fonte, familia = 'Arial Black', largura: L = 1920, altura: A = 1080, caixas } = {}) {
  const estilo = ESTILOS[dados.estilo] ?? ESTILOS.perfil
  let escuro = estilo.escuro
  const camadas = []
  let base = fundo(ESTILOS[dados.estilo] ? dados.estilo : 'perfil', L, A)
  let recorte = null
  if (figura) {
    const meta = await sharp(figura, { failOn: 'none' }).metadata()
    const vazada = meta.hasAlpha && !(await sharp(figura, { failOn: 'none' }).stats()).isOpaque
    if (vazada) recorte = await sharp(await semNevoa(figura)).trim({ threshold: 2 }).png().toBuffer()
    else {
      // Foto sem fundo vazado vira o fundo: escurecida, com a palavra clara, para ler em qualquer imagem.
      base = await sharp(figura, { failOn: 'none' }).rotate().resize(L, A, { fit: 'cover', position: sharp.strategy.attention }).png().toBuffer()
      escuro = true
      camadas.push({ input: svg(`<rect width="${L}" height="${A}" fill="#000" opacity="0.35"/>`, L, A), left: 0, top: 0 })
    }
  }
  const pos = dados.texto ?? { x: 0, y: 0 }
  const meio = { x: L / 2 + (pos.x ?? 0) * L, y: estilo.texto.y * A + (pos.y ?? 0) * A }
  const escala = dados.tamanhoTexto ?? 1
  const cores = escuro ? ['#ffffff', '#b9bbc2'] : ['#0b0c0f', '#4b4e57']
  let topoDaPalavra = meio.y - (estilo.texto.alto * A) / 2
  if (dados.palavra?.trim()) {
    const p = await letras(dados.palavra.trim(), { largura: L * 0.84 * escala, alto: A * estilo.texto.alto * escala, fonte, familia, cores })
    topoDaPalavra = meio.y - p.height / 2
    if (caixas) caixas.texto = { x: meio.x / L, y: meio.y / A, w: p.width / L, h: p.height / A }
    camadas.push(await camada(p.input, p.width, p.height, meio.x - p.width / 2, topoDaPalavra, L, A))
  }
  if (dados.rotulo?.trim()) {
    const r = await letras(dados.rotulo.trim().toUpperCase(), { largura: L * 0.6, alto: A * 0.042, fonte: null, familia: 'Segoe UI', cores: [cores[1], cores[1]], espaco: 14000 })
    camadas.push(await camada(r.input, r.width, r.height, meio.x - r.width / 2, topoDaPalavra - r.height - A * 0.03, L, A))
  }
  if (recorte) {
    const meta = await sharp(recorte).metadata()
    const t = dados.tamanho ?? 1
    const k = Math.min((L * estilo.figura.largura) / meta.width, (A * estilo.figura.alto) / meta.height) * t
    const w = Math.round(meta.width * k)
    const h = Math.round(meta.height * k)
    const c = dados.carro ?? { x: 0, y: 0 }
    const png = await sharp(recorte).resize(w, h).png().toBuffer()
    // A base é do tamanho 1: aumentar cresce a partir do meio da figura.
    const centroY = estilo.figura.base * A - h / t / 2 + (c.y ?? 0) * A
    if (caixas) {
      const m = await miolo(png)
      caixas.carro = { x: 0.5 + (c.x ?? 0) + ((m.x - 0.5) * w) / L, y: (centroY + (m.y - 0.5) * h) / A, w: (m.w * w) / L, h: (m.h * h) / A }
    }
    camadas.push(await camada(png, w, h, L / 2 + (c.x ?? 0) * L - w / 2, centroY - h / 2, L, A))
  }
  if (caixas) caixas.marcas = (dados.marcas ?? []).map((m) => caixaDaMarca(m, L, A))
  for (const m of dados.marcas ?? []) camadas.push({ input: desenhoDaMarca(m, { cor: dados.destaque ?? '#1dff4a', escuro, largura: L, altura: A }), left: 0, top: 0 })
  return sharp(base).composite(camadas.filter(Boolean)).removeAlpha().png().toBuffer()
}

// ---------------------------------------------------------------- render do modelo

const SCRIPT = fileURLToPath(new URL('./render3d.py', import.meta.url))

// O atalho da loja é um "app execution alias": existsSync diz que não existe (stat falha), lstat o enxerga.
const haArquivo = (c) => {
  try {
    lstatSync(c)
    return true
  } catch {
    return false
  }
}

export function acharBlender(env = process.env) {
  const lojas = env.LOCALAPPDATA ? [join(env.LOCALAPPDATA, 'Microsoft', 'WindowsApps', 'blender-launcher.exe')] : [] // versão da loja: só o atalho pode ser executado
  const fundacao = 'C:/Program Files/Blender Foundation'
  let instalados = []
  try {
    instalados = readdirSync(fundacao).sort().reverse().map((v) => join(fundacao, v, 'blender.exe'))
  } catch { /* não instalado assim */ }
  return [env.OFICINA_BLENDER, ...instalados, ...lojas].find((c) => c && haArquivo(c)) ?? null
}

async function rodarBlender(pedido) {
  const exe = acharBlender()
  if (!exe) throw new Error('Blender não encontrado. Instale o Blender (grátis) ou escolha uma imagem do acervo.')
  await mkdir(dirname(pedido.saida), { recursive: true })
  const arquivo = `${pedido.saida}.pedido.json`
  await writeFile(arquivo, JSON.stringify(pedido))
  await rm(`${pedido.saida}.erro`, { force: true })
  try {
    await new Promise((ok, falha) => {
      const p = spawn(exe, ['--background', '--factory-startup', '--python', SCRIPT, '--', arquivo], { stdio: 'ignore', windowsHide: true })
      const prazo = setTimeout(() => p.kill(), 10 * 60_000)
      p.on('error', (e) => { clearTimeout(prazo); falha(e) })
      p.on('exit', () => { clearTimeout(prazo); ok() })
    })
    if (!existsSync(pedido.saida)) {
      const motivo = await readFile(`${pedido.saida}.erro`, 'utf8').catch(() => '')
      throw new Error(`O Blender não gerou a imagem. ${motivo.trim().split('\n').pop() ?? ''}`.trim())
    }
  } finally {
    await rm(arquivo, { force: true })
    await rm(`${pedido.saida}.erro`, { force: true })
  }
}

// Trocável nos testes (que não abrem o Blender).
export const motor = { render: rodarBlender }
