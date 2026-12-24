// Passo 4 da esteira: rascunho. O Diretor de edição (Opus) e os subagentes por capítulo montam o vídeo a partir da direção aprovada,
// usando as referências do canal como repertório (nunca como receita) e criando peças novas de vez em quando.
// Saem DADOS editáveis (identidade e linha do tempo por capítulo) e, quando preciso, peças novas (código) na biblioteca do canal.
// O render é por capítulo (bloco), 1080p 60 fps, com a voz guia por cima; só o capítulo que mudou é refeito.
// Guardado em dados/videos/<video>/edicao/: identidade.json, cap-NN/linha.json, blocos/cap-NN.mp4, rascunho.mp4, public/ e estado.json.
// Peças do canal: canais/<canal>/src/pecas/<id>/{peca.tsx,peca.json}. Peça criada num vídeo nasce "candidata" e vira "disponivel"
// quando esse vídeo é publicado (promoverPecasDoVideo): assim a biblioteca cresce com o que foi ao ar.
import { spawn } from 'node:child_process'
import { freemem } from 'node:os'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as esbuild from 'esbuild'
import sharp from 'sharp'
import { acervoCompleto, caminhoDoItem, itensDoAcervo } from '@studio/acervo'
import { gravarJson, lerJson, semAcento, sha } from '@studio/base'
import { cameraDaCapa, esferaDoCapitulo, nomeDoCapitulo } from '@studio/capa'
import { ErroDeCanal, ler, listar, PASTA_CANAIS, pastaDoEstilo } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, enfileirar } from '@studio/fila'
import { aoEntrarNoPasso, avancarVideo, limparRodando, marcarRodando, registrarAtividade, verVideo } from '@studio/videos'
import { garantirDirecao, restaurarTrecho, verDirecao } from '@studio/direcao'
import { esperarMemoria } from '@studio/maquina'
import { ancorar, reancorar } from './ancoras.mjs'
import { camposDaPeca } from './campos.mjs'
import { ajustarLinha } from './ajuste.mjs'
import { encadear, encadearVizinhas, sequencia } from './encadear.mjs'
import { dicasDasPecas } from './ajuda.mjs'
import { CAMPOS_DE_ENQUADRE, CAMPOS_DE_ENQUADRE_TEXTO, MAX_PONTOS_DE_CAMERA, enquadreAutomatico, limitesDoCampoDeEnquadre } from './enquadre.mjs'
import { caminhoDoAudio } from '@studio/voz'
import { orientacaoDoBriefing } from '@studio/roteiro'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const VERSAO_DO_DIRETOR = 3 // muda quando o prompt muda: refaz o que foi guardado
const MANUAL = 'nucleo/edicao/MANUAL.md'

const dirVideo = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video)
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'edicao')
const dirPecas = (id, pasta) => join(pasta, id, 'src', 'pecas')
const nome2 = (n) => String(n + 1).padStart(2, '0')
const relativo = (p) => p.replace(/\\/g, '/').replace(RAIZ.replace(/\\/g, '/'), '')
const rodandoAgora = new Set()

// O Opus com as ferramentas da edição: só lê, ou escreve só nas pastas dadas.
const pedirAoDiretor = (pedido, { tarefa, escrever = [], minutos = 25, contexto = '', aoEsperar }) =>
  pedirAoClaude(pedido, { tarefa, ferramentas: escrever.length ? ['Read', 'Glob', 'Grep', 'Write', 'Edit'] : ['Read', 'Glob', 'Grep'], escrever, minutos, contexto, aoEsperar })

// O que toda conversa de edição precisa saber, junto: manual, regras do canal, tipos e o repertório. Vai no prompt de sistema
// (igual para todos os capítulos, o cache o reaproveita), então ninguém gasta turnos lendo esses arquivos um a um.
async function contextoDaEdicao(canal, formato, pasta) {
  const estilo = pastaDoEstilo(canal, formato, pasta)
  const texto = (arq) => readFile(arq, 'utf8').then((t) => t.trim()).catch(() => '')
  const partes = [['Manual do Diretor de edição', await texto(join(RAIZ, MANUAL))], [`Regras do canal "${canal.nome}" (obrigatórias)`, await texto(join(pasta, canal.id, 'CLAUDE.md'))]]
  if (estilo !== join(pasta, canal.id)) partes.push(['Regras do formato (obrigatórias)', await texto(join(estilo, 'CLAUDE.md'))])
  partes.push(['Regras aprendidas (obrigatórias)', await texto(join(estilo, 'regras.md'))])
  partes.push(['motores/remotion/base/tipos.ts', await texto(join(RAIZ, 'motores', 'remotion', 'base', 'tipos.ts'))])
  partes.push(['Repertório de técnicas do canal (repertório, não receita)', await texto(join(estilo, 'referencias', 'folha_estilo.md'))])
  return `Os documentos abaixo já estão completos aqui: não abra os arquivos deles de novo. Quando precisar de várias leituras, faça todas na mesma mensagem.\n\n${partes.filter(([, t]) => t).map(([n, t]) => `<documento nome="${n.replaceAll('"', "'")}">\n${t}\n</documento>`).join('\n\n')}`
}

async function gravarEstado(dir, mudanca) {
  const atual = await lerJson(join(dir, 'estado.json'), {})
  await gravarJson(join(dir, 'estado.json'), { ...atual, ...mudanca, atualizado: new Date().toISOString() })
}

// ---------------------------------------------------------------- biblioteca de peças do canal
async function lerPecas(id, pasta) {
  const raiz = dirPecas(id, pasta)
  const lista = []
  for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
    const hf = existsSync(join(raiz, e.name, 'composicao.html'))
    if (!e.isDirectory() || !(hf || existsSync(join(raiz, e.name, 'peca.tsx')))) continue
    const meta = await lerJson(join(raiz, e.name, 'peca.json'), {})
    lista.push({ id: e.name, nome: meta.nome ?? e.name, descricao: meta.descricao ?? '', motor: hf ? 'hyperframes' : 'remotion', tecnica: meta.tecnica ?? '', estado: meta.estado ?? 'candidata', origem: meta.origem ?? null, usos: meta.usos ?? [], exclusiva: !!meta.exclusiva })
  }
  return lista
}

// Rótulos legíveis dos campos de cada peça (o que a peça declara em `campos`), para o editor não mostrar o nome do código.
const cacheRotulos = new Map()
async function rotulosDasPecas(id, pasta, pecas) {
  const saida = {}
  await Promise.all(pecas.map(async (p) => {
    const arq = join(dirPecas(id, pasta), p.id, 'peca.tsx')
    const st = await stat(arq).catch(() => null)
    if (!st) return
    let c = cacheRotulos.get(arq)
    if (!c || c.m !== st.mtimeMs) {
      // Peça pela metade (outro capítulo escrevendo) não carrega: fica sem rótulos agora e é lida de novo na próxima vez.
      const campos = await camposDaPeca(arq).catch((e) => { console.error(`Campos da peça ${p.id}: ${e.message.split('\n')[0]}`); return null })
      if (!campos) return
      const lista = Object.entries(campos)
      c = { m: st.mtimeMs, r: Object.fromEntries(lista.filter(([, v]) => v?.rotulo).map(([k, v]) => [k, v.rotulo])), midia: lista.some(([, v]) => v?.tipo === 'imagem' || v?.tipo === 'video') }
      cacheRotulos.set(arq, c)
    }
    saida[p.id] = c.r
  }))
  return saida
}

// Peça com mais de uma arte declara em peca.json ("artes") os campos de enquadramento de cada uma; o editor mostra uma aba por imagem.
const artesDaPeca = async (id, pasta, peca) => {
  const { artes } = await lerJson(join(dirPecas(id, pasta), peca, 'peca.json'), {})
  return Array.isArray(artes) ? artes : []
}
async function artesDasPecas(id, pasta, pecas) {
  const saida = {}
  for (const p of pecas) { const a = await artesDaPeca(id, pasta, p.id); if (a.length) saida[p.id] = a }
  return saida
}

// Dicas que a própria peça traz em peca.json ("ajuda": { campo: texto }); peca.json não entra no hash do render.
async function ajudasProprias(id, pasta, pecas) {
  const saida = {}
  for (const p of pecas) { const a = (await lerJson(join(dirPecas(id, pasta), p.id, 'peca.json'), {})).ajuda; if (a && typeof a === 'object') saida[p.id] = a }
  return saida
}

// Peças que têm campo de imagem ou vídeo; as outras (ficha de arquivo, equação...) não mostram mídia, então "não achei no acervo" não se aplica a elas.
async function midiaDasPecas(id, pasta, pecas) {
  await rotulosDasPecas(id, pasta, pecas)
  return pecas.filter((p) => cacheRotulos.get(join(dirPecas(id, pasta), p.id, 'peca.tsx'))?.midia).map((p) => p.id)
}

// O registro que o Remotion importa é gerado a partir das pastas: o subagente só cria a pasta.
// Peça que um capítulo ainda está escrevendo (sufixo -cNN, mais nova que o começo dele) fica fora do registro: o render de outro
// capítulo roda ao mesmo tempo e não pode quebrar por um arquivo pela metade.
const emObra = new Map() // `${pasta}/${canal}/-cNN` → quando o capítulo começou
async function pecaEmObra(id, pasta, peca) {
  const desde = emObra.get(`${pasta}/${id}/${peca.slice(-4)}`)
  if (!desde) return false
  const st = await stat(join(dirPecas(id, pasta), peca, 'peca.tsx')).catch(() => null)
  return !!st && st.birthtimeMs >= desde - 1000
}
async function regenerarRegistro(id, pasta) {
  const todas = await lerPecas(id, pasta)
  const fora = await Promise.all(todas.map((p) => pecaEmObra(id, pasta, p.id)))
  const pecas = todas.filter((_, i) => !fora[i])
  const doRemotion = pecas.filter((p) => p.motor !== 'hyperframes') // HyperFrames não entra no registro: vira clipe antes do render
  const linhas = doRemotion.map((p, i) => `import * as p${i} from './${p.id}/peca'`)
  const corpo = doRemotion.map((p, i) => `  '${p.id}': { Peca: p${i}.Peca, meta: p${i}.meta },`)
  await mkdir(dirPecas(id, pasta), { recursive: true })
  await writeFile(join(dirPecas(id, pasta), 'registro.ts'), `// GERADO pelo sistema a partir das pastas em src/pecas/<id>/peca.tsx. Não editar à mão.\n${linhas.join('\n')}\nexport const registro: Record<string, { Peca: any; meta: any }> = {\n${corpo.join('\n')}\n}\n`)
  return pecas
}

// Marca como candidata, deste vídeo, toda peça nova que o subagente criou (ainda sem estado).
async function carimbarNovas(id, video, pasta) {
  for (const p of await lerPecas(id, pasta)) {
    const arquivo = join(dirPecas(id, pasta), p.id, 'peca.json')
    const meta = await lerJson(arquivo, {})
    if (!meta.estado) await gravarJson(arquivo, { ...meta, id: p.id, estado: 'candidata', origem: { video, em: new Date().toISOString() }, usos: [] })
  }
}

// Quando o vídeo é publicado, as peças candidatas que ele usou entram na biblioteca; as que ele não usou mais são descartadas.
export async function promoverPecasDoVideo(id, video, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const usadas = new Set()
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!e.isDirectory() || !e.name.startsWith('cap-')) continue
    const linha = await lerJson(join(dir, e.name, 'linha.json'), null)
    for (const c of linha?.cenas ?? []) usadas.add(c.peca)
  }
  // Peça deste vídeo que outro vídeo em produção já usa não pode ser descartada.
  const deOutros = new Set()
  const videos = join(pasta, id, 'dados', 'videos')
  for (const v of await readdir(videos, { withFileTypes: true }).catch(() => [])) {
    if (!v.isDirectory() || v.name === video || v.name.startsWith('.')) continue
    for (const e of await readdir(dirDe(id, v.name, pasta), { withFileTypes: true }).catch(() => [])) {
      if (e.isDirectory() && e.name.startsWith('cap-')) for (const c of (await lerJson(join(dirDe(id, v.name, pasta), e.name, 'linha.json'), null))?.cenas ?? []) deOutros.add(c.peca)
    }
  }
  const promovidas = []
  for (const p of await lerPecas(id, pasta)) {
    const arquivo = join(dirPecas(id, pasta), p.id, 'peca.json')
    if (p.estado === 'candidata' && p.origem?.video === video) {
      if (usadas.has(p.id) && !p.exclusiva) { // peça exclusiva de uma cena (pedido especial) nunca entra na biblioteca
        await gravarJson(arquivo, { ...(await lerJson(arquivo, {})), estado: 'disponivel', usos: [{ video, em: new Date().toISOString() }] })
        promovidas.push(p.id)
      } else if (!deOutros.has(p.id)) await rm(join(dirPecas(id, pasta), p.id), { recursive: true, force: true })
    } else if (p.estado === 'disponivel' && usadas.has(p.id) && !p.usos.some((u) => u.video === video)) {
      await gravarJson(arquivo, { ...(await lerJson(arquivo, {})), usos: [...p.usos, { video, em: new Date().toISOString() }] })
    }
  }
  await regenerarRegistro(id, pasta)
  return promovidas
}

// Cada montagem que o Diretor entrega fica guardada como veio, em entregas/cap-NN.json. Quando ele remonta o capítulo, a entrega anterior
// recebe como o Felipe a tinha deixado. É a base do aprendizado: sem ela não há com o que comparar a versão aprovada.
export async function registrarEntrega(dir, n, entregue, deixada = null) {
  const arq = join(dir, 'entregas', `cap-${nome2(n)}.json`)
  await mkdir(join(dir, 'entregas'), { recursive: true })
  const lista = await lerJson(arq, [])
  if (lista.length && deixada) lista.at(-1).deixada = deixada
  lista.push({ em: new Date().toISOString(), entregue })
  await gravarJson(arq, lista)
}

async function historico(id, pasta) {
  return lerJson(join(pasta, id, 'biblioteca', 'historico.json'), [])
}
async function registrarHistorico(id, video, sequencia, pasta) {
  const arquivo = join(pasta, id, 'biblioteca', 'historico.json')
  await mkdir(join(pasta, id, 'biblioteca'), { recursive: true })
  const lista = (await historico(id, pasta)).filter((h) => h.video !== video)
  lista.push({ video, em: new Date().toISOString(), sequencia })
  await gravarJson(arquivo, lista.slice(-12))
}

// ---------------------------------------------------------------- material do vídeo (public/)
// Regravar um arquivo igual muda a data dele e obriga o motor a refazer o pacote inteiro.
async function gravarSeMudou(destino, dados) {
  const atual = await readFile(destino).catch(() => null)
  if (!atual?.equals(dados)) await writeFile(destino, dados)
}
const copiarSeMudou = async (origem, destino) => gravarSeMudou(destino, await readFile(origem))

// Copia (ou reduz) uma mídia do acervo para public/ do vídeo, uma vez só. Devolve o caminho dentro de public/.
async function trazerMidia(pub, item, tipo, origem) {
  const destino = tipo === 'video' ? `vid/${item}.mp4` : `img/${item}.jpg`
  if (existsSync(join(pub, destino))) return destino
  if (tipo === 'video') await copyFile(origem, join(pub, destino))
  else await sharp(origem, { failOn: 'none' }).rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toFile(join(pub, destino))
  return destino
}

