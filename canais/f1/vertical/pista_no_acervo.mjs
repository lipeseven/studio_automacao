// Botão "Pista no acervo" (conferirAvisos em montagem.mjs): diz em que pé está a pista do vídeo e o que falta; com o mod completo, pede o
// preparo (preparar_pista.mjs). Só lê pastas, sem Claude. Também reconhece as pistas prontas, pelo pista.json da pasta de cada uma.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { basename, extname, join, relative, sep } from 'node:path'
import { semAcento } from '@studio/base'

// Nome falado, pasta do mod no acervo, comprimento oficial (m) e como a pista aparece no título, no briefing ou no nome da pasta.
export const CIRCUITOS = [
  ['Hungaroring', 'hungaroring', 4381, /\b(hungaroring|hungria|hungary)\b/], ['Monza', 'monza', 5793, /\bmonza\b/],
  ['Spa-Francorchamps', 'spa', 7004, /\b(spa|francorchamps|belgica)\b/], ['Suzuka', 'suzuka', 5807, /\b(suzuka|japao)\b/],
  ['Singapura', 'singapore', 4927, /\b(singapura|singapore|marina bay)\b/], ['Baku', 'baku', 6003, /\b(baku|azerbaijao)\b/],
  ['Interlagos', 'interlagos', 4309, /\b(interlagos|sao paulo|jose carlos pace)\b/], ['Mônaco', 'monaco', 3337, /\b(monaco|monte carlo)\b/],
  ['Silverstone', 'silverstone', 5891, /\bsilverstone\b/], ['Red Bull Ring', 'red_bull_ring', 4326, /\b(red ?bull ?ring|spielberg|austria)\b/],
  ['Zandvoort', 'zandvoort', 4259, /\b(zandvoort|holanda)\b/], ['Imola', 'imola', 4909, /\b(imola|enzo e dino ferrari)\b/],
  ['Barcelona', 'barcelona', 4657, /\b(barcelona|catalunya|catalunha|montmelo)\b/], ['Madring', 'madring', 5416, /\b(madring|madri|madrid)\b/],
  ['Circuito das Américas', 'cota', 5513, /\b(cota|austin|circuito das americas|circuit of the americas)\b/],
  ['Gilles Villeneuve', 'montreal', 4361, /\b(gilles villeneuve|montreal|canada)\b/], ['Hermanos Rodríguez', 'mexico', 4304, /\b(hermanos rodriguez|mexico)\b/],
  ['Las Vegas', 'las_vegas', 6201, /\blas vegas\b/], ['Miami', 'miami', 5412, /\bmiami\b/], ['Albert Park', 'melbourne', 5278, /\b(albert park|melbourne)\b/],
  ['Xangai', 'shanghai', 5451, /\b(xangai|shanghai)\b/], ['Sakhir', 'bahrain', 5412, /\b(sakhir|bahrein|bahrain)\b/], ['Jeddah', 'jeddah', 6174, /\b(jeddah|jidda)\b/],
  ['Lusail', 'lusail', 5419, /\b(lusail|losail|catar|qatar)\b/], ['Yas Marina', 'yas_marina', 5281, /\b(yas marina|abu dhabi)\b/],
].map(([nome, pasta, metros, re]) => ({ nome, pasta, metros, re }))

const simples = (t) => semAcento(String(t)).toLowerCase().replace(/[_\W]+/g, ' ')
const cheio = async (arq) => (await stat(arq).catch(() => null))?.size > 0
const entradas = (dir) => readdir(dir, { withFileTypes: true }).catch(() => [])

async function arquivosDe(dir) {
  const todos = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => [])
  return todos.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name))
}

export const PASTA_DO_ACERVO = 'canais/f1/acervo/modelos3d/pistas'
// A pista de um texto curto (título e começo do briefing): com mais de uma, vale a que aparece primeiro.
export function circuitoDe(cabecalho) {
  const texto = simples(cabecalho)
  return CIRCUITOS.map((c) => ({ ...c, onde: texto.search(c.re) })).filter((c) => c.onde >= 0).sort((a, b) => a.onde - b.onde)[0] ?? null
}
// Quantas vezes o nome do circuito (não o do país) aparece num texto longo.
export const vezesCitada = (texto, pista) => simples(texto).match(new RegExp(`\\b${simples(pista).trim()}\\b`, 'g'))?.length ?? 0

