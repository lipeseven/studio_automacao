// Desenho da capa em grade: círculos com arte e nome embaixo. Sem nada de assunto; estilo vem dos parâmetros (o canal declara em [capa]).
import { existsSync } from 'node:fs'
import sharp from 'sharp'

const FONTES_PADRAO = ['C:/Windows/Fonts/comicbd.ttf', 'C:/Windows/Fonts/arialbd.ttf']

export const escapar = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function acharFonte(caminho) {
  return [caminho, ...FONTES_PADRAO].find((f) => f && existsSync(f)) ?? null
}

// Distribui n itens em linhas de até `maxColunas`, com a última linha centralizada, e acha o maior círculo que cabe.
export function layout(n, { largura = 1920, altura = 1080, maxColunas = 5, nomes = [] } = {}) {
  const linhas = Math.max(1, Math.ceil(n / maxColunas))
  const colunas = Math.ceil(n / linhas)
  const margem = Math.round(largura * 0.02)
  const livreL = largura - margem * 2
  const livreA = altura - margem * 2
  const celula = livreL / colunas
  let d = 0
  let linhasNome = 1
  for (let volta = 0; volta < 3; volta++) {
    const fonte = 0.17 * (d || celula * 0.9)
    linhasNome = nomes.some((x) => String(x).length * fonte * 0.56 > celula * 0.98) ? 2 : 1
    const alturaPorD = linhas * (1 + 0.03 + linhasNome * 0.17 * 1.2) + (linhas - 1) * 0.04
    d = Math.min(celula * 0.94, livreA / alturaPorD, altura * 0.5)
  }
  d = Math.floor(d)
  const fonte = Math.round(d * 0.17)
  const blocoNome = Math.round(fonte * 1.2 * linhasNome)
  const folga = Math.round(d * 0.03)
  const entreLinhas = Math.round(d * 0.04)
  const alturaTotal = linhas * (d + folga + blocoNome) + (linhas - 1) * entreLinhas
  let y = Math.round((altura - alturaTotal) / 2)
  const posicoes = []
  for (let l = 0; l < linhas; l++) {
    const naLinha = l < linhas - 1 ? colunas : n - colunas * (linhas - 1)
    const larguraLinha = naLinha * celula
    const x0 = (largura - larguraLinha) / 2
    for (let c = 0; c < naLinha; c++) {
      posicoes.push({ cx: Math.round(x0 + celula * c + celula / 2), x: Math.round(x0 + celula * c + (celula - d) / 2), y, d })
    }
    y += d + folga + blocoNome + entreLinhas
  }
  return { linhas, colunas, d, fonte, blocoNome, folga, entreLinhas, celula: Math.floor(celula), posicoes }
}

// Recorta a arte em quadrado: sem ajuste manual usa o ponto de maior destaque da imagem; com ajuste, centro (x,y de 0 a 1) e zoom.
async function arteQuadrada(arquivo, d, { zoom = 1, x = null, y = null } = {}) {
  const base = sharp(arquivo, { failOn: 'none' }).rotate()
  if (x == null || y == null) {
    if (!(zoom > 1)) return base.resize(d, d, { fit: 'cover', position: sharp.strategy.attention }).png().toBuffer()
    x = 0.5
    y = 0.5
  }
  const { width, height } = await sharp(arquivo, { failOn: 'none' }).rotate().metadata().then(async (m) => {
    const girou = m.orientation && m.orientation >= 5
    return { width: girou ? m.height : m.width, height: girou ? m.width : m.height }
  })
  const lado = Math.max(8, Math.floor(Math.min(width, height) / Math.max(1, zoom)))
  const left = Math.min(Math.max(Math.round(x * width - lado / 2), 0), width - lado)
  const top = Math.min(Math.max(Math.round(y * height - lado / 2), 0), height - lado)
  return sharp(arquivo, { failOn: 'none' }).rotate().extract({ left, top, width: lado, height: lado }).resize(d, d).png().toBuffer()
}

export async function circulo(arquivo, d, ajuste, borda, corBorda) {
  const anel = Math.max(4, Math.round(d * borda))
  const mascara = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}" fill="#fff"/></svg>`)
  const contorno = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - anel / 2}" fill="none" stroke="${corBorda}" stroke-width="${anel}"/></svg>`)
  let fundo
  if (arquivo) fundo = await sharp(await arteQuadrada(arquivo, d, ajuste)).flatten({ background: '#20202a' }).png().toBuffer() // recorte sem fundo não fica vazado
  else fundo = await sharp({ create: { width: d, height: d, channels: 3, background: '#3a3a44' } }).png().toBuffer()
  let figura = sharp(fundo).composite([{ input: mascara, blend: 'dest-in' }])
  if (!arquivo) {
    const aviso = Buffer.from(`<svg width="${d}" height="${d}"><text x="50%" y="52%" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(d * 0.09)}" fill="#c9c9d6">[sem imagem]</text></svg>`)
    figura = sharp(await figura.png().toBuffer()).composite([{ input: aviso }])
  }
  return sharp(await figura.png().toBuffer()).composite([{ input: contorno }]).png().toBuffer()
}

async function nome(texto, { largura, fonte, arquivoFonte, cor }) {
  const familia = arquivoFonte ? undefined : 'sans bold'
  const entrada = {
    text: { text: `<span foreground="${cor}">${escapar(texto)}</span>`, font: `${arquivoFonte ? 'Comic Sans MS' : familia} Bold ${fonte}`, ...(arquivoFonte ? { fontfile: arquivoFonte } : {}), width: largura, align: 'center', rgba: true, dpi: 72, wrap: 'word', spacing: 0 },
  }
  const png = await sharp(entrada).png().toBuffer()
  return png
}

// itens: [{ nome, arquivo|null, zoom, x, y }] -> PNG (Buffer)
export async function desenharCapa(itens, estilo = {}) {
  const { largura = 1920, altura = 1080, fundo = '#ffffff', corBorda = '#000000', corTexto = '#000000', borda = 0.04, maxColunas = 5, fonte: caminhoFonte } = estilo
  const arquivoFonte = acharFonte(caminhoFonte)
  const g = layout(itens.length, { largura, altura, maxColunas, nomes: itens.map((i) => i.nome) })
  const camadas = []
  const pecas = await Promise.all(itens.map(async (item, i) => {
    const p = g.posicoes[i]
    const bolinha = await circulo(item.arquivo, g.d, { zoom: item.zoom, x: item.x, y: item.y }, borda, corBorda)
    const rotulo = await nome(item.nome, { largura: g.celula, fonte: g.fonte, arquivoFonte, cor: corTexto })
    const meta = await sharp(rotulo).metadata()
    return [
      { input: bolinha, left: p.x, top: p.y },
      { input: rotulo, left: Math.max(0, Math.round(p.cx - meta.width / 2)), top: p.y + g.d + g.folga },
    ]
  }))
  for (const par of pecas) camadas.push(...par)
  return sharp({ create: { width: largura, height: altura, channels: 3, background: fundo } }).composite(camadas).png().toBuffer()
}