async function prepararMaterial(id, video, pasta, dir, direcao, config) {
  const pub = join(dir, 'public')
  for (const sub of ['img', 'vid', 'fonts', 'esfera']) await mkdir(join(pub, sub), { recursive: true })
  const fonte = [config.fonte, 'C:/Windows/Fonts/comicbd.ttf', 'C:/Windows/Fonts/arialbd.ttf'].find((f) => f && existsSync(f))
  if (!fonte) throw new Error('Não achei o arquivo da fonte do canal ([video] fonte no canal.toml).')
  await copiarSeMudou(fonte, join(pub, 'fonts', 'fonte.ttf'))
  const ids = [...new Set(direcao.capitulos.flatMap((c) => c.takes.map((t) => t.item)).filter(Boolean))]
  const itens = new Map((await itensDoAcervo(id, ids, pasta)).map((i) => [i.id, i]))
  const midias = {}
  for (const item of ids) {
    const meta = itens.get(item)
    const origem = (await caminhoDoItem(id, item, 'arquivo', pasta))?.caminho
    if (!meta || !origem || !existsSync(origem)) continue
    const base = { descricao: meta.descricao ?? '', etiquetas: meta.etiquetas ?? [], largura: meta.largura, altura: meta.altura }
    const tipo = meta.tipo === 'video' ? 'video' : 'imagem'
    midias[item] = { arquivo: await trazerMidia(pub, item, tipo, origem), tipo, ...(tipo === 'video' && { duracao: meta.duracao }), ...base }
  }
  // Esfera de cada capítulo: o mesmo círculo da capa, com o anel, para o vídeo usar como marca do capítulo.
  const esferas = {}
  for (const c of direcao.capitulos) {
    const png = await esferaDoCapitulo(id, video, c.titulo, 512, pasta).catch(() => null)
    if (png) {
      await gravarSeMudou(join(pub, 'esfera', `cap-${nome2(c.n)}.png`), png)
      esferas[c.n] = `esfera/cap-${nome2(c.n)}.png`
    }
  }
  // Câmera da capa: a capa em alta resolução e, por capítulo, de onde a câmera parte e onde fecha.
  const cameras = {}
  const cam = await cameraDaCapa(id, video, pasta).catch(() => null)
  if (cam) {
    await mkdir(join(pub, 'capa'), { recursive: true })
    await copiarSeMudou(cam.arquivo, join(pub, 'capa', 'capa.png'))
    let anterior = null
    for (const c of direcao.capitulos) {
      const it = cam.itens.find((i) => i.tem && semAcento(i.nome) === semAcento(nomeDoCapitulo(c.titulo, cam.nomes)))
      if (!it) continue
      // A câmera cobre o trecho de abertura (nome + epíteto) e some em fusão até o começo do trecho seguinte.
      const abertura = c.takes[0]?.situacao === 'capa' ? c.takes[0] : null
      const ate = abertura ? (c.takes[1]?.inicio ?? abertura.fim + 0.3) : 0
      // A câmera chega cedo e fica parada no capítulo apresentado até o fim do epíteto; só então some.
      const movimento = Math.min(8, Math.max(anterior ? 1.0 : 1.2, ate - 0.35, abertura?.fim ?? 0))
      const chega = Math.round(Math.min(1, movimento * 0.55) * 100) / 100
      // A chave da montagem segue a conta antiga: mexer no tempo da câmera é só render, nunca Claude.
      const duracaoBase = Math.round((Math.min(8, Math.max(anterior ? 1.0 : 1.2, ate - 0.35)) + 0.35) * 100) / 100
      cameras[c.n] = { imagem: 'capa/capa.png', fundo: cam.fundo, zoom: cam.zoom, para: { x: it.x, y: it.y }, de: anterior ? { x: anterior.x, y: anterior.y, zoom: cam.zoom } : null, duracao: Math.round((movimento + 0.35) * 100) / 100, chega, duracaoBase }
      anterior = it
    }
  }
  return { midias, esferas, cameras, versaoCapa: cam?.versao ?? 0, nomesDaCapa: cam?.nomes ?? [] }
}

// Trocas de imagem/vídeo feitas pelo Felipe depois do Diretor: trocar o arquivo nas cenas é mecânico, não precisa do Claude.
// meta.itens guarda qual item cada trecho tinha quando o Diretor montou. A troca vale SÓ para o trecho mexido: a mesma imagem
// usada em outros trechos (ou em outra cena) continua como estava.
const usosDe = (valor, caminho, lista = []) => {
  for (const k of Object.keys(valor ?? {})) {
    if (valor[k] === caminho) lista.push([valor, k])
    else if (valor[k] && typeof valor[k] === 'object') usosDe(valor[k], caminho, lista)
  }
  return lista
}
// Onde, nas cenas, está a imagem que ESTE trecho mostrava. Cada uso tem um dono entre os trechos que tinham aquela imagem e passam
// pela cena: com vários usos na mesma cena (ex.: duas fotos) vale a ordem; com um só, o trecho que mais ocupa a cena.
function usosDoTrecho(cenas, takes, itens, trecho, caminho) {
  const sobra = (x, t) => Math.min(x.fim, t.fim) - Math.max(x.inicio, t.inicio)
  const saida = []
  for (const x of cenas) {
    const usos = usosDe(x.props, caminho)
    if (!usos.length) continue
    const donos = takes.filter((t) => (itens[t.id] ?? null) === itens[trecho.id] && sobra(x, t) > 0.3).sort((a, b) => a.inicio - b.inicio)
    if (!donos.some((t) => t.id === trecho.id)) continue
    const maior = donos.reduce((a, b) => (sobra(x, b) > sobra(x, a) ? b : a))
    usos.forEach((uso, k) => {
      const dono = usos.length > 1 && donos.length > 1 ? donos[Math.min(k, donos.length - 1)] : maior
      if (dono.id === trecho.id) saida.push(uso)
    })
  }
  return saida
}
const estadoDoTrecho = (t) => ({ item: t.item ?? null, manual: !!t.manual, situacao: t.situacao, nota: t.nota ?? 0, motivo: t.motivo ?? '' })
// Fala com vídeo pode ter o MOMENTO escolhido (segundo em que começa): muda sem mudar de arquivo.
const momentoMudou = (t, meta) => t.videoInicio != null && t.videoInicio !== meta.inicios?.[t.id]
const inicioDe = (cena, inicio, midia) => Math.max(0, Math.min(inicio, (midia.duracao ?? Infinity) - (cena.fim - cena.inicio)))

export async function aplicarTrocas(c, dirCap, midias) {
  const meta = await lerJson(join(dirCap, 'meta.json'), null)
  const linha = await lerJson(join(dirCap, 'linha.json'), null)
  if (!meta || !linha) return { trocadas: 0, precisaDoClaude: 0 }
  const agora = Object.fromEntries(c.takes.filter((t) => t.situacao !== 'capa').map((t) => [t.id, t.item ?? null]))
  if (!meta.itens) { await gravarJson(join(dirCap, 'meta.json'), { ...meta, itens: agora }); return { trocadas: 0, precisaDoClaude: 0 } }
  const trocas = [] // [objeto, campo, novo caminho]: aplicadas só no fim, para uma troca não encadear na outra
  let precisaDoClaude = 0
  let convertidas = 0
  let ignoradas = 0
  let simplificadas = 0
  const novos = { ...meta.itens }
  for (const [tid, atual] of Object.entries(agora)) {
    const antes = meta.itens[tid] ?? null
    if (antes === atual) continue
    const trecho = c.takes.find((x) => x.id === tid)
    if (antes && atual && midias[atual]) {
      const velho = [`img/${antes}.jpg`, `vid/${antes}.mp4`].find((p) => JSON.stringify(linha).includes(JSON.stringify(p).slice(1, -1)))
      const usos = velho && trecho && velho.split('/')[0] === midias[atual].arquivo.split('/')[0] ? usosDoTrecho(linha.cenas, c.takes, meta.itens, trecho, velho) : []
      if (usos.length) { trocas.push(...usos.map(([o, k]) => [o, k, midias[atual].arquivo])); novos[tid] = atual; continue }
    }
    // Troca de tipo (sem imagem ↔ imagem/vídeo, imagem ↔ vídeo): as cenas que começam dentro do trecho viram peças base do sistema.
    const dentro = (x) => trecho && x.inicio >= trecho.inicio - 0.3 && x.inicio < trecho.fim - 0.05
    const velhos = antes ? [`img/${antes}.jpg`, `vid/${antes}.mp4`] : []
    const usaVelho = (x) => Object.values(x.props).some((v) => velhos.includes(v))
    let alvo = linha.cenas.map((x, i) => [x, i]).filter(([x]) => dentro(x) && (antes ? usaVelho(x) : x.peca === 'sem-imagem'))
    // Sem cena óbvia (o Diretor usou um layout sem a mídia): vale a cena que mais cobre o trecho. Trocar um asset nunca depende do Claude.
    if (!alvo.length && trecho) {
      const sobra = ([x]) => Math.min(x.fim, trecho.fim) - Math.max(x.inicio, trecho.inicio)
      const melhor = linha.cenas.map((x, i) => [x, i]).sort((a, b) => sobra(b) - sobra(a))[0]
      // Cena com imagens próprias (layout do Claude que não usa a escolha da direção) não vira imagem simples por causa da troca: fica como está.
      const propria = melhor && !['imagem', 'video', 'sem-imagem'].includes(melhor[0].peca) && Object.values(melhor[0].props).some((v) => typeof v === 'string' && MIDIA.test(v))
      if (propria) { novos[tid] = atual; ignoradas++; continue }
      if (melhor && sobra(melhor) > 0) alvo = [melhor]
    }
    if (alvo.length && (atual ? midias[atual] : true)) {
      simplificadas += alvo.filter(([x]) => !['imagem', 'video', 'sem-imagem'].includes(x.peca)).length
      for (const [x, i] of alvo) linha.cenas[i] = atual ? cenaBase(x, midias[atual].tipo === 'video' ? 'video' : 'imagem', midias[atual].arquivo, '', { ...midias[atual], inicio: trecho.videoInicio }) : cenaBase(x, 'sem-imagem', '', trecho.personagem ?? '')
      convertidas += alvo.length
      novos[tid] = atual
      continue
    }
    precisaDoClaude++
  }
  for (const [o, k, novo] of trocas) o[k] = novo
  const inicios = { ...(meta.inicios ?? {}) }
  let momentos = 0
  for (const t of c.takes) {
    const midia = t.item ? midias[t.item] : null
    if (!midia || novos[t.id] !== t.item || !momentoMudou(t, meta)) continue
    for (const [o, k] of usosDoTrecho(linha.cenas, c.takes, novos, t, midia.arquivo)) {
      const cena = linha.cenas.find((x) => x.props === o)
      if (cena && (k === 'video' || k === 'midia')) { o.videoInicio = inicioDe(cena, t.videoInicio, midia); momentos++ }
    }
    inicios[t.id] = t.videoInicio
  }
  if (!trocas.length && !convertidas && !ignoradas && JSON.stringify(inicios) === JSON.stringify(meta.inicios ?? {})) return { trocadas: 0, precisaDoClaude }
  await gravarJson(join(dirCap, 'linha.json'), linha)
  const estado = { ...(meta.estado ?? {}) }
  for (const [tid, it] of Object.entries(novos)) if (it !== (meta.itens[tid] ?? null)) { const tk = c.takes.find((x) => x.id === tid); if (tk) estado[tid] = estadoDoTrecho(tk) }
  await gravarJson(join(dirCap, 'meta.json'), { ...meta, itens: novos, estado, inicios })
  return { trocadas: trocas.length + convertidas + momentos, precisaDoClaude, simplificadas }
}

// ---------------------------------------------------------------- identidade e capítulos
const arrumarIdentidade = (bruta, config) => ({
  nome: String(bruta.nome ?? 'Identidade do vídeo').slice(0, 80),
  paleta: Object.fromEntries(Object.entries(bruta.paleta ?? {}).filter(([, v]) => typeof v === 'string').slice(0, 12)),
  fonte: { arquivo: 'fonts/fonte.ttf', familia: config.familia ?? 'Comic Sans MS' }, // fixa: a fonte padrão do canal
  movimento: String(bruta.movimento ?? '').slice(0, 400),
  ritmo: String(bruta.ritmo ?? '').slice(0, 400),
  notas: String(bruta.notas ?? '').slice(0, 800),
  tecnicas: Array.isArray(bruta.tecnicas) ? bruta.tecnicas.map(String).slice(0, 20) : [],
})

function resumoDaBiblioteca(pecas, video) {
  const visiveis = pecas.filter((p) => p.estado === 'disponivel' || p.origem?.video === video)
  return visiveis.length
    ? visiveis.map((p) => `- ${p.id} (${p.motor}, ${p.estado}${p.usos.length ? `, usada em ${p.usos.length} vídeo(s)` : ''}): ${p.nome}. ${p.descricao}`).join('\n')
    : '(a biblioteca do canal ainda não tem peças além das do sistema)'
}

async function resumoDoHistorico(id, pasta) {
  const h = (await historico(id, pasta)).slice(-5)
  return h.length ? h.map((x) => `- ${x.video}: ${x.sequencia.join(' → ')}`).join('\n') : '(nenhum vídeo anterior: este é o primeiro)'
}

async function fazerIdentidade({ id, video, pasta, canal, direcao, pecas, contexto, aoEsperar }) {
  const resumo = direcao.capitulos.map((c) => `- ${c.titulo}: ${c.takes.map((t) => t.intencao).join(' / ').slice(0, 500)}`).join('\n')
  const prompt = `Você é o Diretor de edição de um vídeo do canal "${canal.nome}" (assunto: ${canal.roteiro?.assunto ?? 'não informado'}). Com o manual e as regras do canal que estão no seu contexto, defina a IDENTIDADE VISUAL deste vídeo: o jeito dele, que faz o vídeo parecer um só do começo ao fim.

O repertório do canal está inteiro no seu contexto. Ele é repertório: escolha a direção (não copie) e crie a sua identidade, com personalidade própria.

Peças que a biblioteca já tem:
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie em relação a elas):
${await resumoDoHistorico(id, pasta)}

O que este vídeo mostra, por capítulo:
${resumo}

Restrições fixas: a fonte é a padrão do canal (Comic Sans Bold, já embutida), 1920x1080 a 60 fps.
Responda SOMENTE com JSON válido:
{"nome":"nome curto da identidade","paleta":{"fundo":"#hex","texto":"#hex","destaque":"#hex","apoio":"#hex"},"movimento":"como as coisas se mexem (velocidade, curvas, tipos de entrada e saída)","ritmo":"cadência dos cortes e quando acelerar ou segurar","tecnicas":["técnicas da folha que vai priorizar, em suas palavras"],"notas":"o que o diferencia e o que evitar"}`
  const bruto = await pedirAoDiretor(prompt, { tarefa: 'identidade', minutos: 12, contexto, aoEsperar })
  const ini = bruto.indexOf('{')
  const fim = bruto.lastIndexOf('}')
  if (ini < 0) throw new Error('O Diretor não devolveu a identidade.')
  return arrumarIdentidade(JSON.parse(bruto.slice(ini, fim + 1)), canal.video ?? {})
}