const cheioJa = (arq) => { try { return statSync(arq).size > 0 } catch { return false } }
// Pistas registradas: pasta com pista.json e as malhas. Lida na hora, então a que acabou de ficar pronta já vale.
export function pistasProntas(preparadas) {
  let pastas = []
  try { pastas = readdirSync(preparadas, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.')) } catch { return [] }
  return pastas.flatMap((e) => {
    const malhas = join(preparadas, e.name)
    if (!['pista.json', 'circuito.bin', 'circuito.json', 'contorno.json'].every((n) => cheioJa(join(malhas, n)))) return []
    try { const d = JSON.parse(readFileSync(join(malhas, 'pista.json'), 'utf8')); return [{ nome: d.nome, pista: d.pista, pastas: d.pastas ?? [], volta: d.volta, malhas }] } catch { return [] }
  })
}

// Onde a pista está: pasta de malhas (com ou sem contorno) e mod no acervo. `falta` diz o que pôr no acervo quando não há mod inteiro.
// entrada: a pasta da pista no acervo; mod: a pasta do mod, a partir do acervo.
export async function situacaoDaPista({ circuito, acervo, preparadas }) {
  const { nome } = circuito
  const daPista = (e) => circuito.re.test(simples(e.name)) || simples(e.name) === simples(circuito.pasta)
  const achada = (await entradas(preparadas)).find((e) => e.isDirectory() && !e.name.startsWith('.') && daPista(e))
  const pasta = achada ? join(preparadas, achada.name) : null
  const temMalhas = !!pasta && await cheio(join(pasta, 'circuito.bin')) && await cheio(join(pasta, 'circuito.json'))
  const temContorno = !!pasta && await cheio(join(pasta, 'contorno.json'))
  const base = { pasta, temMalhas, temContorno, entrada: null, mod: null, falta: '' }

  // O mod: pasta (ou arquivo compactado) com o nome da pista; o que está dentro pode ter qualquer organização.
  const raiz = await entradas(acervo)
  const pastas = raiz.filter((e) => e.isDirectory() && daPista(e))
  const onde = `${PASTA_DO_ACERVO}/${pastas[0]?.name ?? circuito.pasta}/`
  const depois = 'e aperte "Pista no acervo" de novo.'
  let parte = ''
  let zip = raiz.find((e) => e.isFile() && daPista(e) && /\.(zip|7z|rar)$/i.test(e.name))?.name
  for (const e of pastas) {
    const validos = []
    for (const a of await arquivosDe(join(acervo, e.name))) {
      if (/\.(zip|7z|rar)$/i.test(a)) zip = basename(a)
      if ((extname(a).toLowerCase() === '.kn5' || /^(fast_lane|ideal_line)\.ai$/i.test(basename(a))) && await cheio(a)) validos.push(relative(acervo, a).split(sep))
    }
    const raso = (a, b) => a.length - b.length
    const modelo = validos.filter((a) => /\.kn5$/i.test(a.at(-1))).sort(raso)[0]
    const linha = validos.filter((a) => /\.ai$/i.test(a.at(-1))).sort(raso)[0]
    if (modelo && linha) {
      // A pasta do mod é a que contém o modelo e a linha (que fica em ai/ ou em <traçado>/ai/).
      const [m, l] = [modelo.slice(0, -1), linha.slice(0, -2)]
      let n = 0
      while (n < m.length && n < l.length && m[n] === l[n]) n++
      if (n) return { ...base, entrada: e.name, mod: m.slice(0, n).join('/') }
    }
    if (modelo || linha) parte = modelo ? 'a linha do carro (ai/fast_lane.ai)' : 'o modelo da pista (arquivo .kn5)'
  }
  if (zip) return { ...base, falta: `O mod da pista ${nome} parece estar compactado (${zip}). Extraia em ${onde} ${depois}` }
  if (parte) return { ...base, falta: `O mod da pista ${nome} está incompleto: falta ${parte}. Ponha o mod inteiro em ${onde} ${depois}` }
  return { ...base, falta: `Não há mod da pista ${nome} no acervo. Ponha a pasta do mod para Assetto Corsa em ${onde} ${depois}` }
}

// prontas: as pistas que a montagem já reconhece ({ nome, pista }).
export async function conferirPista({ cabecalho, prontas, acervo, preparadas }) {
  const circuito = circuitoDe(cabecalho)
  if (!circuito) return { ok: false, texto: 'Não reconheci a pista pelo título nem pelo começo do briefing. Escreva o nome do circuito no título do roteiro e confira de novo.' }
  const { nome, pasta } = circuito
  if (prontas.some((p) => p.pista === pasta)) return { ok: true, texto: `A pista ${nome} está pronta para a montagem. Você não precisa mandar nada.` }
  const s = await situacaoDaPista({ circuito, acervo, preparadas })
  const preparar = { chave: pasta, nome: `Preparar a pista ${nome}` }
  if (s.temMalhas) return { ok: false, preparar, texto: `As malhas da pista ${nome} já existem. Comecei a conferir e registrar a pista: segue sozinho, com o andamento aqui e na Fila.` }
  if (!s.mod) return { ok: false, texto: s.falta }
  return { ok: false, preparar, texto: `O mod da pista ${nome} está completo no acervo (${s.mod}). Comecei a preparar a pista no estilo do vertical: segue sozinho, com o andamento aqui e na Fila. Os arquivos do acervo não são alterados.` }
}
