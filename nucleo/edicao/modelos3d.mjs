// Modelos 3D na montagem. O canal declara a pasta em [direcao.<formato>] modelos3d (ver direcao/opcoes.mjs); aqui a lista chega ao Diretor de
// edição e só os arquivos que uma cena usa são copiados para public/ do vídeo. Quem desenha é o Cena3D (motores/remotion/base), dentro da peça.
// Na linha do tempo o Diretor escreve o caminho da lista (relativo ao acervo) e o sistema o troca pelo arquivo do vídeo: modelos/<nome>-<conteúdo>.glb.
import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { copyFile, mkdir, open, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { semAcento } from '@studio/base'
import { modelosDaDirecao, opcoesDaDirecao } from '@studio/direcao/opcoes'

export const PECA_3D = 'modelo-3d' // peça do sistema, só nos canais com modelos
const NO_VIDEO = /^modelos\/[a-z0-9-]+\.glb$/

const apelido = (arquivo) => semAcento(arquivo.split('/').slice(1).join('-').replace(/\.\w+$/, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export const canalTemModelos = (canal) => [canal.direcao, ...(canal.formatos ?? []).map((f) => canal.direcao?.[f])].some((d) => d?.modelos3d)

/** [{ nome, tipo, arquivo, chave }]: `tipo` é a subpasta (carros, pistas...), `arquivo` é relativo ao acervo, `chave` é o começo do nome em public/. */
export async function modelosDoFormato(canal, formato, pasta) {
  const lista = await modelosDaDirecao(canal.id, opcoesDaDirecao(canal, formato), pasta)
  return lista.filter((m) => /\.glb$/i.test(m.arquivo)).map((m) => ({ nome: m.nome, tipo: m.grupo || 'modelos', arquivo: m.arquivo, chave: apelido(m.arquivo) }))
}

// O arquivo em public/ é este modelo do acervo?
export const mesmoModelo = (noVideo, arquivo) => new RegExp(`^modelos/${apelido(arquivo)}-[0-9a-f]{8}\\.glb$`).test(noVideo)

const impressoes = new Map() // caminho → { m, h }: ler 100 MB a cada conferência seria à toa
async function impressao(caminho) {
  const { mtimeMs, size } = await stat(caminho)
  const guardada = impressoes.get(caminho)
  if (guardada?.m === `${mtimeMs}:${size}`) return guardada.h
  const soma = createHash('sha1')
  for await (const parte of createReadStream(caminho)) soma.update(parte)
  const h = soma.digest('hex').slice(0, 8)
  impressoes.set(caminho, { m: `${mtimeMs}:${size}`, h })
  return h
}

/** Copia o modelo para public/ do vídeo, uma vez só. O conteúdo vai no nome: modelo trocado no acervo é arquivo novo, e o render percebe. */
export async function trazerModelo({ id, pasta, pub, modelo }) {
  const origem = join(pasta, id, 'acervo', modelo.arquivo)
  const destino = `modelos/${modelo.chave}-${await impressao(origem)}.glb`
  if (!existsSync(join(pub, destino))) {
    await mkdir(join(pub, 'modelos'), { recursive: true })
    const parcial = join(pub, `${destino}.${process.pid}.parcial`)
    await copyFile(origem, parcial)
    await rename(parcial, join(pub, destino)).catch(async (e) => { await rm(parcial, { force: true }); if (!existsSync(join(pub, destino))) throw e })
  }
  return destino
}

/** Troca, em qualquer profundidade, o caminho da lista pelo arquivo em public/. O que não está na lista fica como veio (a conferência acusa). */
export async function resolverModelos(valor, dados) {
  if (typeof valor === 'string') {
    const modelo = dados.modelos.find((m) => m.arquivo === valor)
    return modelo ? trazerModelo({ ...dados, modelo }) : valor
  }
  if (Array.isArray(valor)) return Promise.all(valor.map((v) => resolverModelos(v, dados)))
  if (valor && typeof valor === 'object') return Object.fromEntries(await Promise.all(Object.entries(valor).map(async ([k, v]) => [k, await resolverModelos(v, dados)])))
  return valor
}

const textos = (valor) => (typeof valor === 'string' ? [valor] : valor && typeof valor === 'object' ? Object.values(valor).flatMap(textos) : [])
export const modelosDaCena = (cena) => textos(cena.props).filter((v) => /\.(glb|gltf)$/i.test(v))

/** Conferência: todo .glb citado precisa ser um modelo já trazido para o vídeo, e a peça do sistema não roda sem modelo. */
export function conferirModelos(linha, pub) {
  const erros = []
  for (const c of linha?.cenas ?? []) {
    const usados = modelosDaCena(c)
    for (const v of usados) if (!NO_VIDEO.test(v) || !existsSync(join(pub, v))) erros.push(`A cena ${c.id} usa o modelo "${v}", que não está na lista de modelos 3D. Copie o caminho exato da lista; se o que a frase pede não está nela, use outra peça.`)
    if (c.peca === PECA_3D && !textos({ m: c.props?.modelo }).some(Boolean)) erros.push(`A cena ${c.id} usa a peça "${PECA_3D}" sem o campo "modelo".`)
  }
  return erros
}

// ---------------------------------------------------------------- o que há dentro de cada modelo (só o cabeçalho do .glb é lido)
const vezes = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[Math.floor(i / 4) * 4 + k], 0))
function matrizDoNo(n) {
  if (n.matrix) return n.matrix
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1]
  const [a, b, c] = n.scale ?? [1, 1, 1]
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...(n.translation ?? [0, 0, 0]), 1]
}
export async function lerModelo(caminho) {
  const arq = await open(caminho)
  try {
    const cab = Buffer.alloc(20)
    await arq.read(cab, 0, 20, 0)
    if (cab.toString('latin1', 0, 4) !== 'glTF') throw new Error('não é um .glb')
    const texto = Buffer.alloc(cab.readUInt32LE(12))
    await arq.read(texto, 0, texto.length, 20)
    const g = JSON.parse(texto.toString('utf8'))
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    const partes = new Set()
    const andar = (i, pai) => {
      const n = g.nodes[i]
      const m = vezes(pai, matrizDoNo(n))
      if (n.mesh != null) {
        if (n.name && !/^(object|mesh|node)?[_.\d]*$/i.test(n.name)) partes.add(n.name)
        for (const p of g.meshes[n.mesh].primitives) {
          const mat = g.materials?.[p.material]?.name
          if (mat) partes.add(mat)
          const a = g.accessors[p.attributes.POSITION]
          for (let k = 0; a?.min && k < 8; k++) {
            const v = [0, 1, 2].map((e) => (k >> e & 1 ? a.max[e] : a.min[e]))
            for (let e = 0; e < 3; e++) { const w = m[e] * v[0] + m[4 + e] * v[1] + m[8 + e] * v[2] + m[12 + e]; min[e] = Math.min(min[e], w); max[e] = Math.max(max[e], w) }
          }
        }
      }
      for (const f of n.children ?? []) andar(f, m)
    }
    for (const i of g.scenes?.[g.scene ?? 0]?.nodes ?? []) andar(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
    return { medidas: max.map((v, i) => Math.round((v - min[i]) * 100) / 100), partes: [...partes] }
  } finally {
    await arq.close()
  }
}

/** Medidas e nomes das partes de cada modelo num arquivo ao lado do vídeo: não cabem no prompt, e o Diretor lê só o que for isolar. */
export async function gravarFichas(id, pasta, modelos, arquivo) {
  const linhas = []
  for (const m of modelos) {
    const f = await lerModelo(join(pasta, id, 'acervo', m.arquivo)).catch(() => null)
    linhas.push(`${m.arquivo} | largura x altura x comprimento no arquivo: ${f ? f.medidas.join(' x ') : '?'} | partes: ${f ? f.partes.join(', ') : '?'}`)
  }
  await writeFile(arquivo, `${linhas.join('\n')}\n`)
}

export function textoDosModelos(modelos, fichas) {
  if (!modelos.length) return ''
  const linhas = modelos.map((m) => `- ${m.nome} (${m.tipo}): ${m.arquivo}`).join('\n')
  return `\nModelos 3D do canal (nome, tipo e caminho). Num campo de modelo, escreva o caminho exatamente como está aqui; o sistema leva o arquivo para o vídeo. Trecho com "modelo" na direção mostra aquele modelo; outro da lista só entra na cena se a frase o cita ou o compara. Nomes das partes (para isolar) e medidas: ${fichas} (uma linha por modelo; procure com Grep pelo caminho).
${linhas}
Peça do sistema "${PECA_3D}": estúdio com câmera, palavra atrás, comparação e parte isolada (campos no manual). Composição diferente: peça sua com o Cena3D.\n`
}

// Dicas dos campos da peça do sistema, no editor da cena.
export const AJUDA_3D = {
  modelo: 'Modelo 3D mostrado. Escolha na lista do canal.',
  modelo2: 'Segundo modelo, ao lado do primeiro, para comparar. Vazio deixa um só.',
  luz: '"claro" é o estúdio branco; "escuro" destaca o contorno e os reflexos.',
  fundo: 'Cor atrás do modelo. Vazio usa a do estúdio escolhido.',
  palavra: 'Palavra gigante atrás do modelo, que cobre parte dela. Vazio deixa só o modelo.',
  corDaPalavra: 'Cor da palavra gigante. Vazio usa preto no estúdio claro e branco no escuro.',
  azimuteDe: 'De onde a câmera olha no começo, em graus: 0 vê a frente, 90 o lado e 180 a traseira.',
  azimuteAte: 'De onde a câmera olha no fim. A diferença para o começo é o quanto ela gira em volta do modelo.',
  elevacaoDe: 'Altura da câmera no começo, em graus: 0 é rente ao chão e 90 é de cima.',
  elevacaoAte: 'Altura da câmera no fim, em graus: 0 é rente ao chão e 90 é de cima.',
  aproximacaoDe: 'Distância no começo: 1 mostra o modelo inteiro, 2 chega duas vezes mais perto.',
  aproximacaoAte: 'Distância no fim: 1 mostra o modelo inteiro, 2 chega duas vezes mais perto.',
  alvoDe: 'Parte do modelo no centro da tela no começo: 0,5 é a ponta da frente, 0 o meio e -0,5 a de trás.',
  alvoAte: 'Parte do modelo no centro da tela no fim: 0,5 é a ponta da frente, 0 o meio e -0,5 a de trás.',
  alvoLadoDe: 'Desvio para um dos lados no começo, de -0,5 a 0,5. Útil quando o que importa não está no meio.',
  alvoLadoAte: 'Desvio para um dos lados no fim, de -0,5 a 0,5.',
  alvoAltura: 'Altura do ponto olhado: 0 é o chão e 1 o topo do modelo.',
  lente: 'Lente da câmera em mm: 35 exagera a perspectiva e 85 achata.',
  partes: 'Nomes das partes que ficam inteiras, separados por vírgula; o resto se apaga. Vazio mostra tudo.',
  resto: 'Quanto do resto continua visível quando uma parte é isolada: 0 some e 1 fica igual.',
  tempoIsolar: 'Palavra em que o resto do modelo começa a se apagar.',
  tempoCamera: 'Palavra em que a câmera começa a andar.',
  tempoFimDaCamera: 'Palavra em que a câmera para. No começo da cena, ela anda até o fim.',
  virar: 'Liga quando o modelo aparece de costas: troca a frente pela traseira.',
}