function promptDoCapitulo({ id, video, canal, esfera, camera, capitulo, posicao, total, notas, trechos, identidade, pecas, historicoTexto, dirRel, erro }) {
  return `Você é um subagente do Diretor de edição de um vídeo do canal "${canal.nome}". Sua tarefa: montar o capítulo "${capitulo.titulo}" (${capitulo.duracao.toFixed(2)} s). O manual no seu contexto diz o formato da linha do tempo, como criar peças e as regras.

As regras do canal, também no contexto, são OBRIGATÓRIAS e valem mais que a folha de estilo e que a identidade: cumpra todas.
${esfera ? `Esfera deste capítulo (PNG com fundo vazado, círculo com o anel do canal): ${esfera} (em public/; use com staticFile). Se as regras do canal pedem a esfera, é essa.` : 'Este capítulo não tem esfera (sem arte na capa): não invente uma.'}

Identidade deste vídeo (siga; é o que dá unidade ao vídeo):
${JSON.stringify(identidade, null, 2)}

Peças disponíveis (leia o código das que quiser reaproveitar, em canais/${id}/src/pecas/<id>/peca.tsx; "imagem", "video" e "sem-imagem" são do sistema (video: props { video: "vid/<id>.mp4", videoInicio, zoomDe, zoomAte, focoX, focoY })):
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie ordem e ritmo em relação a elas):
${historicoTexto}

Referências de estilo: o repertório inteiro está no contexto. Use a intenção das técnicas e varie; de vez em quando invente uma peça sua.

Direção aprovada deste capítulo (o que aparece em cada trecho; os tempos são em segundos desde o começo do capítulo; "midia.arquivo" é o caminho dentro de public/ do vídeo):
${JSON.stringify(trechos, null, 1)}

Posição: capítulo ${posicao + 1} de ${total}. ${camera ? `Este capítulo abre com a câmera da capa (feita pelo sistema, por cima do seu trabalho): nos primeiros ${camera.duracao.toFixed(1)} s a capa inteira aparece com zoom no ícone deste capítulo e, nos últimos 0,35 s, some em fusão revelando a página. O trecho "capa" (o nome e o epíteto) é só dela: não ponha cena nele. Não ponha nada importante nesse intervalo e não crie campo "entrada" (ignorado): a primeira cena deve estar boa quando a câmera sair, em ${(camera.duracao - 0.35).toFixed(2)} s.` : posicao > 0 ? 'Ele pode ter uma entrada de capítulo (campo opcional "entrada" no linha.json, veja o manual): o capítulo anterior sai enquanto este entra, durante o começo dele.' : 'É o primeiro: não tem entrada de capítulo.'}
${notas ? `\nPedidos do Felipe para este vídeo (valem mais que a identidade e que a folha de estilo, e se aplicam ao que cada um disser respeito):\n${notas}\n` : ''}
Tempo das trocas: qualquer troca de imagem, de layout ou de efeito num trecho novo começa no instante em que a primeira palavra desse trecho é dita (o campo "inicio" do trecho), nunca no meio da frase anterior nem depois do começo da nova. Se quiser sobreposição suave, a cena nova começa no "inicio" do trecho e a anterior termina um pouco depois.

Entregue gravando o arquivo ${dirRel}/linha.json (formato do manual). Peças novas vão em canais/${id}/src/pecas/<id-novo>/ (peca.tsx e peca.json); outro capítulo pode estar sendo montado ao mesmo tempo, então o id de toda peça nova termina com -c${nome2(posicao)} (ex.: dossie-pagina-c${nome2(posicao)}) para não colidir, e não mexa em peças de outros capítulos.${erro ? `\n\nATENÇÃO: a versão que está gravada em ${dirRel}/linha.json deu este erro. Leia-a e corrija só o que causou o erro (linha do tempo e/ou peças), sem refazer o resto; se o arquivo não existir, monte-o:\n${erro}` : ''}
Ao terminar, responda só "pronto".`
}

// Texto do capítulo mudou pouco: o Diretor mexe só nas cenas da parte alterada.
function promptDoAjuste({ id, capitulo, antes, depois, afetadas, trechos, pecas, video, posicao, dirRel, erro }) {
  return `Você é subagente do Diretor de edição. O capítulo "${capitulo.titulo}" (${capitulo.duracao.toFixed(2)} s) já está montado em ${dirRel}/linha.json e o roteiro dele teve uma alteração pequena. Os tempos de todas as cenas JÁ foram recalculados para a voz nova.

Parte alterada, antes: "${antes}"
Parte alterada, agora: "${depois}"

Cenas que tocam a parte alterada: ${afetadas.join(', ')}. Leia o linha.json e mexa SOMENTE nelas (e, se o texto pedir uma cena a mais ou a menos, nas coladas a elas). Se o que elas mostram continua servindo à frase nova, não mude nada. As demais cenas ficam exatamente como estão.
Peça nova ou alterada: o id termina com -c${nome2(posicao)}. Não altere peça usada por outra cena fora da lista.
Peças disponíveis (canais/${id}/src/pecas/<id>/peca.tsx):
${resumoDaBiblioteca(pecas, video)}

Direção dos trechos (tempos já com a voz nova):
${JSON.stringify(trechos)}${erro ? `\n\nATENÇÃO: a versão gravada deu este erro; corrija só a causa:\n${erro}` : ''}
Ao terminar, responda só "pronto".`
}

// Trecho do texto que mudou, com um pouco de vizinhança, para o prompt do ajuste.
function parteAlterada(velhas, novas) {
  let a = 0
  while (a < velhas.length && a < novas.length && velhas[a] === novas[a]) a++
  let z = 0
  while (z < velhas.length - a && z < novas.length - a && velhas[velhas.length - 1 - z] === novas[novas.length - 1 - z]) z++
  const corte = (l) => l.slice(Math.max(0, a - 12), l.length - Math.max(0, z - 12)).join(' ')
  return { antes: corte(velhas), depois: corte(novas) }
}

// Confere o que o subagente entregou: JSON, peças existentes, mídia existente e tempos coerentes.
function validarLinha(linha, { capitulo, pecasIds, pub, inicios = [] }) {
  const erros = []
  if (!linha || !Array.isArray(linha.cenas) || !linha.cenas.length) return ['A linha do tempo não tem cenas (ou o arquivo linha.json não foi gravado).']
  for (const c of linha.cenas) {
    if (!c.id || typeof c.peca !== 'string') erros.push(`Cena sem id ou peça: ${JSON.stringify(c).slice(0, 80)}`)
    else if (!pecasIds.has(c.peca)) erros.push(`A cena ${c.id} usa a peça "${c.peca}", que não existe.`)
    if (!(c.fim > c.inicio) || c.inicio < 0) erros.push(`A cena ${c.id} tem tempos inválidos.`)
    const midias = Object.values(c.props ?? {}).filter((v) => typeof v === 'string' && /^(img|vid)\//.test(v))
    for (const v of midias) {
      if (!existsSync(join(pub, v))) erros.push(`A cena ${c.id} usa "${v}", que não existe em public/.`)
    }
    // Troca de imagem num trecho novo começa junto com a primeira palavra da frase (início de um trecho da direção).
    if (midias.length && c.inicio > 0.3 && inicios.length && !inicios.some((t) => Math.abs(t - c.inicio) <= 0.25)) {
      const perto = inicios.reduce((m, t) => (Math.abs(t - c.inicio) < Math.abs(m - c.inicio) ? t : m), inicios[0])
      erros.push(`A cena ${c.id} (com imagem) começa em ${c.inicio.toFixed(2)} s, que não é começo de frase. A troca deve começar quando a primeira palavra do trecho novo é dita (${perto.toFixed(2)} s é o começo mais próximo; começos: ${inicios.map((t) => t.toFixed(2)).join(', ')}).`)
    }
  }
  const ultimo = Math.max(...linha.cenas.map((c) => c.fim))
  if (Math.abs(ultimo - capitulo.duracao) > 0.75) erros.push(`As cenas terminam em ${ultimo.toFixed(2)} s, mas o capítulo tem ${capitulo.duracao.toFixed(2)} s.`)
  if (Math.min(...linha.cenas.map((c) => c.inicio)) > 0.3) erros.push('Nenhuma cena começa em 0: o começo do capítulo ficaria vazio.')
  return erros
}

// Último quadro de um bloco renderizado (PNG): o capítulo seguinte o usa para a transição de entrada.
function ultimoQuadro(video, png) {
  return new Promise((ok, falha) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-y', '-sseof', '-0.2', '-i', video, '-update', '1', '-frames:v', '1', png], { windowsHide: true })
    let erro = ''
    p.stderr.on('data', (d) => (erro += d))
    p.on('close', (cod) => (cod === 0 && existsSync(png) ? ok() : falha(new Error(erro.trim().split('\n').pop() || 'o ffmpeg não tirou o último quadro'))))
    p.on('error', falha)
  })
}

// "Erro de compilação:" sozinho não diz nada: o motivo vem nas linhas seguintes.
const resumoDoErro = (erro) => erro.split('\n').slice(0, 3).join(' ').slice(0, 400)

// Compila o projeto Remotion do canal: pega erro de sintaxe e de import antes do render.
async function compilar(id, pasta) {
  try {
    await esbuild.build({ absWorkingDir: join(pasta, id), entryPoints: ['src/index.ts'], outdir: 'nao-grava', write: false, bundle: true, jsx: 'automatic', logLevel: 'silent', loader: { '.ttf': 'file', '.png': 'file', '.jpg': 'file', '.svg': 'file' } })
    return null
  } catch (e) {
    return (e.errors ?? []).slice(0, 5).map((x) => `${x.location?.file ?? ''}:${x.location?.line ?? ''} ${x.text}`).join('\n') || e.message
  }
}

// Cenas de peça HyperFrames viram clipes em public/hf/ (guardados pelo que entra neles) e passam ao Remotion como vídeo comum.
async function clipesHyperframes(id, pasta, pub, cenas, identidade, fps, avisar) {
  const prontas = new Map()
  for (const c of cenas) {
    const peca = join(dirPecas(id, pasta), c.peca)
    if (!existsSync(join(peca, 'composicao.html'))) continue
    const quadros = Math.max(1, Math.round(c.fim * fps) - Math.round(c.inicio * fps))
    const video = `hf/${sha(`${await readFile(join(peca, 'composicao.html'), 'utf8')}|${JSON.stringify(c.props ?? {})}|${quadros}|${identidade.fonte.arquivo}`)}.mp4`
    if (!existsSync(join(pub, video))) {
      avisar(c.peca)
      const { renderCena } = await import(pathToFileURL(join(RAIZ, 'motores', 'hyperframes', 'render.mjs')).href)
      await renderCena({ peca, campos: c.props ?? {}, quadros, publico: pub, fonte: identidade.fonte.arquivo, saida: join(pub, video) })
    }
    prontas.set(c.id, { ...c, peca: 'video', props: { video, zoomDe: 1, zoomAte: 1 } })
  }
  return prontas
}

// Render por trecho: o capítulo é cortado nos limites das cenas e cada pedaço é um bloco com hash próprio. Mexer numa cena refaz só o pedaço dela
// (e o das vizinhas coladas); a emenda dos pedaços não recodifica. Pedaços muito curtos se juntam ao seguinte.
const MIN_PEDACO = 3 // segundos
const MARGEM_PEDACO = 0 // só cena que realmente aparece no pedaço conta para o hash dele
export function pedacosDoCapitulo(linha, quadros, fps) {
  const q = (s) => Math.min(quadros, Math.max(0, Math.round(s * fps)))
  const cortes = [...new Set([0, quadros, ...linha.cenas.flatMap((c) => [q(c.inicio), q(c.fim)])])].sort((a, b) => a - b)
  const pedacos = []
  let de = 0
  for (const corte of cortes.slice(1)) {
    if (corte - de >= MIN_PEDACO * fps || corte === quadros) { pedacos.push({ de, ate: corte - 1 }); de = corte }
  }
  if (pedacos.length > 1 && pedacos.at(-1).ate - pedacos.at(-1).de + 1 < MIN_PEDACO * fps) { const u = pedacos.pop(); pedacos.at(-1).ate = u.ate }
  return pedacos
}
export const cenasDoPedaco = (linha, p, fps) => linha.cenas.filter((c) => c.fim > p.de / fps - MARGEM_PEDACO && c.inicio < (p.ate + 1) / fps + MARGEM_PEDACO)

