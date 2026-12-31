// Folha de contato das artes de um capítulo: o Diretor olha uma ou duas folhas em vez de abrir imagem por imagem
// (cada imagem aberta fica no contexto e é relida a cada passo da chamada).
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const COLUNAS = 4
const LINHAS = 5
const LARGURA = 392
const ARTE = 260
const NOME = 24
const xml = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])

async function celula(pub, arquivo) {
  const origem = join(pub, arquivo)
  const { width, height, pageHeight } = await sharp(origem).metadata()
  const arte = await sharp(origem).resize(LARGURA - 8, ARTE - 8, { fit: 'inside' }).flatten({ background: '#ff00ff' }).png().toBuffer()
  const posta = await sharp(arte).metadata()
  const legenda = `<svg width="${LARGURA}" height="${NOME}"><text x="6" y="17" font-family="Segoe UI" font-size="14" fill="#fff">${xml(`${arquivo} · ${width}x${pageHeight ?? height}`)}</text></svg>`
  return [
    { input: arte, left: Math.round((LARGURA - posta.width) / 2), top: Math.round((ARTE - posta.height) / 2) },
    { input: Buffer.from(legenda), left: 0, top: ARTE },
  ]
}

// Devolve os nomes das folhas gravadas em `destino` (vazio quando o capítulo não tem imagem).
export async function folhasDeContato(pub, arquivos, destino) {
  const imagens = []
  for (const a of [...new Set(arquivos.filter((a) => /\.(jpe?g|png|gif|webp)$/i.test(a ?? '')))]) {
    try { imagens.push(await celula(pub, a)) } catch { /* imagem ilegível fica para o Diretor abrir */ }
  }
  const nomes = []
  for (let i = 0; i < imagens.length; i += COLUNAS * LINHAS) {
    const grupo = imagens.slice(i, i + COLUNAS * LINHAS)
    const camadas = grupo.flatMap((partes, n) => partes.map((p) => ({ ...p, left: p.left + (n % COLUNAS) * LARGURA, top: p.top + Math.floor(n / COLUNAS) * (ARTE + NOME) })))
    const nome = `folha-${nomes.length + 1}.jpg`
    const tela = sharp({ create: { width: COLUNAS * LARGURA, height: Math.ceil(grupo.length / COLUNAS) * (ARTE + NOME), channels: 3, background: '#16171c' } })
    await writeFile(join(destino, nome), await tela.composite(camadas).jpeg({ quality: 88 }).toBuffer())
    nomes.push(nome)
  }
  return nomes
}

export const textoDasFolhas = (dirRel, nomes) => (nomes.length ? `\nImagens deste capítulo, reunidas em folha de contato: ${nomes.map((n) => `${dirRel}/${n}`).join(', ')}. Leia a folha em vez de abrir as imagens uma a uma: abaixo de cada arte estão o nome do arquivo e o tamanho real, e o magenta é fundo vazado. focoX/focoY são frações da própria imagem, não da célula. Abra uma imagem sozinha só quando a folha não bastar para decidir (texto ou detalhe miúdo). No acervo, escolha pela descrição e só abra a miniatura do que for usar.\n` : '')