// Tudo que desenha uma cena entra no hash: a peça, o que ela importa por caminho relativo (peças comuns, enquadramento) e a base que monta o
// capítulo. Mexer num desses arquivos refaz só os blocos que o usam.
const TIPOS_TS = join(RAIZ, 'motores', 'remotion', 'base', 'tipos.ts') // só tipos: não desenha nada
export async function codigoQueDesenha(arquivo, vistos = new Map()) {
  if (vistos.has(arquivo) || arquivo === TIPOS_TS) return vistos
  const texto = await readFile(arquivo, 'utf8').catch(() => null)
  if (texto === null) return vistos
  vistos.set(arquivo, texto)
  for (const m of texto.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const base = join(dirname(arquivo), m[1])
    const achado = [base, `${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')].find((a) => /\.\w+$/.test(a) && existsSync(a))
    if (achado) await codigoQueDesenha(achado, vistos)
  }
  return vistos
}
const hashDasPecas = async (id, pasta, linha, comCamera = false) => {
  const base = (n) => join(RAIZ, 'motores', 'remotion', 'base', n)
  const vistos = new Map([[base('Capitulo.tsx'), await readFile(base('Capitulo.tsx'), 'utf8').catch(() => '')]]) // sem seguir os imports dela: são todas as peças
  if (comCamera) await codigoQueDesenha(base('CameraCapa.tsx'), vistos)
  for (const peca of new Set(linha.cenas.map((c) => c.peca))) {
    const doCanal = join(dirPecas(id, pasta), peca, 'peca.tsx')
    const hf = join(dirPecas(id, pasta), peca, 'composicao.html')
    if (existsSync(hf)) { vistos.set(hf, await readFile(hf, 'utf8')); continue }
    await codigoQueDesenha(existsSync(doCanal) ? doCanal : base({ imagem: 'Imagem.tsx', video: 'VideoSimples.tsx' }[peca] ?? 'SemImagem.tsx'), vistos)
  }
  const soma = createHash('sha1')
  for (const arquivo of [...vistos.keys()].sort()) soma.update(relativo(arquivo)).update(vistos.get(arquivo))
  return soma.digest('hex').slice(0, 12)
}

// Capítulos com mudança ainda sem render: edição de cena à mão (editados.json) e imagem trocada na Direção (item diferente do que o Diretor montou).
async function editadosDe(id, video, pasta, dir) {
  const lista = new Set()
  for (const n of await lerJson(join(dir, 'editados.json'), [])) {
    // Se o capítulo voltou a ser igual ao que está no vídeo (desfeito à mão, por exemplo), a marca some sozinha.
    const foto = await readFile(join(dir, 'renderizado', `cap-${nome2(n)}.json`), 'utf8').catch(() => null)
    const atual = await readFile(join(dir, `cap-${nome2(n)}`, 'linha.json'), 'utf8').catch(() => null)
    const semA = (s) => { const o = JSON.parse(s); delete o.ancoras; return JSON.stringify(o) }
    if (!(foto && atual && semA(foto) === semA(atual))) lista.add(n)
  }
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  for (const c of direcao?.capitulos ?? []) {
    const meta = await lerJson(join(dir, `cap-${nome2(c.n)}`, 'meta.json'), null)
    if (!meta?.itens) continue
    if (c.takes.some((t) => t.situacao !== 'capa' && ((t.item ?? null) !== (meta.itens[t.id] ?? null) || momentoMudou(t, meta)))) lista.add(c.n)
  }
  return [...lista].sort((a, b) => a - b)
}

// Lista do que mudou desde o último render: o diário das edições à mão + as imagens trocadas na Direção. `claude` diz se o render dessa mudança precisa do Diretor
// (mesma regra do aplicarTrocas: trocar arquivo ou o tipo de uma cena simples é mecânico; o resto só o Diretor refaz).
async function alteracoesDe(id, video, pasta, dir) {
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  const titulos = new Map((direcao?.capitulos ?? []).map((c) => [c.n, String(c.titulo).split(',')[0]]))
  const saida = (await lerJson(join(dir, 'alteracoes.json'), [])).map((a) => ({ ...a, capTitulo: titulos.get(a.cap) ?? `Capítulo ${a.cap + 1}` }))
  const pend = []
  for (const c of direcao?.capitulos ?? []) {
    const dirCap = join(dir, `cap-${nome2(c.n)}`)
    const meta = await lerJson(join(dirCap, 'meta.json'), null)
    const linha = await lerJson(join(dirCap, 'linha.json'), null)
    if (!meta?.itens || !linha) continue
    for (const t of c.takes) {
      if (t.situacao === 'capa') continue
      const antes = meta.itens[t.id] ?? null
      const atual = t.item ?? null
      if (antes !== atual || (atual && momentoMudou(t, meta))) pend.push({ c, t, antes, atual, linha })
    }
  }
  // Capítulo marcado como alterado sem registro (feito antes do diário existir): aparece como uma linha só; só dá para desfazer se houver a foto do que está no vídeo.
  for (const n of await editadosDe(id, video, pasta, dir)) {
    if (saida.some((a) => a.cap === n) || pend.some((p) => p.c.n === n)) continue
    const temFoto = existsSync(join(dir, 'renderizado', `cap-${nome2(n)}.json`))
    saida.push({ id: `c:${n}`, tipo: 'capitulo', cap: n, capTitulo: titulos.get(n) ?? `Capítulo ${n + 1}`, texto: 'Capítulo alterado à mão (sem detalhes: foi feito antes do diário de alterações)', claude: false, desfazivel: temFoto, quando: null })
  }
  // Trocar imagem ou vídeo é sempre mecânico (aplicarTrocas): nunca usa o Claude.
  for (const { c, t, antes, atual } of pend) saida.push({ id: `t:${c.n}:${t.id}`, tipo: 'trecho', cap: c.n, capTitulo: c.titulo, texto: `Trecho ${mmss(t.inicio)}: ${!atual ? 'marcado sem imagem' : antes === atual ? 'momento do vídeo trocado' : antes ? 'imagem trocada' : 'imagem escolhida'}`, claude: false, quando: null })
  return saida.sort((a, b) => a.cap - b.cap)
}

// ---------------------------------------------------------------- orquestração
export async function verRascunho(id, formato, video, pasta = PASTA_CANAIS) {
  const v = await verVideo(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const estado = await lerJson(join(dir, 'estado.json'), { etapa: 'vazio' })
  const identidade = await lerJson(join(dir, 'identidade.json'), null)
  const blocos = await lerJson(join(dir, 'blocos', 'blocos.json'), {})
  const capa = await lerJson(join(dirVideo(id, video, pasta), 'capa', 'capa.json'), { itens: [] })
  const capitulos = []
  for (const e of (await readdir(dir, { withFileTypes: true }).catch(() => [])).filter((x) => x.isDirectory() && x.name.startsWith('cap-')).sort((a, b) => a.name.localeCompare(b.name))) {
    const linha = await lerJson(join(dir, e.name, 'linha.json'), null)
    const n = Number(e.name.slice(4)) - 1
    const al = await lerJson(arqAlinhamento(id, video, pasta, n), null)
    if (linha) capitulos.push({ n, palavras: (al?.palavras ?? []).map((w) => ({ p: w.p, i: w.i, f: w.f })), titulo: linha.titulo, duracao: linha.duracao, cenas: linha.cenas, entrada: linha.entrada ?? null, camera: capa.itens.some((i) => i.item && semAcento(i.nome) === semAcento(nomeDoCapitulo(linha.titulo, capa.itens.map((x) => x.nome)))), bloco: !!blocos[n] && existsSync(join(dir, 'blocos', `cap-${nome2(n)}.mp4`)) })
  }
  const gerando = rodandoAgora.has(`${id}/${video}`)
  const feito = await stat(join(dir, 'rascunho.mp4')).catch(() => null)
  const todasAsPecas = await lerPecas(id, pasta)
  const pecas = todasAsPecas.filter((p) => p.origem?.video === video)
  const rotulos = await rotulosDasPecas(id, pasta, todasAsPecas)
  return {
    etapa: gerando ? estado.etapa : estado.etapa === 'erro' ? 'erro' : feito && estado.etapa === 'pronta' ? 'pronta' : 'vazio',
    gerando, mensagem: estado.mensagem ?? '', erro: gerando ? '' : estado.erro ?? '', feitos: estado.feitos ?? 0, total: estado.total ?? 0,
    identidade, capitulos, pronta: !gerando && !!feito && estado.etapa === 'pronta', aprovada: v.atual > v.passos.findIndex((p) => p.id === 'rascunho'),
    numero: (await lerJson(join(dir, 'versao.json'), { n: feito ? 1 : 0 })).n ?? 0,
    versao: feito ? Math.round(feito.mtimeMs) : 0, segundos: Math.round(capitulos.reduce((s, c) => s + c.duracao, 0)),
    editados: await editadosDe(id, video, pasta, dir),
    alteracoes: await alteracoesDe(id, video, pasta, dir),
    pecasComMidia: await midiaDasPecas(id, pasta, todasAsPecas),
    artesDasPecas: await artesDasPecas(id, pasta, todasAsPecas),
    nomesDasPecas: Object.fromEntries(todasAsPecas.map((p) => [p.id, p.nome])),
    rotulosDosCampos: rotulos,
    ajudaDosCampos: dicasDasPecas(todasAsPecas, rotulos, await ajudasProprias(id, pasta, todasAsPecas)),
    pedidos: await pedidosDoVideo(id, video, dir),
    camposDoDiretor: (await ler(id, pasta).catch(() => ({}))).editor?.so_diretor ?? [],
    pecasNovas: pecas.map((p) => ({ id: p.id, nome: p.nome, descricao: p.descricao })),
    tamanho: { largura: 1920, altura: 1080, fps: 60 },
  }
}

// Erro de render que não é da peça: repetir resolve, corrigir código não.
export const falhaDaMaquina = (texto) => /out of memory|\bOOM\b|ENOMEM|ENOSPC|EBUSY|EPERM|ECONNRE|heap limit|Target closed|Session closed|browser (has )?(crashed|disconnected)|Failed to launch|page crashed|nvenc|No capable devices|Chrome não encontrado|passou de \d+ s/i.test(String(texto))

export async function gerarRascunho(id, formato, video, { refazer = null, tudo = false, semClaude = false } = {}, pasta = PASTA_CANAIS) {
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  if (!direcao?.capitulos?.length) throw new ErroDeCanal('A direção ainda não está pronta: o rascunho parte dela.')
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave)) return verRascunho(id, formato, video, pasta)
  // O pedido mexe na mesma linha do tempo que o render lê: ao mesmo tempo, a mudança dele ficaria fora do vídeo sem aviso.
  if (pedidosAtivos.has(chave)) throw new ErroDeCanal('Há um pedido ao Claude em andamento neste vídeo. Espere terminar para renderizar.')
  rodandoAgora.add(chave)
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  await gravarEstado(dir, { etapa: 'preparando', erro: '', mensagem: 'Preparando o material do vídeo', feitos: 0, total: direcao.capitulos.length })
  void produzir({ id, formato, video, pasta, dir, refazer, tudo, semClaude, chave })
  return verRascunho(id, formato, video, pasta)
}

async function produzir({ id, formato, video, pasta, dir, refazer, tudo, semClaude = false, chave }) {
  let marca = ''
  // Tudo que demora aparece na tela Fila: a montagem (Diretor, identidade, junção) como tarefa em paralelo; o render entra na fila única por conta própria.
  const tarefa = acompanhar({ nome: `Montagem do vídeo: ${video}`, canal: id, tipo: 'rascunho' })
  let erroFinal = ''
  const marcar = (texto) => { if (marca) limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, 'rascunho', texto) }
  const andar = async (etapa, mensagem, extra = {}) => { marcar(mensagem); tarefa.etapa(mensagem, extra.total ? Math.round(((extra.feitos ?? 0) / extra.total) * 100) : undefined); await gravarEstado(dir, { etapa, mensagem, ...extra }) }
  try {
    // Montagem anterior a este recurso: guarda as palavras dela enquanto o alinhamento ainda é o da voz em que foi feita.
    for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (!e.isDirectory() || !/^cap-\d+$/.test(e.name)) continue
      const meta = await lerJson(join(dir, e.name, 'meta.json'), null)
      const linha = await lerJson(join(dir, e.name, 'linha.json'), null)
      const al = await lerJson(arqAlinhamento(id, video, pasta, Number(e.name.slice(4)) - 1), null)
      if (!meta || meta.palavras || !linha || !al?.palavras?.length || Math.abs(al.duracao - linha.duracao) > 0.05) continue
      await ancorarArquivo(id, video, pasta, Number(e.name.slice(4)) - 1, true)
      await gravarJson(join(dir, e.name, 'meta.json'), { ...meta, palavras: al.palavras.map((w) => w.p) })
    }
    // Roteiro ou voz mudaram depois da direção: ela é refeita (só o que mudou) antes, senão o vídeo sairia com textos e tempos velhos sobre o áudio novo.
    if ((await verDirecao(id, formato, video, pasta)).desatualizada) {
      if (semClaude) throw new Error('O roteiro ou a voz mudaram depois da última montagem. Use "Montar de novo": a direção precisa do Claude.')
      await andar('preparando', 'Refazendo a direção do que mudou no roteiro ou na voz')
      await garantirDirecao(id, formato, video, pasta)
    }
    const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
    const canal = await ler(id, pasta)
    const config = canal.video ?? {}
    const fps = config.fps ?? 60
    await andar('preparando', 'Preparando o material do vídeo')
    const { midias, esferas, cameras, versaoCapa, nomesDaCapa } = await prepararMaterial(id, video, pasta, dir, direcao, config)
    await regenerarRegistro(id, pasta)
    const pub = join(dir, 'public')
    const dirRelBase = relativo(dir)
    const contexto = semClaude ? '' : await contextoDaEdicao(canal, formato, pasta)

    // 1. identidade do vídeo
    let identidade = await lerJson(join(dir, 'identidade.json'), null)
    if (!identidade && semClaude) throw new Error('Este vídeo ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.')
    if (!identidade || (tudo && !semClaude)) {
      await andar('identidade', 'O Diretor está definindo a identidade do vídeo')
      identidade = await fazerIdentidade({ id, video, pasta, canal, direcao, pecas: await lerPecas(id, pasta), contexto, aoEsperar: (volta) => andar('identidade', `Cota do Claude esgotada: retomo sozinho às ${volta}`) })
      await gravarJson(join(dir, 'identidade.json'), identidade)
    }
    const hIdentidade = sha(JSON.stringify(identidade))

    // 2. um subagente por capítulo, até 5 ao mesmo tempo. A conversa com o Claude (o que demora) roda em paralelo; carimbar peças novas,
    //    regenerar o registro, conferir e compilar são feitos um de cada vez (compartilham a biblioteca e o registro de peças).
    const capitulos = direcao.capitulos
    let feitos = 0
    let renderizados = 0
    // Montagem e render andam juntos: uma barra só, que soma os dois.
    const progresso = () => ({ feitos: feitos + renderizados, total: capitulos.length * 2 })
    const historicoTexto = await resumoDoHistorico(id, pasta)
    let notas = ''
    try { notas = (await readFile(join(dir, 'notas.txt'), 'utf8')).trim() } catch { /* sem pedidos */ }
    // Briefing de produção (destaques por trecho, estilo, evitar): vai junto dos pedidos do Felipe.
    const orientacao = orientacaoDoBriefing(await readFile(join(dirVideo(id, video, pasta), 'roteiro', 'briefing.md'), 'utf8').catch(() => ''))
    notas = [notas, orientacao].filter(Boolean).join('\n\n')
    let vez = Promise.resolve()
    const umDeCada = (tarefa) => { const r = vez.then(tarefa); vez = r.catch(() => {}); return r }
    const montarCapitulo = async (c) => {
      const dirCap = join(dir, `cap-${nome2(c.n)}`)
      const resto = `${hIdentidade}|${VERSAO_DO_DIRETOR}|${notas}|${cameras[c.n] ? cameras[c.n].duracaoBase : 0}`
      // `base` não depende de qual imagem foi escolhida nem de ter imagem: trocar asset nunca refaz o capítulo no Diretor (aplicarTrocas cuida). `hash` é a fórmula antiga, só para migrar o que já foi montado.
      const base = sha(`${JSON.stringify(c.takes.map((t) => [t.inicio, t.fim, t.situacao === 'capa' ? 'capa' : 's', t.texto]))}|${resto}`)
      const hash = sha(`${JSON.stringify(c.takes.map((t) => [t.item ? 1 : 0, t.inicio, t.fim, t.situacao === 'capa' ? 'capa' : t.situacao === 'nao_encontrado' ? 'n' : 's', t.texto]))}|${resto}`)
      const guardado = await lerJson(join(dirCap, 'meta.json'), null)
      const temLinha = existsSync(join(dirCap, 'linha.json'))
      if ((guardado?.base ? guardado.base === base : guardado?.hash === hash) && temLinha && !tudo && c.n !== refazer) {
        await ancorarArquivo(id, video, pasta, c.n, true)
        if (!guardado.base) await gravarJson(join(dirCap, 'meta.json'), { ...guardado, base })
        const r = await aplicarTrocas(c, dirCap, midias)
        if (r.trocadas) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${r.trocadas} imagem(ns)/vídeo(s) trocado(s) direto nas cenas, sem o Claude${r.simplificadas ? ` (${r.simplificadas} cena(s) com layout próprio viraram imagem/vídeo simples)` : ''}`, 'info', pasta)
        if (r.precisaDoClaude) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${r.precisaDoClaude} trecho(s) mudaram de um jeito que só o Diretor refaz (ex.: de sem imagem para com imagem); seguem como estavam`, 'aviso', pasta)
        feitos++
        return
      }
      const ident = sha(`${hIdentidade}|${VERSAO_DO_DIRETOR}|${notas}`)
      const al = await lerJson(arqAlinhamento(id, video, pasta, c.n), null)
      const palavras = al?.palavras?.map((w) => w.p) ?? []
      let ajuste = null
      if (temLinha && guardado?.palavras && palavras.length && !tudo && c.n !== refazer && (!guardado.ident || guardado.ident === ident)) {
        const a = ajustarLinha(await lerJson(join(dirCap, 'linha.json'), null), guardado.palavras, al.palavras, c.duracao)
        if (a && a.fracao <= 0.3 && !(semClaude && a.mudou)) ajuste = a
      }
      // Sem o Claude (pedido do Felipe, ou cota esgotada): o que já foi montado segue para o render como está.
      if (semClaude && temLinha && !ajuste) { await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": mudanças de estrutura ficam para quando o Diretor puder rodar; render com o que já existe`, 'aviso', pasta); feitos++; return }
      if (semClaude) throw new Error(`O capítulo "${c.titulo}" ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.`)
      const linhaAnterior = temLinha ? await readFile(join(dirCap, 'linha.json'), 'utf8') : null
      await andar('capitulos', `O Diretor está montando os capítulos (${feitos}/${capitulos.length}): ${c.titulo}`, progresso())
      await mkdir(dirCap, { recursive: true })
      const trechos = c.takes.map((t) => ({
        id: t.id, inicio: t.inicio, fim: t.fim, texto: t.texto, palavras: [t.a, t.b], personagem: t.personagem, intencao: t.intencao, situacao: t.situacao,
        midia: t.item && midias[t.item] ? { ...midias[t.item], ...(t.videoInicio != null && { inicio: t.videoInicio, momento: t.videoTrecho }) } : null,
        ...(t.item ? {} : { observacao: `Sem imagem/vídeo no acervo${t.personagem ? ` (${t.personagem})` : ''}: use a peça "sem-imagem" com o campo nome "${t.personagem ?? ''}".` }),
      }))
      // Falhou: a montagem que existia volta ao lugar. Ela só segue para o vídeo se ainda tem a duração da voz de agora.
      const voltarAoQueHavia = async (motivo) => {
        if (linhaAnterior == null) { await rm(join(dirCap, 'linha.json'), { force: true }); return false }
        await writeFile(join(dirCap, 'linha.json'), linhaAnterior)
        if (ajuste) await gravarJson(join(dirCap, 'meta.json'), guardado)
        if (Math.abs((JSON.parse(linhaAnterior).duracao ?? 0) - c.duracao) > 0.75) return false
        await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${motivo}; render com a montagem que já existia`, 'aviso', pasta)
        feitos++
        return true
      }
      const itensAgora = Object.fromEntries(c.takes.filter((t) => t.situacao !== 'capa').map((t) => [t.id, t.item ?? null]))
      const posicao = capitulos.indexOf(c)
      const titulo = nomeDoCapitulo(c.titulo, nomesDaCapa)
      const gravarMeta = async () => gravarJson(join(dirCap, 'meta.json'), { hash, base, ident, palavras, em: new Date().toISOString(), itens: itensAgora, inicios: Object.fromEntries(c.takes.filter((t) => t.videoInicio != null).map((t) => [t.id, t.videoInicio])), estado: Object.fromEntries(c.takes.filter((t) => t.situacao !== 'capa').map((t) => [t.id, estadoDoTrecho(t)])) })
      if (ajuste) {
        await gravarJson(join(dirCap, 'linha.json'), ajuste.linha)
        // Trecho novo entra como já aplicado (quem cuida dele é o Diretor); trecho mantido segue com a troca de imagem pendente, se houver.
        await gravarJson(join(dirCap, 'meta.json'), { ...guardado, itens: Object.fromEntries(Object.entries(itensAgora).map(([t, item]) => [t, guardado.itens && t in guardado.itens ? guardado.itens[t] : item])) })
        await aplicarTrocas(c, dirCap, midias)
        if (!ajuste.mudou) {
          await gravarMeta()
          await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": tempos ajustados à voz nova, montagem mantida, sem o Claude`, 'info', pasta)
          feitos++
          return
        }
        await andar('capitulos', `O Diretor está ajustando só a parte alterada: ${c.titulo}`, progresso())
      }
      const sufixo = `${pasta}/${id}/-c${nome2(posicao)}`
      const desde = Date.now()
      let erro = ''
      let linha = null
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        if (tentativa === 0 && !ajuste) await rm(join(dirCap, 'linha.json'), { force: true }) // nas seguintes, ele corrige a que gravou
        try {
          emObra.set(sufixo, desde)
          const comum = { id, video, posicao, capitulo: { titulo, duracao: c.duracao }, trechos, pecas: await lerPecas(id, pasta), dirRel: `${dirRelBase}/cap-${nome2(c.n)}`, erro }
          const prompt = ajuste
            ? promptDoAjuste({ ...comum, ...parteAlterada(guardado.palavras, palavras), afetadas: ajuste.afetadas })
            : promptDoCapitulo({ ...comum, canal, esfera: esferas[c.n] ?? null, camera: cameras[c.n] ?? null, total: capitulos.length, notas, identidade, historicoTexto })
          await pedirAoDiretor(prompt, { tarefa: ajuste ? 'ajuste-capitulo' : 'capitulo', contexto, escrever: [`canais/${id}/src/pecas`, `${dirRelBase}/cap-${nome2(c.n)}`], aoEsperar: (volta) => andar('capitulos', `Cota do Claude esgotada: retomo sozinho às ${volta}`, progresso()) })
        } catch (e) {
          if (await voltarAoQueHavia(`o Diretor não pôde rodar (${String(e.message).split('\n')[0].slice(0, 140)})`)) return
          throw e
        }
        const { problemas, compilacao } = await umDeCada(async () => {
          emObra.delete(sufixo)
          await carimbarNovas(id, video, pasta)
          const pecas = await regenerarRegistro(id, pasta)
          linha = await lerJson(join(dirCap, 'linha.json'), null)
          const problemas = validarLinha(linha, { capitulo: { duracao: c.duracao }, pecasIds: new Set(['sem-imagem', 'imagem', 'video', ...pecas.map((p) => p.id)]), pub, inicios: ajuste ? [] : trechos.map((t) => t.inicio) })
          return { problemas, compilacao: problemas.length ? null : await compilar(id, pasta) }
        })
        erro = problemas.join('\n') || (compilacao ? `Erro de compilação:\n${compilacao}` : '')
        if (!erro) break
        // Peça com erro volta a ficar fora do registro até ser corrigida: o render de outro capítulo não pode tropeçar nela.
        emObra.set(sufixo, desde)
        await umDeCada(() => regenerarRegistro(id, pasta))
        if (tentativa === 2 && (await voltarAoQueHavia(`a montagem nova não passou na conferência (${resumoDoErro(erro).slice(0, 140)})`))) return
        if (tentativa === 2) throw new Error(`O capítulo "${c.titulo}" não passou na conferência: ${resumoDoErro(erro)}`)
      }
      linha = { titulo: nomeDoCapitulo(c.titulo, nomesDaCapa), duracao: c.duracao, ...linha }
      await gravarJson(join(dirCap, 'linha.json'), linha)
      await ancorarArquivo(id, video, pasta, c.n)
      await registrarEntrega(dir, c.n, await lerJson(join(dirCap, 'linha.json'), linha), linhaAnterior && JSON.parse(linhaAnterior))
      await gravarMeta()
      feitos++
    }
    const prontos = capitulos.map(() => {
      const p = {}
      p.promessa = new Promise((ok, falha) => Object.assign(p, { ok, falha }))
      p.promessa.catch(() => {})
      return p
    })
    const filaDeCapitulos = [...capitulos]
    let falhaDoDiretor = null
    const trabalhadorDoDiretor = async () => {
      for (let c = filaDeCapitulos.shift(); c && !falhaDoDiretor; c = filaDeCapitulos.shift()) {
        const i = capitulos.indexOf(c)
        try { await montarCapitulo(c); prontos[i].ok() } catch (e) { falhaDoDiretor = falhaDoDiretor ?? e; prontos[i].falha(e) }
        finally { emObra.delete(`${pasta}/${id}/-c${nome2(i)}`) }
      }
    }
    // Até 5 capítulos ao mesmo tempo (menos se faltar memória: cada um é um processo do Claude).
    const juntos = Math.max(2, Math.min(5, Math.floor(freemem() / 1.2e9), capitulos.length))
    const diretores = Promise.all(Array.from({ length: Math.min(juntos, capitulos.length) }, trabalhadorDoDiretor))
      .then(() => prontos.forEach((p) => p.falha(falhaDoDiretor)))

    // 3. render por capítulo (fila única: é pesado) e emenda
    await mkdir(join(dir, 'blocos'), { recursive: true })
    const blocos = await lerJson(join(dir, 'blocos', 'blocos.json'), {})
    const { renderBloco } = await import(pathToFileURL(join(RAIZ, 'motores', 'remotion', 'render.mjs')).href)
    const { juntar } = await import(pathToFileURL(join(RAIZ, 'motores', 'comum', 'video.mjs')).href)
    const arquivosDosBlocos = []
    await mkdir(join(pub, 'transicao'), { recursive: true })
    // O render anda junto com a montagem: cada capítulo entra na fila assim que o Diretor o entrega.
    try {
    for (const [pos, c] of capitulos.entries()) {
      await prontos[pos].promessa
      const dirCap = join(dir, `cap-${nome2(c.n)}`)
      let linha = await lerJson(join(dirCap, 'linha.json'), null)
      const saida = join(dir, 'blocos', `cap-${nome2(c.n)}.mp4`)
      arquivosDosBlocos.push(saida)
      // A entrada deslizante usa o último quadro do capítulo anterior: o hash do anterior entra no deste.
      const ant = pos > 0 && linha?.entrada && !cameras[c.n] ? capitulos[pos - 1] : null
      const anteriorPng = ant ? `transicao/fim-cap-${nome2(ant.n)}.png` : null
      const hash = async () => sha(`${JSON.stringify({ ...linha, ancoras: undefined })}|${hIdentidade}|${await hashDasPecas(id, pasta, linha, !!cameras[c.n])}|${ant ? blocos[ant.n] : ''}|${JSON.stringify(cameras[c.n] ?? null)}|${cameras[c.n] ? versaoCapa : 0}`)
      const guardarLinha = async () => { await mkdir(join(dir, 'renderizado'), { recursive: true }); await copyFile(join(dirCap, 'linha.json'), join(dir, 'renderizado', `cap-${nome2(c.n)}.json`)) } // o que está no vídeo: base do desfazer
      // O último quadro só serve ao capítulo seguinte que entra deslizando: gravar um PNG novo em public/ refaz o pacote do render à toa.
      const seguinte = capitulos[pos + 1]
      if (seguinte && !cameras[seguinte.n]) await prontos[pos + 1].promessa
      const usaFim = seguinte && !cameras[seguinte.n] && (await lerJson(join(dir, `cap-${nome2(seguinte.n)}`, 'linha.json'), null))?.entrada
      const arqFim = join(pub, 'transicao', `fim-cap-${nome2(c.n)}.png`)
      const guardarFim = async () => {
        if (!usaFim) return rm(arqFim, { force: true })
        if (existsSync(saida)) await ultimoQuadro(saida, arqFim).catch(() => {}) // só atrapalha a transição do próximo
      }
      if (blocos[c.n] === (await hash()) && existsSync(saida)) { if (!usaFim || !existsSync(arqFim)) await guardarFim(); await guardarLinha(); renderizados++; continue }
      await andar('renderizando', `Renderizando o capítulo "${c.titulo}" (${renderizados}/${capitulos.length}) em 1080p`, progresso())
      const quadros = Math.ceil(linha.duracao * fps)
      let tentativa = 0
      let falhasDaMaquina = 0
      for (;;) {
        try {
          const props = { fps, identidade, capitulo: linha, ...(cameras[c.n] ? { camera: cameras[c.n] } : {}), ...(anteriorPng && existsSync(join(pub, anteriorPng)) ? { anterior: anteriorPng } : {}) }
          const pedacos = pedacosDoCapitulo(linha, quadros, fps)
          const dirPedacos = join(dir, 'blocos', `cap-${nome2(c.n)}`)
          await mkdir(dirPedacos, { recursive: true })
          const guardados = await lerJson(join(dirPedacos, 'pedacos.json'), {})
          const comum = `${JSON.stringify({ ...linha, cenas: undefined, ancoras: undefined, duracao: undefined })}|${hIdentidade}`
          // A câmera da capa só entra na chave dos trechos em que aparece: ajustar o zoom dela não refaz o capítulo inteiro.
          const daCamera = cameras[c.n] ? `${JSON.stringify(cameras[c.n])}|${versaoCapa}:${quadros}` : ''
          const temCamera = (p) => !!cameras[c.n] && p.de < Math.ceil(cameras[c.n].duracao * fps)
          const pngAnterior = anteriorPng && existsSync(join(pub, anteriorPng)) ? sha(await readFile(join(pub, anteriorPng))) : ''
          const chaves = []
          for (const p of pedacos) {
            const cs = cenasDoPedaco(linha, p, fps)
            // a entrada deslizante (imagem do fim do capítulo anterior) só aparece no começo do capítulo
            const pecasDoPedaco = await hashDasPecas(id, pasta, { cenas: cs }, temCamera(p))
            const h = sha(`${comum}|${temCamera(p) ? daCamera : ''}|${JSON.stringify(cs)}|${pecasDoPedaco}|${p.de < 4 * fps ? pngAnterior : ''}|${p.de}-${p.ate}`)
            chaves.push({ ...p, h, pecas: pecasDoPedaco, arq: join(dirPedacos, `p-${p.de}-${p.ate}.mp4`) })
          }
          const refazer = chaves.filter((p) => guardados[`${p.de}-${p.ate}`] !== p.h || !existsSync(p.arq))
          await enfileirar(async (fila) => {
            if (refazer.length) await esperarMemoria((texto) => fila.etapa(texto, null))
            for (const [k, p] of refazer.entries()) {
              fila.etapa(`Capítulo "${c.titulo}": trecho ${k + 1}/${refazer.length} (${((p.ate - p.de + 1) / fps).toFixed(1)} s)`, Math.round((k / refazer.length) * 100))
              await andar('renderizando', `Renderizando o capítulo "${c.titulo}": só o que mudou (trecho ${k + 1}/${refazer.length}, ${chaves.length - refazer.length} prontos)`, progresso())
              await rm(p.arq, { force: true })
              const prontas = await clipesHyperframes(id, pasta, pub, cenasDoPedaco(linha, p, fps), identidade, fps, (nome) => fila.etapa(`Capítulo "${c.titulo}": cena HyperFrames ${nome}`, null))
              const doPedaco = { ...props, capitulo: { ...linha, cenas: linha.cenas.map((x) => prontas.get(x.id) ?? x) } }
              await renderBloco({ canal: join(pasta, id), composicao: 'Capitulo', de: p.de, ate: p.ate, saida: p.arq, props: doPedaco, publico: pub, assinatura: p.pecas })
              guardados[`${p.de}-${p.ate}`] = p.h
              await gravarJson(join(dirPedacos, 'pedacos.json'), guardados)
            }
            fila.etapa(`Capítulo "${c.titulo}": juntando os trechos`, 99)
            await juntar(chaves.map((p) => p.arq), saida)
          }, { nome: `Rascunho: ${c.titulo}`, canal: id, tipo: 'render' })
          const validos = new Set(chaves.map((p) => `${p.de}-${p.ate}`))
          for (const k of Object.keys(guardados)) if (!validos.has(k)) { delete guardados[k]; await rm(join(dirPedacos, `p-${k}.mp4`), { force: true }) }
          await gravarJson(join(dirPedacos, 'pedacos.json'), guardados)
          break
        } catch (e) {
          // Memória, navegador, disco ou ffmpeg: não há o que corrigir na peça. Repete o render, sem gastar o Claude.
          if (falhaDaMaquina(e.message) && ++falhasDaMaquina < 3) { await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": o render parou por falha da máquina; tentando de novo`, 'aviso', pasta); continue }
          if (falhasDaMaquina >= 3 || ++tentativa >= 2 || semClaude) throw new Error(`O render do capítulo "${c.titulo}" falhou: ${e.message.split('\n')[0].slice(0, 240)}`)
          // Erro de render quase sempre é de uma peça: o subagente corrige e o render roda de novo.
          await andar('capitulos', `Corrigindo o capítulo "${c.titulo}" depois de erro no render`)
          await pedirAoDiretor(`Você é subagente do Diretor de edição do canal "${canal.nome}". O render do capítulo "${c.titulo}" falhou com:\n${e.message.slice(-1800)}\n\nO manual está no seu contexto. Leia ${dirRelBase}/cap-${nome2(c.n)}/linha.json e as peças que ele usa em canais/${id}/src/pecas/, e corrija o que causou o erro (peça e/ou linha do tempo). Mantenha a intenção do capítulo. Responda só "pronto".`, { tarefa: 'corrigir-render', contexto, aoEsperar: (volta) => andar('capitulos', `Cota do Claude esgotada: retomo sozinho às ${volta}`), escrever: [`canais/${id}/src/pecas`, `${dirRelBase}/cap-${nome2(c.n)}`] })
          await regenerarRegistro(id, pasta)
          linha = await lerJson(join(dirCap, 'linha.json'), linha)
        }
      }
      blocos[c.n] = await hash()
      await guardarFim()
      await gravarJson(join(dir, 'blocos', 'blocos.json'), blocos)
      await guardarLinha()
      renderizados++
    }
    } finally {
      // Render que falhou não larga o Claude trabalhando solto.
      falhaDoDiretor = falhaDoDiretor ?? (renderizados < capitulos.length ? new Error('o render parou') : null)
      await diretores
    }

    await andar('juntando', 'Juntando os capítulos e a voz guia')
    const bruto = join(dir, 'sem-audio.mp4')
    await juntar(arquivosDosBlocos, bruto)
    const audios = []
    for (const c of capitulos) audios.push(await caminhoDoAudio(id, video, c.n, pasta))
    if (audios.some((a) => !a)) throw new Error('Falta o áudio da voz guia de algum capítulo.')
    await new Promise((ok, falha) => {
      const entradas = audios.flatMap((a) => ['-i', a])
      const filtro = `${audios.map((_, i) => `[${i + 1}:a]`).join('')}concat=n=${audios.length}:v=0:a=1[voz]`
      const p = spawn('ffmpeg', ['-v', 'error', '-y', '-i', bruto, ...entradas, '-filter_complex', filtro, '-map', '0:v', '-map', '[voz]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', join(dir, 'rascunho.mp4')], { windowsHide: true })
      let erro = ''
      p.stderr.on('data', (d) => (erro += d))
      p.on('close', (cod) => (cod === 0 ? ok() : falha(new Error(erro.trim().split('\n').pop() || 'o ffmpeg falhou ao juntar a voz'))))
      p.on('error', falha)
    })
    await rm(bruto, { force: true })

    const linhas = await Promise.all(capitulos.map((c) => lerJson(join(dir, `cap-${nome2(c.n)}`, 'linha.json'), { cenas: [] })))
    await registrarHistorico(id, video, linhas.flatMap((l) => [...l.cenas].sort((a, b) => a.inicio - b.inicio).map((x) => x.peca)), pasta)
    await gravarJson(join(dir, 'editados.json'), [])
    await gravarJson(join(dir, 'alteracoes.json'), [])
    // Versão do rascunho: cada vez que um vídeo novo sai (v1 = o do sistema; as seguintes vêm de montar ou renderizar de novo).
    const nv = ((await lerJson(join(dir, 'versao.json'), { n: 0 })).n ?? 0) + 1
    await gravarJson(join(dir, 'versao.json'), { n: nv, em: new Date().toISOString() })
    await gravarEstado(dir, { etapa: 'pronta', mensagem: '', erro: '', feitos: capitulos.length, total: capitulos.length })
    const novas = (await lerPecas(id, pasta)).filter((p) => p.origem?.video === video).length
    await registrarAtividade(id, formato, video, `Rascunho v${nv} pronto: ${capitulos.length} ${capitulos.length === 1 ? 'capítulo' : 'capítulos'} em 1080p${novas ? `, ${novas} peça(s) nova(s) criada(s) pelo Diretor` : ''}`, 'ok', pasta)
  } catch (e) {
    erroFinal = e.message
    await gravarEstado(dir, { etapa: 'erro', erro: e.message, mensagem: '' })
    await registrarAtividade(id, formato, video, `Rascunho falhou: ${e.message}`, 'erro', pasta)
  } finally {
    tarefa.fim(erroFinal)
    if (marca) limparRodando(id, video, marca)
    rodandoAgora.delete(chave)
  }
}

// ---------------------------------------------------------------- edição à mão (sem o Claude)
// O Felipe muda campos das cenas, tempos, mídia e a entrada do capítulo direto no linha.json; o render refaz só o que mudou.
const tipoDe = (v) => (Array.isArray(v) ? 'lista' : v === null ? 'nulo' : typeof v)
const MIDIA = /^(img|vid)\/[\w.-]+$/

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
// Diário das mudanças feitas à mão desde o último render (a Oficina mostra a lista e se cada uma usa o Claude). Zera quando o render termina.
async function registrarAlteracao(dir, cap, texto, extra = {}) {
  const arq = join(dir, 'alteracoes.json')
  const lista = await lerJson(arq, [])
  lista.push({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, cap, texto, claude: false, quando: new Date().toISOString(), ...extra })
  await gravarJson(arq, lista.slice(-200))
}

// Âncoras de tempo (ver ancoras.mjs): recalculadas depois de qualquer mudança na linha, com o alinhamento da voz que está valendo.
const arqAlinhamento = (id, video, pasta, n) => join(dirVideo(id, video, pasta), 'direcao', 'alinhamento', `cap-${nome2(n)}.json`)
async function ancorarArquivo(id, video, pasta, n, soSeFaltar = false) {
  const arq = join(dirDe(id, video, pasta), `cap-${nome2(n)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  if (!linha || (soSeFaltar && linha.ancoras)) return
  const al = await lerJson(arqAlinhamento(id, video, pasta, n), null)
  if (!al?.palavras?.length) return
  await gravarJson(arq, ancorar(soSeFaltar ? linha : encadear(linha, al.palavras), al.palavras))
}

// Voz nova (a do Felipe): recalcula os tempos de todas as cenas a partir de onde cada palavra caiu na fala nova. `palavras` = alinhamento novo ({ p, i, f }).
export async function aplicarNovaVoz(id, formato, video, n, { palavras, duracao }, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar.')
  const arq = join(dirDe(id, video, pasta), `cap-${nome2(n)}`, 'linha.json')
  if (!existsSync(arq)) throw new ErroDeCanal('Esse capítulo ainda não foi montado.')
  await ancorarArquivo(id, video, pasta, n, true)
  const linha = await lerJson(arq, null)
  await gravarJson(arq, reancorar(linha, palavras, duracao))
  const alArq = arqAlinhamento(id, video, pasta, n)
  await gravarJson(alArq, { ...(await lerJson(alArq, {})), palavras, duracao })
  await registrarAtividade(id, formato, video, `Capítulo ${n + 1}: tempos recalculados para a voz nova (${linha.cenas.length} cenas)`, 'ok', pasta)
}

// Devolve se o capítulo já estava marcado (alteração feita antes do diário existir, ou por outro caminho).
async function marcarEditado(dir, n) {
  const arq = join(dir, 'editados.json')
  const lista = new Set(await lerJson(arq, []))
  const ja = lista.has(n)
  lista.add(n)
  await gravarJson(arq, [...lista])
  return ja
}

async function prepararMidiaDoItem(id, pasta, dir, item) {
  const pub = join(dir, 'public')
  await mkdir(join(pub, 'img'), { recursive: true })
  await mkdir(join(pub, 'vid'), { recursive: true })
  const meta = (await itensDoAcervo(id, [item], pasta))[0]
  const origem = (await caminhoDoItem(id, item, 'arquivo', pasta))?.caminho
  if (!meta || !origem || !existsSync(origem)) throw new ErroDeCanal('Essa mídia não está mais no acervo.')
  if (!['imagem', 'video'].includes(meta.tipo)) throw new ErroDeCanal('Só imagem ou vídeo servem para a cena.')
  return trazerMidia(pub, item, meta.tipo, origem)
}

// Cena simples com uma mídia (ou sem ela): as peças base do sistema. Serve para trocar sem imagem por imagem, imagem por vídeo e vice-versa.
function cenaBase(cena, tipo, arquivo, nome = '', dims = null) {
  const { peca: _p, props: _o, ...resto } = cena
  if (tipo === 'imagem') return { ...resto, peca: 'imagem', props: { imagem: arquivo, zoomDe: 1, zoomAte: 1.06, focoX: 0.5, focoY: 0.4, ...(dims ? enquadreAutomatico(dims.largura, dims.altura) : null) } } // arte vertical ou larga: já vem percorrendo a imagem
  if (tipo === 'video') return { ...resto, peca: 'video', props: { video: arquivo, videoInicio: dims?.inicio ?? 0, zoomDe: 1, zoomAte: 1.04, focoX: 0.5, focoY: 0.5 } }
  return { ...resto, peca: 'sem-imagem', props: { nome } }
}

// Troca o tipo da cena: sem imagem, imagem simples ou vídeo simples (peças base). A cena perde o layout próprio; início, fim e camada ficam.
export async function converterCena(id, formato, video, capitulo, cenaId, { para, item, nome }, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar para editar.')
  if (!['imagem', 'video', 'sem-imagem', 'auto'].includes(para)) throw new ErroDeCanal('Tipo de cena inválido.')
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  const i = linha?.cenas?.findIndex((x) => x.id === cenaId) ?? -1
  if (i < 0) throw new ErroDeCanal('Essa cena não existe.')
  let arquivo = ''
  if (para !== 'sem-imagem') {
    if (!/^[0-9a-f]{12}$/.test(String(item))) throw new ErroDeCanal('Escolha a imagem ou o vídeo do acervo.')
    arquivo = await prepararMidiaDoItem(id, pasta, dir, item)
    if (para === 'auto') para = arquivo.startsWith('vid/') ? 'video' : 'imagem' // o tipo vem da mídia escolhida
    if ((para === 'imagem') !== arquivo.startsWith('img/')) throw new ErroDeCanal(para === 'imagem' ? 'Isso é um vídeo: escolha "Vídeo".' : 'Isso é uma imagem: escolha "Imagem".')
  }
  const cenaAntes = structuredClone(linha.cenas[i])
  const dims = para === 'imagem' ? (await itensDoAcervo(id, [item], pasta))[0] ?? null : null
  linha.cenas[i] = cenaBase(linha.cenas[i], para, arquivo, String(nome ?? '').slice(0, 80), dims)
  await gravarJson(arq, linha)
  await ancorarArquivo(id, video, pasta, capitulo)
  const ja = await marcarEditado(dir, capitulo)
  await registrarAlteracao(dir, capitulo, `Cena ${mmss(linha.cenas[i].inicio)}: virou ${para === 'sem-imagem' ? 'só o marcador [sem imagem]' : para === 'imagem' ? 'imagem simples' : 'vídeo simples'}`, { ja, tipo: 'cena', cenaId, antes: cenaAntes })
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: cena virou ${para === 'sem-imagem' ? 'só o marcador [sem imagem]' : para === 'imagem' ? 'imagem simples' : 'vídeo simples'}`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// mudanca: { props: { campo: valor }, midia: { campo: itemDoAcervo }, inicio, fim }. Cada campo precisa existir na cena e manter o tipo.
export async function editarCena(id, formato, video, capitulo, cenaId, mudanca, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar para editar.')
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  const cena = linha?.cenas?.find((x) => x.id === cenaId)
  if (!cena) throw new ErroDeCanal('Essa cena não existe.')
  const cenaAntes = structuredClone(cena)
  // Campo de enquadramento de uma arte específica (ex.: focoX2) vale pelas regras do campo comum (focoX).
  const artes = await artesDaPeca(id, pasta, cena.peca)
  const comum = Object.fromEntries(artes.flatMap((a) => Object.entries(a.nomes ?? {}).map(([base, real]) => [real, base])))
  for (const [campo, valor] of Object.entries(mudanca.props ?? {})) {
    const base = comum[campo] ?? campo
    const texto = CAMPOS_DE_ENQUADRE_TEXTO[base]
    if (texto) {
      if (typeof valor !== 'string' || !texto.test(valor)) throw new ErroDeCanal(`O campo "${campo}" não tem o formato esperado.`)
      cena.props[campo] = valor
      continue
    }
    const enquadre = CAMPOS_DE_ENQUADRE.has(base) // o enquadramento pode ganhar campos que a cena ainda não tinha (foco no fim)
    if (!(campo in cena.props) && !enquadre) throw new ErroDeCanal(`A cena não tem o campo "${campo}".`)
    if (enquadre) {
      const [min, max] = limitesDoCampoDeEnquadre(base)
      if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min || valor > max) throw new ErroDeCanal(`O campo "${campo}" vai de ${min} a ${max}.`)
    } else if (tipoDe(valor) !== tipoDe(cena.props[campo])) throw new ErroDeCanal(`O campo "${campo}" é ${tipoDe(cena.props[campo])}.`)
    cena.props[campo] = valor
  }
  for (const [campo, item] of Object.entries(mudanca.midia ?? {})) {
    const atual = cena.props[campo]
    if (typeof atual !== 'string' || !MIDIA.test(atual)) throw new ErroDeCanal(`O campo "${campo}" não é uma mídia.`)
    if (!/^[0-9a-f]{12}$/.test(String(item))) throw new ErroDeCanal('Mídia inválida.')
    const novo = await prepararMidiaDoItem(id, pasta, dir, item)
    if (novo.split('/')[0] !== atual.split('/')[0]) throw new ErroDeCanal(atual.startsWith('img') ? 'Este campo espera uma imagem.' : 'Este campo espera um vídeo.')
    cena.props[campo] = novo
  }
  for (const nomes of [{ temposEnquadre: 'temposEnquadre', pontosEnquadre: 'pontosEnquadre' }, ...artes.map((a) => a.nomes ?? {})]) {
    const nT = String(cena.props[nomes.temposEnquadre] ?? '').split(/\s+/).filter(Boolean).length
    const nP = String(cena.props[nomes.pontosEnquadre] ?? '').split(';').filter((s) => s.trim()).length
    if (nT !== nP || nT > MAX_PONTOS_DE_CAMERA) throw new ErroDeCanal(`Os pontos da câmera estão incompletos (${nT} instantes, ${nP} enquadramentos; no máximo ${MAX_PONTOS_DE_CAMERA}).`)
  }
  const ordem = sequencia(linha).map((c) => c.id)
  if (mudanca.inicio !== undefined) cena.inicio = Number(mudanca.inicio)
  if (mudanca.fim !== undefined) cena.fim = Number(mudanca.fim)
  if (!(cena.inicio >= 0 && cena.fim > cena.inicio && cena.fim <= linha.duracao + 0.01)) throw new ErroDeCanal(`Tempos inválidos: a cena precisa ficar entre 0 e ${linha.duracao.toFixed(1)} s, com início antes do fim.`)
  let vizinhas = []
  if (mudanca.inicio !== undefined || mudanca.fim !== undefined) {
    const al = await lerJson(arqAlinhamento(id, video, pasta, capitulo), null)
    if (al?.palavras?.length) {
      try { vizinhas = encadearVizinhas(linha, al.palavras, cenaId, ordem) } catch (e) { throw new ErroDeCanal(e.message) }
    }
  }
  await gravarJson(arq, linha)
  await ancorarArquivo(id, video, pasta, capitulo)
  const ja = await marcarEditado(dir, capitulo)
  const campos = [...Object.keys(mudanca.props ?? {}), ...Object.keys(mudanca.midia ?? {}), ...(mudanca.inicio !== undefined || mudanca.fim !== undefined ? ['tempos'] : [])]
  await registrarAlteracao(dir, capitulo, `Cena ${mmss(cena.inicio)} (${cena.peca}): ${campos.join(', ') || 'ajuste'}`, { ja, tipo: 'cena', cenaId, antes: cenaAntes, ...(vizinhas.length && { vizinhas }) })
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: cena "${cena.peca}" editada à mão${vizinhas.length ? ' (as cenas vizinhas acompanharam o novo tempo)' : ''}`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// entrada: { tipo: 'deslizar'|'fusao', de, duracao } ou null para corte seco.
export async function editarEntrada(id, formato, video, capitulo, entrada, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar para editar.')
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  if (!linha) throw new ErroDeCanal('Esse capítulo ainda não foi montado.')
  const entradaAntes = linha.entrada ?? null
  if (entrada) {
    if (!['deslizar', 'fusao'].includes(entrada.tipo)) throw new ErroDeCanal('Entrada inválida.')
    const de = ['direita', 'esquerda', 'cima', 'baixo'].includes(entrada.de) ? entrada.de : 'direita'
    linha.entrada = { tipo: entrada.tipo, de, duracao: Math.min(1, Math.max(0.3, Number(entrada.duracao) || 0.7)) }
  } else delete linha.entrada
  await gravarJson(arq, linha)
  await ancorarArquivo(id, video, pasta, capitulo)
  const ja = await marcarEditado(dir, capitulo)
  await registrarAlteracao(dir, capitulo, `Entrada do capítulo: ${entrada ? (entrada.tipo === 'fusao' ? 'fusão' : `deslizar de ${entrada.de}`) : 'corte seco'}`, { ja, tipo: 'entrada', antes: entradaAntes })
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: entrada do capítulo editada à mão`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// Desfaz uma alteração (ou todas, com id "todas") feita depois do último render: devolve a cena, a entrada ou a imagem do trecho ao que está no vídeo.
// Desfazer uma mudança também desfaz as feitas depois dela na mesma cena (elas foram feitas em cima dela).
export async function desfazerAlteracao(id, formato, video, alteracaoId, { dispensar = false } = {}, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar.')
  const dir = dirDe(id, video, pasta)
  const todas = await alteracoesDe(id, video, pasta, dir)
  const alvos = alteracaoId === 'todas' ? [...todas].filter((a) => a.desfazivel !== false).reverse() : todas.filter((a) => a.id === alteracaoId)
  if (!alvos.length) throw new ErroDeCanal(alteracaoId === 'todas' && todas.length ? 'Só restam alterações antigas, que não têm como voltar. Use "Dispensar" nelas para aceitar como estão.' : 'Essa alteração já não existe (talvez já tenha sido desfeita ou renderizada).')
  let desfeitas = 0
  for (const a of alvos) {
    if (a.tipo === 'capitulo' && dispensar) throw new ErroDeCanal('Esse capítulo mudou de verdade e o vídeo ainda mostra a versão anterior. Só um render atualiza: use "Renderizar".') // nunca fingir que o vídeo já reflete a linha
    if (a.tipo === 'capitulo') {
      if (!a.desfazivel) throw new ErroDeCanal('Essa alteração é anterior ao diário e não guardei como o capítulo estava no vídeo. Para voltar, use "Montar tudo de novo" (usa o Claude) ou edite a cena de volta.')
      await copyFile(join(dir, 'renderizado', `cap-${nome2(a.cap)}.json`), join(dir, `cap-${nome2(a.cap)}`, 'linha.json'))
      await ancorarArquivo(id, video, pasta, a.cap)
      await gravarJson(join(dir, 'editados.json'), (await lerJson(join(dir, 'editados.json'), [])).filter((n) => n !== a.cap))
      await gravarJson(join(dir, 'alteracoes.json'), (await lerJson(join(dir, 'alteracoes.json'), [])).filter((x) => x.cap !== a.cap))
      desfeitas++
      continue
    }
    if (a.tipo === 'trecho') {
      const [, cap, tid] = a.id.split(':')
      const meta = await lerJson(join(dir, `cap-${nome2(Number(cap))}`, 'meta.json'), null)
      const tk = (await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null))?.capitulos.find((c) => c.n === Number(cap))?.takes.find((x) => x.id === tid)
      const noVideo = meta?.itens?.[tid] ?? null
      const ant = meta?.estado?.[tid] ?? (tk?.anterior && (tk.anterior.item ?? null) === noVideo ? tk.anterior : null) ?? (() => { const it = meta?.itens?.[tid] ?? null; return { item: it, manual: false, situacao: it ? 'validado' : 'nao_encontrado', nota: it ? 1 : 0, motivo: 'Voltou ao que está no vídeo.' } })()
      await restaurarTrecho(id, formato, video, Number(cap), tid, ant, pasta)
      desfeitas++
      continue
    }
    const arq = join(dir, 'alteracoes.json')
    const log = await lerJson(arq, [])
    const pos = log.findIndex((x) => x.id === a.id)
    if (pos < 0) continue
    const linhaArq = join(dir, `cap-${nome2(a.cap)}`, 'linha.json')
    const linha = await lerJson(linhaArq, null)
    if (!linha) continue
    if (a.tipo === 'cena') {
      for (const antes of [a.antes, ...(a.vizinhas ?? [])]) {
        const i = linha.cenas.findIndex((x) => x.id === antes.id)
        if (i >= 0) linha.cenas[i] = antes
      }
    } else if (a.tipo === 'entrada') {
      if (a.antes) linha.entrada = a.antes
      else delete linha.entrada
    }
    await gravarJson(linhaArq, linha)
    await ancorarArquivo(id, video, pasta, a.cap)
    const mesmo = (x) => x.cap === a.cap && x.tipo === a.tipo && (a.tipo === 'entrada' || x.cenaId === a.cenaId)
    const resta = log.filter((x, k) => !(k >= pos && mesmo(x)))
    await gravarJson(arq, resta)
    if (a.tipo === 'cena') await marcarPedidosDesfeitos(dir, a.cap, a.cenaId, log.filter((x, k) => k >= pos && mesmo(x)))
    if (!resta.some((x) => x.cap === a.cap) && !log.find((x) => x.cap === a.cap)?.ja) {
      const ed = (await lerJson(join(dir, 'editados.json'), [])).filter((n) => n !== a.cap)
      await gravarJson(join(dir, 'editados.json'), ed)
    }
    desfeitas++
  }
  await registrarAtividade(id, formato, video, alteracaoId === 'todas' ? `${desfeitas} alteração(ões) descartada(s)` : `${dispensar ? 'Alteração aceita como está' : 'Alteração desfeita'}: ${alvos[0].texto}`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// ---------------------------------------------------------------- pedido especial ao Claude (uma cena)
// O Felipe escreve o que quer numa cena ("lousa com a fonte em giz"). O Claude primeiro PLANEJA (só lê): se uma peça que já existe resolve, o ajuste entra na hora como alteração
// pendente (com Desfazer); se precisa de uma peça nova, o plano aparece para o Felipe aprovar antes de qualquer código ser escrito. Só a cena pedida muda.
const pedidosAtivos = new Set() // `${id}/${video}`: um pedido por vez em cada vídeo
let trancaDePecas = Promise.resolve()
const comTrancaDePecas = (f) => { const r = trancaDePecas.then(f); trancaDePecas = r.catch(() => {}); return r }
const arqPedidos = (dir) => join(dir, 'pedidos.json')
const jsonDe = (bruto) => { const i = bruto.indexOf('{'); const f = bruto.lastIndexOf('}'); if (i < 0 || f < i) throw new Error('O Claude não devolveu o plano.'); return JSON.parse(bruto.slice(i, f + 1)) }

// Alteração de cena desfeita: o cartão do pedido que a gerou deixa de mostrar "Cena refeita" (o resultado já não está na cena).
async function marcarPedidosDesfeitos(dir, cap, cenaId, removidas) {
  const lista = await lerJson(arqPedidos(dir), [])
  let mudou = false
  for (const p of lista) {
    if (p.estado !== 'feito' || p.cap !== cap || p.cenaId !== cenaId) continue
    if (removidas.some((x) => x.pedidoId === p.id || (!x.pedidoId && x.pedido && p.texto.slice(0, 120) === x.pedido))) { p.estado = 'desfeito'; mudou = true }
  }
  if (mudou) await gravarJson(arqPedidos(dir), lista)
}

async function mudarPedido(dir, pid, mudanca) {
  const lista = await lerJson(arqPedidos(dir), [])
  const p = lista.find((x) => x.id === pid)
  if (p) Object.assign(p, mudanca)
  await gravarJson(arqPedidos(dir), lista.slice(-40))
  return p
}

// Pedido que ficou "em andamento" porque a Oficina foi fechada: vira erro, para o Felipe poder pedir de novo.
async function pedidosDoVideo(id, video, dir) {
  const lista = await lerJson(arqPedidos(dir), [])
  let mudou = false
  for (const p of lista) {
    if ((p.estado === 'planejando' || p.estado === 'fazendo') && !pedidosAtivos.has(`${id}/${video}`)) { Object.assign(p, { estado: 'erro', erro: 'A Oficina foi fechada no meio do pedido. Peça de novo.' }); mudou = true }
  }
  if (mudou) await gravarJson(arqPedidos(dir), lista)
  // Pedido feito cuja alteração já não está pendente: o vídeo foi renderizado com ele, o cartão não precisa mais aparecer.
  const pendentes = await lerJson(join(dir, 'alteracoes.json'), [])
  return lista.slice(-20).map((p) => (p.estado === 'feito' && !pendentes.some((a) => a.pedidoId === p.id || (!a.pedidoId && a.pedido && a.cenaId === p.cenaId && p.texto.slice(0, 120) === a.pedido)) ? { ...p, renderizado: true } : p))
}

// O que a cena diz (trechos da Direção que a cobrem), para o plano e para a busca no acervo.
export function trechosDaCena(direcao, capitulo, cena) {
  return (direcao?.capitulos.find((c) => c.n === capitulo)?.takes ?? []).filter((t) => t.situacao !== 'capa' && t.fim > cena.inicio && t.inicio < cena.fim).map((t) => ({ inicio: t.inicio, fim: t.fim, texto: t.texto, personagem: t.personagem, busca: t.busca, intencao: t.intencao }))
}

// O acervo inteiro não cabe no prompt: vai para um arquivo de texto, um item por linha, e o Claude procura nele o que quiser.
export async function indiceDoAcervo(id, pasta, dir) {
  const limpa = (v) => String(v ?? '').replace(/[\r\n|]+/g, ' ').trim()
  let itens = []
  try { itens = (await acervoCompleto(id, pasta)).filter((i) => i.tipo !== 'audio') } catch { /* acervo indisponível: segue sem */ }
  const linhas = itens.map((i) => `acervo:${i.id} | ${i.tipo} | ${i.largura && i.altura ? `${i.largura}x${i.altura}` : '?'} | ${limpa(i.nome)} | ${limpa((i.etiquetas ?? []).join(', '))} | ${limpa(i.descricao)}${i.trechos ? ` | momentos (segundo inicial: o que mostra): ${i.trechos.map((m) => `${m.de}: ${limpa(m.descricao)}`).join('; ')}` : ''}`)
  const arquivo = join(dir, 'acervo.txt')
  await writeFile(arquivo, linhas.join('\n') + '\n')
  return { arquivo: relativo(arquivo), total: linhas.length }
}

// "acervo:<id>" num campo de mídia vira o arquivo copiado para a pasta do vídeo (o Claude só conhece o id).
export async function resolverMidiasDoAcervo(id, pasta, dir, valor) {
  if (typeof valor === 'string') { const m = valor.match(/^acervo:([0-9a-f]{6,})$/); return m ? prepararMidiaDoItem(id, pasta, dir, m[1]) : valor }
  if (Array.isArray(valor)) { const r = []; for (const x of valor) r.push(await resolverMidiasDoAcervo(id, pasta, dir, x)); return r }
  if (valor && typeof valor === 'object') { const o = {}; for (const [k, x] of Object.entries(valor)) o[k] = await resolverMidiasDoAcervo(id, pasta, dir, x); return o }
  return valor
}
const REGRA_DO_ACERVO = 'Para usar uma mídia do acervo do canal, ponha em um campo de mídia da peça o texto exato "acervo:ID" (ex.: "acervo:8b2e403862bf"); o sistema copia o arquivo para o vídeo. Imagem vai em campo de imagem e vídeo em campo de vídeo. Use só ids do índice; nunca invente. Personagem nomeado só aceita item com a etiqueta dele: sem isso, não ponha outro no lugar.'
const comoProcurar = (acervo) => `O acervo INTEIRO do canal (${acervo.total} itens, nada pré-selecionado) está em ${acervo.arquivo}, um por linha: acervo:ID | tipo | largura x altura | nome | etiquetas | descrição. Procure com Grep (sem diferenciar maiúsculas) por palavras soltas: personagem, lugar, objeto, emoção, "meme", "reação"; tente sinônimos antes de concluir que não há.`

function promptDoPlano({ id, video, canal, capitulo, cena, trechos, identidade, pecas, texto, refazer, vizinhas, acervo }) {
  return `Você é o Diretor de edição de um vídeo do canal "${canal.nome}". O Felipe fez um PEDIDO ESPECIAL para UMA cena do capítulo "${capitulo.titulo}". O manual (formato, peças, regras) e as regras do canal (obrigatórias) estão no seu contexto.

${refazer ? `PEDIDO DO FELIPE: refazer ESTA cena do zero, com outra solução. Ele não deu instrução: a escolha é sua, pelo que a frase FAZ (o roteiro manda: piada, ironia, reação ou algo engraçado, pela frase ou pelo contexto, pode levar um meme, uma reação ou uma animação mais descontraída, nunca só para animar a cena; enumeração, comparação, virada e citação pedem a estrutura que servem a elas).
- A solução NÃO pode ser a mesma de agora (peça e disposição diferentes da atual) e não pode repetir o molde das cenas vizinhas.
- A cena nasce do zero: procure bons assets. Pode manter as mídias que ela já usa (caminhos img/ ou vid/) ou trocar por itens do acervo (lista abaixo), o que servir melhor à frase.
Cenas vizinhas (para não repetir molde): ${JSON.stringify(vizinhas)}
` : `PEDIDO DO FELIPE (manda em tudo, inclusive na identidade):
"${texto}"
`}
Cena atual (tempos em segundos desde o começo do capítulo):
${JSON.stringify({ id: cena.id, peca: cena.peca, inicio: cena.inicio, fim: cena.fim, props: cena.props }, null, 1)}

O que é dito nessa cena:
${JSON.stringify(trechos, null, 1)}

Identidade do vídeo: ${JSON.stringify(identidade)}

${comoProcurar(acervo)} ${REGRA_DO_ACERVO}

Peças disponíveis (código em canais/${id}/src/pecas/<id>/peca.tsx; "imagem", "video" e "sem-imagem" são do sistema):
${resumoDaBiblioteca(pecas, video)}

Você só PLANEJA agora (não escreva nada). Decida:
- "existente": uma peça que já existe (a atual ou outra) atende ao pedido só mudando os campos. Entregue a peça e TODOS os props dela (leia o peca.tsx para saber os campos; mantenha caminhos de imagem/vídeo que a cena já usa; tempos de campos "tempo..." são em segundos desde o começo da cena).
- "peca-nova": nenhuma peça existente serve (ex.: o visual pedido não existe). Descreva a peça nova.
Prefira "existente" quando atender de verdade; não force.

Responda SOMENTE com JSON válido, em português simples:
{"abordagem":"existente"|"peca-nova","resumo":"o que vai ser feito, em 1 a 3 frases","peca":"id da peça existente (só em existente)","props":{...só em existente},"nome":"nome legível da peça nova (só em peca-nova)","como":"como a peça nova vai ser: visual, animação, campos editáveis (só em peca-nova)"}`
}

export async function pedirParaCena(id, formato, video, capitulo, cenaId, { texto, refazer = false }, pasta = PASTA_CANAIS) {
  const chave = `${id}/${video}`
  texto = refazer ? 'Refazer a cena com outra solução' : String(texto ?? '').trim().slice(0, 700)
  if (!refazer && texto.length < 8) throw new ErroDeCanal('Descreva o pedido com um pouco mais de detalhe.')
  if (rodandoAgora.has(chave)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar.')
  if (pedidosAtivos.has(chave)) throw new ErroDeCanal('Já há um pedido ao Claude em andamento neste vídeo. Espere terminar.')
  const dir = dirDe(id, video, pasta)
  const linha = await lerJson(join(dir, `cap-${nome2(capitulo)}`, 'linha.json'), null)
  const cena = linha?.cenas?.find((x) => x.id === cenaId)
  if (!cena) throw new ErroDeCanal('Essa cena não existe.')
  const pid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  pedidosAtivos.add(chave)
  const lista = await lerJson(arqPedidos(dir), [])
  lista.push({ id: pid, cap: capitulo, cenaId, cenaInicio: cena.inicio, texto, estado: 'planejando', ...(refazer ? { refazer: true } : {}), quando: new Date().toISOString() })
  await gravarJson(arqPedidos(dir), lista.slice(-40))
  void planejarPedido({ id, formato, video, pasta, dir, pid, capitulo, cenaId, texto, refazer })
  return verRascunho(id, formato, video, pasta)
}

async function planejarPedido({ id, formato, video, pasta, dir, pid, capitulo, cenaId, texto, refazer }) {
  const chave = `${id}/${video}`
  const tarefa = acompanhar({ nome: refazer ? `Refazer cena (capítulo ${capitulo + 1})` : `Pedido ao Claude: ${texto.slice(0, 50)}`, canal: id, tipo: 'pedido' })
  const marca = refazer ? `O Claude está refazendo a cena (capítulo ${capitulo + 1})` : `O Claude está planejando o seu pedido (capítulo ${capitulo + 1})`
  marcarRodando(id, video, 'rascunho', marca)
  let erro = ''
  try {
    tarefa.etapa('O Claude está lendo a cena e planejando')
    const canal = await ler(id, pasta)
    const linha = await lerJson(join(dir, `cap-${nome2(capitulo)}`, 'linha.json'), null)
    const cena = linha.cenas.find((x) => x.id === cenaId)
    const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
    const trechos = trechosDaCena(direcao, capitulo, cena)
    const acervo = await indiceDoAcervo(id, pasta, dir)
    const identidade = await lerJson(join(dir, 'identidade.json'), null)
    const pecas = await lerPecas(id, pasta)
    const k = linha.cenas.findIndex((x) => x.id === cenaId)
    const vizinhas = [linha.cenas[k - 2], linha.cenas[k - 1], linha.cenas[k + 1], linha.cenas[k + 2]].filter(Boolean).map((x) => ({ id: x.id, peca: x.peca, inicio: x.inicio, fim: x.fim }))
    const bruto = await pedirAoDiretor(promptDoPlano({ id, video, canal, capitulo: { titulo: linha.titulo }, cena, trechos, identidade, pecas, texto, refazer, vizinhas, acervo }), { tarefa: 'plano-da-cena', minutos: 12, contexto: await contextoDaEdicao(canal, formato, pasta) })
    const plano = jsonDe(bruto)
    if (plano.abordagem === 'existente') {
      const ids = new Set(['sem-imagem', 'imagem', 'video', ...pecas.map((p) => p.id)])
      if (!ids.has(plano.peca) || !plano.props || typeof plano.props !== 'object') throw new Error('O plano do Claude não indicou uma peça existente com os campos.')
      plano.props = await resolverMidiasDoAcervo(id, pasta, dir, plano.props)
      for (const v of Object.values(plano.props)) if (typeof v === 'string' && /^(img|vid)\//.test(v) && !existsSync(join(dir, 'public', v))) throw new Error(`O plano usa a mídia "${v}", que não existe no vídeo.`)
      tarefa.etapa('Aplicando o ajuste na cena')
      await aplicarPlanoExistente({ id, formato, video, pasta, dir, capitulo, cenaId, plano, texto, pid })
      await mudarPedido(dir, pid, { estado: 'feito', plano: { abordagem: 'existente', resumo: String(plano.resumo ?? '').slice(0, 600), peca: plano.peca } })
    } else if (plano.abordagem === 'peca-nova') {
      await mudarPedido(dir, pid, { estado: 'aguardando', plano: { abordagem: 'peca-nova', resumo: String(plano.resumo ?? '').slice(0, 600), nome: String(plano.nome ?? 'Peça nova').slice(0, 80), como: String(plano.como ?? '').slice(0, 1200) } })
    } else throw new Error('O Claude não disse se resolve com uma peça existente ou com uma nova.')
  } catch (e) {
    erro = String(e.message).split('\n')[0].slice(0, 300)
    await mudarPedido(dir, pid, { estado: 'erro', erro })
    await registrarAtividade(id, formato, video, `Pedido ao Claude falhou: ${erro}`, 'erro', pasta)
  } finally {
    limparRodando(id, video, marca)
    pedidosAtivos.delete(chave)
    tarefa.fim(erro)
  }
}

async function aplicarPlanoExistente({ id, formato, video, pasta, dir, capitulo, cenaId, plano, texto, pid }) {
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  const i = linha.cenas.findIndex((x) => x.id === cenaId)
  const antes = structuredClone(linha.cenas[i])
  linha.cenas[i] = { ...antes, peca: plano.peca, props: plano.props }
  await gravarJson(arq, linha)
  await ancorarArquivo(id, video, pasta, capitulo)
  const ja = await marcarEditado(dir, capitulo)
  await registrarAlteracao(dir, capitulo, `Cena ${mmss(antes.inicio)}: ${texto.startsWith('Refazer a cena') ? 'refeita pelo Claude' : 'pedido ao Claude'} (${plano.peca})`, { ja, tipo: 'cena', cenaId, antes, pedido: texto.slice(0, 120), pedidoId: pid })
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: ${texto.startsWith('Refazer a cena') ? `o Claude refez a cena ${mmss(antes.inicio)}` : `o Claude ajustou a cena ${mmss(antes.inicio)} a pedido seu ("${texto.slice(0, 80)}")`}`, 'ok', pasta)
}

export async function descartarPedido(id, formato, video, pedidoId, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const p = (await lerJson(arqPedidos(dir), [])).find((x) => x.id === pedidoId)
  if (!p || p.estado !== 'aguardando') throw new ErroDeCanal('Esse pedido já não está esperando a sua resposta.')
  await mudarPedido(dir, pedidoId, { estado: 'descartado' })
  await registrarAtividade(id, formato, video, `Plano do Claude descartado: "${p.texto.slice(0, 80)}"`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// O Felipe aprovou o plano de peça nova: o Claude cria a peça e põe só essa cena nela. Se falhar, nada fica mudado.
export async function aprovarPedido(id, formato, video, pedidoId, modo = 'reutilizavel', pasta = PASTA_CANAIS) {
  if (!['reutilizavel', 'cena'].includes(modo)) throw new ErroDeCanal('Escolha: peça reutilizável ou só para esta cena.')
  const chave = `${id}/${video}`
  const dir = dirDe(id, video, pasta)
  const p = (await lerJson(arqPedidos(dir), [])).find((x) => x.id === pedidoId)
  if (!p || p.estado !== 'aguardando') throw new ErroDeCanal('Esse pedido já não está esperando a sua resposta.')
  if (rodandoAgora.has(chave) || pedidosAtivos.has(chave)) throw new ErroDeCanal('Há outro trabalho em andamento neste vídeo. Espere terminar.')
  pedidosAtivos.add(chave)
  rodandoAgora.add(chave)
  await mudarPedido(dir, pedidoId, { estado: 'fazendo', modo })
  void criarPecaDoPedido({ id, formato, video, pasta, dir, p: { ...p, modo } })
  return verRascunho(id, formato, video, pasta)
}

const ARQ_PECA_EM_OBRA = 'peca-em-obra.json'
// A Oficina fechou enquanto o Claude criava uma peça: a cena, o estado do rascunho e a biblioteca voltam ao que eram (o pedido aparece como erro).
export async function desfazerPecaEmObra(id, video, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const obra = await lerJson(join(dir, ARQ_PECA_EM_OBRA), null)
  if (!obra) return false
  await gravarJson(join(dir, `cap-${nome2(obra.cap)}`, 'linha.json'), obra.linha)
  if (/^[a-z0-9-]+$/.test(obra.pecaId)) await rm(join(dirPecas(id, pasta), obra.pecaId), { recursive: true, force: true })
  await regenerarRegistro(id, pasta)
  await gravarEstado(dir, obra.estadoAntes)
  await rm(join(dir, ARQ_PECA_EM_OBRA), { force: true })
  return true
}

async function criarPecaDoPedido({ id, formato, video, pasta, dir, p }) {
  const chave = `${id}/${video}`
  const tarefa = acompanhar({ nome: `Peça nova a pedido: ${p.plano.nome}`, canal: id, tipo: 'pedido' })
  const marca = `O Claude está criando a peça "${p.plano.nome}"`
  marcarRodando(id, video, 'rascunho', marca)
  const estadoAntes = await lerJson(join(dir, 'estado.json'), { etapa: 'pronta' })
  await gravarEstado(dir, { etapa: 'pedido', mensagem: marca })
  const dirCap = join(dir, `cap-${nome2(p.cap)}`)
  const arqLinha = join(dirCap, 'linha.json')
  const textoOriginal = await readFile(arqLinha, 'utf8')
  const original = JSON.parse(textoOriginal)
  const i = original.cenas.findIndex((x) => x.id === p.cenaId)
  const cenaAntes = structuredClone(original.cenas[i])
  const slug = String(p.plano.nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'peca'
  let pecaId = `${slug}-c${nome2(p.cap)}`
  for (let n = 2; existsSync(join(dirPecas(id, pasta), pecaId)); n++) pecaId = `${slug}-c${nome2(p.cap)}-${n}`
  await gravarJson(join(dir, ARQ_PECA_EM_OBRA), { cap: p.cap, pecaId, estadoAntes, linha: original }) // se a Oficina fechar no meio, desfazerPecaEmObra devolve tudo
  let erro = ''
  let feito = false
  try {
    const canal = await ler(id, pasta)
    const identidade = await lerJson(join(dir, 'identidade.json'), null)
    const acervo = await indiceDoAcervo(id, pasta, dir)
    const dirRel = `${relativo(dir)}/cap-${nome2(p.cap)}`
    const contexto = await contextoDaEdicao(canal, formato, pasta)
    for (let tentativa = 0; tentativa < 3 && !feito; tentativa++) {
      tarefa.etapa(`O Claude está criando a peça (tentativa ${tentativa + 1}/3)`)
      await pedirAoDiretor(`Você é o Diretor de edição de um vídeo do canal "${canal.nome}". O Felipe pediu para UMA cena: "${p.texto}". O plano que ele aprovou: ${p.plano.resumo}\nPeça nova: "${p.plano.nome}". Como ela deve ser: ${p.plano.como}
${p.modo === 'cena' ? 'MODO: peça EXCLUSIVA desta cena. Pode ter o conteúdo e os detalhes visuais fixos no código quando isso deixar o resultado melhor; deixe editáveis só o que o Felipe provavelmente vai mexer (textos, tempos, imagem). Ela não vai para a biblioteca do canal.' : 'MODO: peça REUTILIZÁVEL, que entra na biblioteca do canal e será usada em outros vídeos: genérica, sem nada do assunto deste vídeo fixo no código; tudo que varia (textos, cores, tempos, imagem, estilo) é campo editável.'}

O manual (como criar peças, as regras de coerência) e as regras do canal (obrigatórias) estão no seu contexto. Identidade do vídeo: ${JSON.stringify(identidade)}.
Faça duas coisas:
1) Crie a peça em canais/${id}/src/pecas/${pecaId}/ (peca.tsx e peca.json, id exatamente "${pecaId}"). Todo valor que o Felipe possa querer mudar (texto, cores, tempos, imagem) é um campo editável em "campos", com rótulo em português e, em peca.json, uma dica em "ajuda" ("campo": frase que diz o que ele FAZ na cena, sem repetir o rótulo); campo de tempo tem "tempo" no nome (ex.: tempo1) e é em segundos desde o começo da cena.
2) No arquivo ${dirRel}/linha.json altere SOMENTE a cena "${p.cenaId}" (hoje usa a peça "${cenaAntes.peca}", de ${cenaAntes.inicio.toFixed(2)} a ${cenaAntes.fim.toFixed(2)} s): troque "peca" para "${pecaId}" e ponha em "props" os campos da peça nova. Não mexa em id, inicio, fim, camada, palavras, nem em outra cena. Mantenha mídias que a cena já usa (caminhos em public/) se a peça nova as aceitar; se a peça pedir uma mídia nova, escolha do acervo. ${REGRA_DO_ACERVO}
${comoProcurar(acervo)}${erro ? `\n\nATENÇÃO: a tentativa anterior deu este erro; corrija:\n${erro}` : ''}
Ao terminar, responda só "pronto".`, { tarefa: 'peca-nova', contexto, escrever: [`canais/${id}/src/pecas/${pecaId}`, dirRel] })
      const r = await comTrancaDePecas(async () => {
        await carimbarNovas(id, video, pasta)
        const pecas = await regenerarRegistro(id, pasta)
        const gravada = await lerJson(arqLinha, null)
        const cena = gravada?.cenas?.find((x) => x.id === p.cenaId)
        const problemas = []
        if (!cena) problemas.push('A cena do pedido sumiu do linha.json.')
        else {
          if (cena.peca !== pecaId) problemas.push(`A cena deve usar a peça "${pecaId}".`)
          if (!pecas.some((x) => x.id === pecaId)) problemas.push(`A peça "${pecaId}" não foi criada (faltam peca.tsx e peca.json em canais/${id}/src/pecas/${pecaId}/).`)
          for (const v of Object.values(cena.props ?? {})) if (typeof v === 'string' && /^(img|vid)\//.test(v) && !existsSync(join(dir, 'public', v))) problemas.push(`A cena usa "${v}", que não existe em public/.`)
        }
        const compilacao = problemas.length ? null : await compilar(id, pasta)
        return { cena, problemas, compilacao }
      })
      erro = r.problemas.join('\n') || (r.compilacao ? `Erro de compilação:\n${r.compilacao}` : '')
      if (!erro) {
        const final = structuredClone(original) // o resto do capítulo fica exatamente como estava; só a cena pedida muda
        final.cenas[i] = { ...cenaAntes, peca: r.cena.peca, props: await resolverMidiasDoAcervo(id, pasta, dir, r.cena.props ?? {}) }
        await gravarJson(arqLinha, final)
        feito = true
      }
    }
    if (!feito) throw new Error(erro.split('\n')[0])
    if (p.modo === 'cena') { const arqPeca = join(dirPecas(id, pasta), pecaId, 'peca.json'); await gravarJson(arqPeca, { ...(await lerJson(arqPeca, {})), exclusiva: true }) }
    await ancorarArquivo(id, video, pasta, p.cap)
    const ja = await marcarEditado(dir, p.cap)
    await registrarAlteracao(dir, p.cap, `Cena ${mmss(cenaAntes.inicio)}: peça nova "${p.plano.nome}" a pedido`, { ja, tipo: 'cena', cenaId: p.cenaId, antes: cenaAntes, pedido: p.texto.slice(0, 120), pedidoId: p.id })
    await mudarPedido(dir, p.id, { estado: 'feito', plano: { ...p.plano, peca: pecaId }, modo: p.modo })
    await registrarAtividade(id, formato, video, `Capítulo ${p.cap + 1}: o Claude criou a peça "${p.plano.nome}" e a pôs na cena ${mmss(cenaAntes.inicio)}`, 'ok', pasta)
  } catch (e) {
    erro = String(e.message).split('\n')[0].slice(0, 300)
    await writeFile(arqLinha, textoOriginal) // nada fica mudado
    await rm(join(dirPecas(id, pasta), pecaId), { recursive: true, force: true })
    await regenerarRegistro(id, pasta).catch(() => {})
    await mudarPedido(dir, p.id, { estado: 'erro', erro })
    await registrarAtividade(id, formato, video, `Pedido ao Claude falhou (a cena ficou como estava): ${erro}`, 'erro', pasta)
  } finally {
    await gravarEstado(dir, estadoAntes).catch(() => {})
    await rm(join(dir, ARQ_PECA_EM_OBRA), { force: true }).catch(() => {})
    limparRodando(id, video, marca)
    rodandoAgora.delete(chave)
    pedidosAtivos.delete(chave)
    tarefa.fim(feito ? '' : erro)
  }
}

export async function caminhoDoRascunho(id, video, pasta = PASTA_CANAIS) {
  const arquivo = join(dirDe(id, video, pasta), 'rascunho.mp4')
  return existsSync(arquivo) ? arquivo : null
}

export async function aprovarRascunho(id, formato, video, pasta = PASTA_CANAIS) {
  const estado = await verRascunho(id, formato, video, pasta)
  if (!estado.pronta) throw new ErroDeCanal('O rascunho ainda não terminou.')
  await registrarAtividade(id, formato, video, 'Rascunho aprovado', 'ok', pasta)
  await avancarVideo(id, formato, video, 'rascunho', pasta)
  return verRascunho(id, formato, video, pasta)
}

// Ao entrar no passo Rascunho, o Diretor começa sozinho.
// Voz pronta e sincronizada -> o vídeo nasce: a direção (alinhamento + o que aparece) roda aqui, sem aprovação, e o rascunho segue direto.
async function nascerVideo(id, formato, video, pasta) {
  const marca = 'Sincronizando a voz e dirigindo o vídeo'
  marcarRodando(id, video, 'rascunho', marca)
  try { await garantirDirecao(id, formato, video, pasta) } finally { limparRodando(id, video, marca) }
  await gerarRascunho(id, formato, video, {}, pasta)
}
aoEntrarNoPasso('rascunho', (id, formato, video, pasta) =>
  nascerVideo(id, formato, video, pasta).catch((e) => console.error(`rascunho ${id}/${video}: ${e.message}`)))

export async function retomarRascunhos(pasta = PASTA_CANAIS) {
  for (const canal of await listar(pasta)) {
    if (canal.erro) continue
    const raiz = join(pasta, canal.id, 'dados', 'videos')
    for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
      if (!e.isDirectory()) continue
      await desfazerPecaEmObra(canal.id, e.name, pasta).catch((x) => console.error(`peça em obra ${canal.id}/${e.name}: ${x.message}`))
      const estado = await lerJson(join(raiz, e.name, 'edicao', 'estado.json'), null)
      const video = await lerJson(join(raiz, e.name, 'video.json'), {})
      const v = video.formato ? await verVideo(canal.id, video.formato, e.name, pasta).catch(() => null) : null
      const noRascunho = v?.passos?.[v.atual]?.id === 'rascunho'
      if (video.formato && ['preparando', 'identidade', 'capitulos', 'renderizando', 'juntando'].includes(estado?.etapa)) {
        gerarRascunho(canal.id, video.formato, e.name, {}, pasta).catch((x) => console.error(`rascunho ${canal.id}/${e.name}: ${x.message}`))
      } else if (noRascunho && (!estado || estado.etapa === 'vazio') && !v.travado) {
        // O vídeo estava nascendo (direção em andamento) quando a Oficina fechou.
        nascerVideo(canal.id, video.formato, e.name, pasta).catch((x) => console.error(`rascunho ${canal.id}/${e.name}: ${x.message}`))
      }
    }
  }
}
