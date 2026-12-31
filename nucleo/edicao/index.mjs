// Passo 4 da esteira: rascunho. O Diretor de edição (Opus) e os subagentes por capítulo montam o vídeo a partir da direção aprovada,
// usando as referências do canal como repertório (nunca como receita) e criando peças novas de vez em quando.
// Saem DADOS editáveis (identidade e linha do tempo por capítulo) e, quando preciso, peças novas (código) na biblioteca do canal.
// O render é por capítulo (bloco), 1080p 60 fps, com a voz guia por cima; só o capítulo que mudou é refeito.
// Guardado em dados/videos/<video>/edicao/: identidade.json, cap-NN/linha.json, blocos/cap-NN.mp4, rascunho.mp4, public/ e estado.json.
// Peças do canal: canais/<canal>/src/pecas/<id>/ com peca.json e o arquivo do motor (MOTORES). Peça criada num vídeo nasce "candidata" e vira "disponivel"
// quando esse vídeo é publicado (promoverPecasDoVideo): assim a biblioteca cresce com o que foi ao ar. Com estado "reprovada" ela continua
// no disco (os vídeos que a usam seguem renderizando), mas nunca mais é oferecida ao Diretor. Peça e histórico guardam o formato: o que
// nasceu num formato não aparece para o outro.
import { spawn } from 'node:child_process'
import { folhasDeContato, textoDasFolhas } from './folha.mjs'
import { freemem } from 'node:os'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as esbuild from 'esbuild'
import sharp from 'sharp'
import { acervoCompleto, aprovarItens, caminhoDoItem, gifAnimado, itensDoAcervo, temTransparencia } from '@studio/acervo'
import { acharFonte, gravarJson, lerJson, semAcento, sha } from '@studio/base'
import { cameraDaCapa, esferaDoCapitulo, nomeDoCapitulo } from '@studio/capa'
import { ErroDeCanal, estiloDoVideo, ler, listar, PASTA_CANAIS, pastaDoEstilo, pastaDoVideo, pastasDeVideos } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, comTarefa, enfileirar } from '@studio/fila'
import { antesDeSair, aoEntrarNoPasso, avaliarAvisos, avancarVideo, limparRodando, marcarRodando, moverVideo, registrarAtividade, verVideo, voltarAoPasso } from '@studio/videos'
import { aplicarVozNaDirecao, garantirDirecao, limparDaInternet, procurarVideoParaCena, restaurarTrecho, verDirecao } from '@studio/direcao'
import { opcoesDaDirecao } from '@studio/direcao/opcoes'
import { juntar, numerarCenas, pendente } from './cartoes.mjs'
import { anotarEncerramento, faltaEncerramento, prepararEncerramento } from './encerramento.mjs'
import { esperarMemoria } from '@studio/maquina'
import { ancorar, reancorar } from './ancoras.mjs'
import { levarAlteracoes, levarTrechos } from './ressincronizar.mjs'
import { anotarVolume, duracaoDaImagem, normalizarVideo, textoDoVolume, volumeCerto } from './volume.mjs'
import { aprovarPropria, guardarAjuste, montagemPropria, produzirPropria, verPropria } from './propria.mjs'
import { camposDaPeca } from './campos.mjs'
import { conferirDados, prepararDados, textoDosDados } from './dados.mjs'
import { AJUDA_3D, canalTemModelos, mesmoModelo, conferirModelos, gravarFichas, modelosDaCena, modelosDoFormato, PECA_3D, resolverModelos, textoDosModelos, trazerModelo } from './modelos3d.mjs'
import { ajustarLinha } from './ajuste.mjs'
import { avisoDosCortes, conferirCapitulo, erroDosCortes, marcarAvisados } from './textos.mjs'
import { encadear, encadearVizinhas, sequencia } from './encadear.mjs'
import { dicasDasPecas } from './ajuda.mjs'
import { arquivoDoSom, limiteDeEfeitos, conferirSom, creditosDosSons, desfazerSom, erroDoItem, gravarSom, guardarSomRenderizado, lerSom, listarSons, arrumarSom, misturarVideo, porSoAVoz, opcoesDeSom, ligarEfeitos, sonsDoVideo, sonsPendentes, textoDosSons } from './som.mjs'
import { buscaDeSomLigada, descartarSom as descartarDoCatalogo, sonsDosEfeitos, sonsQueFaltam, trazerSonsQueFaltam } from './sons.mjs'
import { CAMPOS_DE_ENQUADRE, CAMPOS_DE_ENQUADRE_TEXTO, MAX_PONTOS_DE_CAMERA, enquadreAutomatico, limitesDoCampoDeEnquadre } from './enquadre.mjs'
import { aoRefazerVoz, aprovarGravacao, caminhoDoAudio, capitulosEmCorrecao, capitulosTravados, marcarCorrecao, travarRenderizados, gravacaoAprovada, prepararGravadas, usarGravadas, verGravacao, vozesDoVideo } from '@studio/voz'
import { alinhar } from '../direcao/alinhar.mjs'
import { transcrever } from '../voz/whisper.mjs'
import { conferirCorte } from '../voz/tomadas.mjs'
import { orientacaoDoBriefing } from '@studio/roteiro'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const VERSAO_DO_DIRETOR = 3 // muda quando o prompt muda: refaz o que foi guardado
const MANUAL = 'nucleo/edicao/MANUAL.md'
const MANUAL_3D = 'nucleo/edicao/MANUAL_3D.md' // só para o formato que declara modelos 3D
const MANUAL_EFEITOS = 'nucleo/edicao/MANUAL_EFEITOS.md' // só fora de catálogo sequencial
const MANUAL_SOM = 'nucleo/edicao/MANUAL_SOM.md' // só para o formato com som ligado e sons no catálogo
const MANUAIS_DE_ESTILO = { catalogo: ['Manual do estilo de catálogo sequencial', 'nucleo/edicao/MANUAL_CATALOGO.md'] } // [video] estilo no canal.toml

const dirVideo = pastaDoVideo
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
export async function contextoDaEdicao(canal, formato, pasta = PASTA_CANAIS) {
  const estilo = pastaDoEstilo(canal, formato, pasta)
  const texto = (arq) => readFile(arq, 'utf8').then((t) => t.trim()).catch(() => '')
  const partes = [['Manual do Diretor de edição', await texto(join(RAIZ, MANUAL))]]
  const doEstilo = MANUAIS_DE_ESTILO[estiloDoVideo(canal, formato).estilo]
  if (doEstilo) partes.push([doEstilo[0], await texto(join(RAIZ, doEstilo[1]))])
  if (opcoesDaDirecao(canal, formato).modelos3d) partes.push(['Manual dos modelos 3D', await texto(join(RAIZ, MANUAL_3D))])
  if (estiloDoVideo(canal, formato).estilo !== 'catalogo') partes.push(['Efeitos de digitação e embaralhamento', await texto(join(RAIZ, MANUAL_EFEITOS))])
  if ((await sonsDoVideo(canal, formato, pasta)).size || buscaDeSomLigada(opcoesDeSom(canal, formato))) partes.push(['Manual do som', await texto(join(RAIZ, MANUAL_SOM))])
  partes.push([`Regras do canal "${canal.nome}" (obrigatórias)`, await texto(join(pasta, canal.id, 'CLAUDE.md'))])
  if (estilo !== join(pasta, canal.id)) partes.push(['Regras do formato (obrigatórias)', await texto(join(estilo, 'CLAUDE.md'))])
  partes.push(['Regras aprendidas (obrigatórias)', await texto(join(estilo, 'regras.md'))])
  partes.push(['motores/remotion/base/tipos.ts', await texto(join(RAIZ, 'motores', 'remotion', 'base', 'tipos.ts'))])
  partes.push(['Repertório de técnicas do canal (repertório, não receita)', await texto(join(estilo, 'referencias', 'folha_estilo.md'))])
  return `Os documentos abaixo já estão completos aqui: não abra os arquivos deles de novo. Quando precisar de várias leituras, faça todas na mesma mensagem.\n\n${partes.filter(([, t]) => t).map(([n, t]) => `<documento nome="${n.replaceAll('"', "'")}">\n${t}\n</documento>`).join('\n\n')}`
}

async function gravarEstado(dir, mudanca) {
  await mkdir(dir, { recursive: true }) // a montagem própria avisa o começo antes de a pasta edicao/ existir
  const atual = await lerJson(join(dir, 'estado.json'), {})
  await gravarJson(join(dir, 'estado.json'), { ...atual, ...mudanca, atualizado: new Date().toISOString() })
}

// ---------------------------------------------------------------- biblioteca de peças do canal
// O arquivo que a pasta da peça tem diz o motor dela. Os que não são Remotion viram clipe antes do render do capítulo.
const MOTORES = { remotion: 'peca.tsx', hyperframes: 'composicao.html', direto: 'pagina.html' }
const motorDe = (dir) => Object.keys(MOTORES).find((m) => existsSync(join(dir, MOTORES[m])))
const arquivoDoClipe = (dir) => [MOTORES.hyperframes, MOTORES.direto].map((a) => join(dir, a)).find(existsSync)
async function lerPecas(id, pasta) {
  const raiz = dirPecas(id, pasta)
  const lista = []
  for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
    const motor = e.isDirectory() && motorDe(join(raiz, e.name))
    if (!motor) continue
    const meta = await lerJson(join(raiz, e.name, 'peca.json'), {})
    lista.push({ id: e.name, nome: meta.nome ?? e.name, descricao: meta.descricao ?? '', motor, tecnica: meta.tecnica ?? '', estado: meta.estado ?? 'candidata', origem: meta.origem ?? null, usos: meta.usos ?? [], exclusiva: !!meta.exclusiva, formatos: meta.formatos ?? (meta.formato ? [meta.formato] : null) })
  }
  return lista
}

// Peças e histórico gravados sem o formato (antes de ele existir) valem para o formato do vídeo de onde vieram. Sem como saber, não valem
// para nenhum: mostrar a peça ao formato errado é pior que perder uma sugestão.
const formatoDoVideo = async (id, video, pasta) => (video ? (await lerJson(join(dirVideo(id, video, pasta), 'video.json'), {})).formato ?? null : null)

// O que o Diretor pode usar neste formato: nada reprovado e nada de outro formato. A peça traz `formato` (onde nasceu, gravado pelo sistema)
// ou `formatos` (lista, em peça feita à mão). Canal de um formato só não filtra por formato.
export async function pecasParaODiretor(id, formato, pasta = PASTA_CANAIS) {
  const varios = (await ler(id, pasta)).formatos?.length > 1
  const saida = []
  for (const p of await lerPecas(id, pasta)) {
    if (p.estado === 'reprovada') continue
    if (!varios || (p.formatos ?? [await formatoDoVideo(id, p.origem?.video, pasta)]).includes(formato)) saida.push(p)
  }
  return saida
}

// A peça dos modelos 3D é do sistema, mas só existe no canal que os declara: entra pelo registro gerado (o three não pesa nos outros canais).
const ARQ_PECA_3D = join(RAIZ, 'motores', 'remotion', 'base', 'PecaModelo3D.tsx')
const arqDaPeca = (id, pasta, peca) => {
  if (peca === PECA_3D) return ARQ_PECA_3D
  const dir = join(dirPecas(id, pasta), peca)
  return join(dir, MOTORES[motorDe(dir) ?? 'remotion'])
}
const pecaDoSistema3D = { id: PECA_3D, nome: 'Modelo 3D em estúdio' }

// Rótulos legíveis dos campos de cada peça (o que a peça declara em `campos`), para o editor não mostrar o nome do código.
const cacheRotulos = new Map()
async function rotulosDasPecas(id, pasta, pecas) {
  const saida = {}
  await Promise.all(pecas.map(async (p) => {
    const principal = arqDaPeca(id, pasta, p.id)
    // Peça que vira clipe declara os campos no peca.json.
    const arq = principal.endsWith('.html') ? join(dirname(principal), 'peca.json') : principal
    const st = await stat(arq).catch(() => null)
    if (!st) return
    let c = cacheRotulos.get(arq)
    if (!c || c.m !== st.mtimeMs) {
      // Peça pela metade (outro capítulo escrevendo) não carrega: fica sem rótulos agora e é lida de novo na próxima vez.
      const campos = await (arq.endsWith('.json') ? lerJson(arq, {}).then((m) => m.campos ?? {}) : camposDaPeca(arq)).catch((e) => { console.error(`Campos da peça ${p.id}: ${e.message.split('\n')[0]}`); return null })
      if (!campos) return
      const lista = Object.entries(campos)
      c = { m: st.mtimeMs, r: Object.fromEntries(lista.filter(([, v]) => v?.rotulo).map(([k, v]) => [k, v.rotulo])), midia: lista.some(([, v]) => v?.tipo === 'imagem' || v?.tipo === 'video'), modelos: lista.filter(([, v]) => v?.tipo === 'modelo').map(([k]) => k) }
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
  const lidoDe = (p) => { const a = arqDaPeca(id, pasta, p.id); return a.endsWith('.html') ? join(dirname(a), 'peca.json') : a }
  return pecas.filter((p) => cacheRotulos.get(lidoDe(p))?.midia).map((p) => p.id)
}

// Campos de modelo 3D de cada peça: o editor mostra a lista de modelos no lugar do caminho do arquivo.
async function camposDeModelo(id, pasta, pecas) {
  await rotulosDasPecas(id, pasta, pecas)
  return Object.fromEntries(pecas.map((p) => [p.id, cacheRotulos.get(arqDaPeca(id, pasta, p.id))?.modelos ?? []]).filter(([, l]) => l.length)) // modelo 3D só em peça Remotion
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
  const doRemotion = pecas.filter((p) => p.motor === 'remotion') // as outras não entram no registro: viram clipe antes do render
  const linhas = doRemotion.map((p, i) => `import * as p${i} from './${p.id}/peca'`)
  const corpo = doRemotion.map((p, i) => `  '${p.id}': { Peca: p${i}.Peca, meta: p${i}.meta },`)
  if (canalTemModelos(await ler(id, pasta).catch(() => ({})))) {
    linhas.push(`import * as modelo3d from '${relative(dirPecas(id, pasta), ARQ_PECA_3D).replace(/\\/g, '/').replace(/\.tsx$/, '')}'`)
    corpo.push(`  '${PECA_3D}': { Peca: modelo3d.Peca, meta: modelo3d.meta },`)
  }
  await mkdir(dirPecas(id, pasta), { recursive: true })
  await writeFile(join(dirPecas(id, pasta), 'registro.ts'), `// GERADO pelo sistema a partir das pastas em src/pecas/<id>/peca.tsx. Não editar à mão.\n${linhas.join('\n')}\nexport const registro: Record<string, { Peca: any; meta: any }> = {\n${corpo.join('\n')}\n}\n`)
  return pecas
}

// Marca como candidata, deste vídeo, toda peça nova que o subagente criou (ainda sem estado).
async function carimbarNovas(id, formato, video, pasta) {
  for (const p of await lerPecas(id, pasta)) {
    const arquivo = join(dirPecas(id, pasta), p.id, 'peca.json')
    const meta = await lerJson(arquivo, {})
    if (!meta.estado) await gravarJson(arquivo, { ...meta, id: p.id, estado: 'candidata', formato, origem: { video, em: new Date().toISOString() }, usos: [] })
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
  for (const v of await pastasDeVideos(id, pasta)) {
    if (v.name === video || v.name.startsWith('.')) continue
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
      } else if (!deOutros.has(p.id)) {
        // Peça única não vai à biblioteca, mas fica guardada em biblioteca/arquivo-pecas/ (mesma profundidade de src/pecas/: basta mover de volta).
        const daPeca = join(dirPecas(id, pasta), p.id)
        if (p.exclusiva) await cp(daPeca, join(pasta, id, 'biblioteca', 'arquivo-pecas', p.id), { recursive: true, force: true })
        await rm(daPeca, { recursive: true, force: true })
      }
    } else if (p.estado === 'disponivel' && usadas.has(p.id) && !p.usos.some((u) => u.video === video)) {
      await gravarJson(arquivo, { ...(await lerJson(arquivo, {})), usos: [...p.usos, { video, em: new Date().toISOString() }] })
    }
  }
  await regenerarRegistro(id, pasta)
  return promovidas
}

// Cada montagem que o Diretor entrega fica guardada como veio, em entregas/cap-NN.json. Quando ele remonta o capítulo, a entrega anterior
// recebe como o Felipe a tinha deixado. É a base do aprendizado: sem ela não há com o que comparar a versão aprovada.
// `som` e `somDeixado`: o mesmo, para o som.json do capítulo.
export async function registrarEntrega(dir, n, entregue, deixada = null, { som = null, somDeixado = null } = {}) {
  const arq = join(dir, 'entregas', `cap-${nome2(n)}.json`)
  await mkdir(join(dir, 'entregas'), { recursive: true })
  const lista = await lerJson(arq, [])
  if (lista.length && deixada) lista.at(-1).deixada = deixada
  if (lista.length && somDeixado) lista.at(-1).somDeixado = somDeixado
  lista.push({ em: new Date().toISOString(), entregue, ...(som && { som }) })
  await gravarJson(arq, lista)
}

// Som que a busca trouxe depois da entrega é do sistema, não uma mudança do Felipe.
async function completarEntrega(dir, n, som) {
  const arq = join(dir, 'entregas', `cap-${nome2(n)}.json`)
  const lista = await lerJson(arq, [])
  if (!lista.length || !som) return
  lista.at(-1).som = som
  await gravarJson(arq, lista)
}

async function historico(id, pasta) {
  return lerJson(join(pasta, id, 'biblioteca', 'historico.json'), [])
}
async function registrarHistorico(id, formato, video, sequencia, pasta) {
  const arquivo = join(pasta, id, 'biblioteca', 'historico.json')
  await mkdir(join(pasta, id, 'biblioteca'), { recursive: true })
  const lista = (await historico(id, pasta)).filter((h) => h.video !== video)
  lista.push({ video, formato, em: new Date().toISOString(), sequencia })
  // O limite é por formato: vídeos de um não empurram para fora os do outro.
  const contagem = {}
  await gravarJson(arquivo, lista.reverse().filter((h) => (contagem[h.formato] = (contagem[h.formato] ?? 0) + 1) <= 12).reverse())
}

// ---------------------------------------------------------------- material do vídeo (public/)
// Regravar um arquivo igual muda a data dele e obriga o motor a refazer o pacote inteiro.
async function gravarSeMudou(destino, dados) {
  const atual = await readFile(destino).catch(() => null)
  if (!atual?.equals(dados)) await writeFile(destino, dados)
}
const copiarSeMudou = async (origem, destino) => gravarSeMudou(destino, await readFile(origem))

// Onde a mídia de um item pode estar em public/.
const caminhosDoItem = (item) => [`img/${item}.gif`, `img/${item}.jpg`, `img/${item}.png`, `vid/${item}.mp4`]

// Copia (ou reduz) uma mídia do acervo para public/ do vídeo, uma vez só. Devolve o caminho dentro de public/.
export async function trazerMidia(pub, item, tipo, origem) {
  // GIF animado vai como está: passar pelo sharp deixaria só o primeiro quadro.
  if (tipo !== 'video' && (await gifAnimado(origem))) {
    if (!existsSync(join(pub, `img/${item}.gif`))) await copyFile(origem, join(pub, `img/${item}.gif`))
    return `img/${item}.gif`
  }
  // Fundo vazado continua vazado: PNG. O .jpg que um vídeo já montado usa fica no disco, para as cenas dele.
  const vazada = tipo !== 'video' && !existsSync(join(pub, `img/${item}.png`)) && (await temTransparencia(origem))
  const destino = tipo === 'video' ? `vid/${item}.mp4` : `img/${item}.${vazada || existsSync(join(pub, `img/${item}.png`)) ? 'png' : 'jpg'}`
  if (existsSync(join(pub, destino))) return destino
  if (tipo === 'video') await copyFile(origem, join(pub, destino)) // .webm (VP8, VP9, AV1) também sai com nome .mp4: o @remotion/media lê o formato pelo conteúdo
  else {
    const imagem = sharp(origem, { failOn: 'none' }).rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
    await (vazada ? imagem.png() : imagem.jpeg({ quality: 92 })).toFile(join(pub, destino))
  }
  return destino
}

// Vídeo montado quando o GIF ainda virava imagem parada: as cenas passam a apontar para o animado, sem o Claude.
// `origemDe(item)` diz onde está o arquivo no acervo.
export async function animarGifs(valor, pub, origemDe) {
  if (typeof valor === 'string') {
    const item = valor.match(/^img\/([0-9a-f]+)\.(?:jpg|png)$/)?.[1]
    const origem = item && (await origemDe(item))
    return origem && (await gifAnimado(origem)) ? trazerMidia(pub, item, 'imagem', origem) : valor
  }
  if (Array.isArray(valor)) return Promise.all(valor.map((v) => animarGifs(v, pub, origemDe)))
  if (valor && typeof valor === 'object') return Object.fromEntries(await Promise.all(Object.entries(valor).map(async ([k, v]) => [k, await animarGifs(v, pub, origemDe)])))
  return valor
}

async function prepararMaterial(id, video, pasta, dir, direcao, modelos = []) {
  const pub = join(dir, 'public')
  for (const sub of ['img', 'vid', 'fonts', 'esfera']) await mkdir(join(pub, sub), { recursive: true })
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
  // Modelo 3D pedido por um trecho: { caminho no acervo: caminho em public/ }. Trecho em que o Felipe pôs uma imagem no lugar não conta.
  const modelos3d = {}
  for (const t of direcao.capitulos.flatMap((c) => c.takes)) {
    const modelo = t.situacao === 'modelo3d' && modelos.find((m) => m.arquivo === t.modelo?.arquivo)
    if (modelo) modelos3d[modelo.arquivo] ??= await trazerModelo({ id, pasta, pub, modelo })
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
  return { midias, modelos3d, esferas, cameras, versaoCapa: cam?.versao ?? 0, nomesDaCapa: cam?.nomes ?? [] }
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

export async function aplicarTrocas(c, dirCap, midias, modelos3d = {}) {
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
      const velho = caminhosDoItem(antes).find((p) => JSON.stringify(linha).includes(JSON.stringify(p).slice(1, -1)))
      const usos = velho && trecho && velho.split('/')[0] === midias[atual].arquivo.split('/')[0] ? usosDoTrecho(linha.cenas, c.takes, meta.itens, trecho, velho) : []
      if (usos.length) { trocas.push(...usos.map(([o, k]) => [o, k, midias[atual].arquivo])); novos[tid] = atual; continue }
    }
    // Troca de tipo (sem imagem ↔ imagem/vídeo, imagem ↔ vídeo): as cenas que começam dentro do trecho viram peças base do sistema.
    const dentro = (x) => trecho && x.inicio >= trecho.inicio - 0.3 && x.inicio < trecho.fim - 0.05
    const velhos = antes ? caminhosDoItem(antes) : []
    const usaVelho = (x) => Object.values(x.props).some((v) => velhos.includes(v))
    const no3D = trecho?.modelo && modelos3d[trecho.modelo.arquivo]
    const usa3D = (x) => !!trecho?.modelo && modelosDaCena(x).some((v) => mesmoModelo(v, trecho.modelo.arquivo))
    let alvo = linha.cenas.map((x, i) => [x, i]).filter(([x]) => dentro(x) && (antes ? usaVelho(x) : x.peca === 'sem-imagem' || usa3D(x)))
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
      for (const [x, i] of alvo) linha.cenas[i] = atual ? cenaBase(x, midias[atual].tipo === 'video' ? 'video' : 'imagem', midias[atual].arquivo, '', { ...midias[atual], inicio: trecho.videoInicio }) : trecho.situacao === 'modelo3d' && no3D ? cenaBase(x, 'modelo3d', no3D) : cenaBase(x, 'sem-imagem', '', trecho.personagem ?? '')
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
      if (cena && (k === 'video' || k === 'midia')) { o.videoInicio = inicioDe(cena, t.videoInicio, midia); delete cena.inicios?.[midia.arquivo]; delete cena.trechos?.[midia.arquivo]; momentos++ }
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
// As outras letras do canal ([video.<formato>.fontes.<papel>]): a peça as usa pelo nome, por isso precisam estar instaladas no Windows.
const letrasExtras = (config) => Object.fromEntries(Object.entries(config.fontes ?? {}).filter(([, f]) => f?.familia).map(([papel, f]) => [papel, { familia: String(f.familia), ...(f.peso && { peso: f.peso }), ...(f.largura && { largura: String(f.largura) }), ...(f.uso && { uso: String(f.uso) }) }]))

export const arrumarIdentidade = (bruta, config) => ({
  nome: String(bruta.nome ?? 'Identidade do vídeo').slice(0, 80),
  paleta: Object.fromEntries(Object.entries(bruta.paleta ?? {}).filter(([, v]) => typeof v === 'string').slice(0, 12)),
  fonte: { arquivo: 'fonts/fonte.ttf', familia: acharFonte(config.fonte, config.familia).familia }, // fixa: a do canal
  ...(Object.keys(letrasExtras(config)).length && { fontes: letrasExtras(config) }),
  movimento: String(bruta.movimento ?? '').slice(0, 400),
  ritmo: String(bruta.ritmo ?? '').slice(0, 400),
  notas: String(bruta.notas ?? '').slice(0, 800),
  tecnicas: Array.isArray(bruta.tecnicas) ? bruta.tecnicas.map(String).slice(0, 20) : [],
})

export function resumoDaBiblioteca(pecas, video) {
  const visiveis = pecas.filter((p) => p.estado === 'disponivel' || p.origem?.video === video)
  return visiveis.length
    ? visiveis.map((p) => `- ${p.id} (${p.motor}, ${p.estado}${p.usos.length ? `, usada em ${p.usos.length} vídeo(s)` : ''}): ${p.nome}. ${p.descricao}`).join('\n')
    : '(a biblioteca do canal ainda não tem peças além das do sistema)'
}

export async function resumoDoHistorico(id, formato, pasta = PASTA_CANAIS) {
  const varios = (await ler(id, pasta)).formatos?.length > 1
  // O nome de uma peça reprovada não volta nem por aqui.
  const reprovadas = new Set((await lerPecas(id, pasta)).filter((p) => p.estado === 'reprovada').map((p) => p.id))
  const h = []
  for (const x of await historico(id, pasta)) {
    if (varios && (x.formato ?? await formatoDoVideo(id, x.video, pasta)) !== formato) continue
    const sequencia = x.sequencia.filter((p) => !reprovadas.has(p))
    if (sequencia.length) h.push({ ...x, sequencia })
  }
  h.splice(0, h.length - 5)
  return h.length ? h.map((x) => `- ${x.video}: ${x.sequencia.join(' → ')}`).join('\n') : '(nenhum vídeo anterior: este é o primeiro)'
}

export function promptDaIdentidade({ video, canal, config, direcao, pecas, historicoTexto }) {
  const resumo = direcao.capitulos.map((c) => `- ${c.titulo}: ${c.takes.map((t) => t.intencao).join(' / ').slice(0, 500)}`).join('\n')
  const { fonte, fontes } = arrumarIdentidade({}, config)
  return `Você é o Diretor de edição de um vídeo do canal "${canal.nome}" (assunto: ${canal.roteiro?.assunto ?? 'não informado'}). Com o manual e as regras do canal que estão no seu contexto, defina a IDENTIDADE VISUAL deste vídeo: o jeito dele, que faz o vídeo parecer um só do começo ao fim.

O repertório do canal está inteiro no seu contexto. Ele é repertório: escolha a direção (não copie) e crie a sua identidade, com personalidade própria.

Peças que a biblioteca já tem:
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie em relação a elas):
${historicoTexto}

O que este vídeo mostra, por capítulo:
${resumo}

Restrições fixas: a fonte é a do canal (${fonte.familia}, já embutida)${fontes ? `, com outras por papel: ${Object.entries(fontes).map(([papel, f]) => `${papel} = ${f.familia}${f.uso ? ` (${f.uso})` : ''}`).join('; ')}` : ''}, 1920x1080 a 60 fps.
Responda SOMENTE com JSON válido:
{"nome":"nome curto da identidade","paleta":{"fundo":"#hex","texto":"#hex","destaque":"#hex","apoio":"#hex"},"movimento":"como as coisas se mexem (velocidade, curvas, tipos de entrada e saída)","ritmo":"cadência dos cortes e quando acelerar ou segurar","tecnicas":["técnicas da folha que vai priorizar, em suas palavras"],"notas":"o que o diferencia e o que evitar"}`
}

async function fazerIdentidade({ aoEsperar, contexto, ...dados }) {
  const bruto = await pedirAoDiretor(promptDaIdentidade(dados), { tarefa: 'identidade', minutos: 12, contexto, aoEsperar })
  const ini = bruto.indexOf('{')
  const fim = bruto.lastIndexOf('}')
  if (ini < 0) throw new Error('O Diretor não devolveu a identidade.')
  return arrumarIdentidade(JSON.parse(bruto.slice(ini, fim + 1)), dados.config)
}

// Peças que uma tentativa cortada no meio (cota) deixou no disco: ainda sem estado, porque o carimbo só vem no fim.
export async function sobrasDoCorte(raiz, sufixo) {
  const sobras = []
  for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
    if (e.isDirectory() && e.name.endsWith(sufixo) && motorDe(join(raiz, e.name)) && !(await lerJson(join(raiz, e.name, 'peca.json'), {}).catch(() => ({}))).estado) sobras.push(e.name)
  }
  return sobras
}
const avisoDeRetomada = (sobras, dirRel) => (sobras.length ? `\n\nUma tentativa anterior deste capítulo foi interrompida no meio e deixou no disco: ${sobras.join(', ')} (em src/pecas/). Antes de criar peça, leia essas e aproveite as que estiverem completas; confira também se ${dirRel}/linha.json já existe e continue dele. Não refaça o que está pronto.` : '')

export function promptDoCapitulo({ id, formato, video, canal, esfera, camera, capitulo, posicao, total, notas, trechos, identidade, pecas, historicoTexto, dirRel, erro, dados = '', modelos = '', sons = '', folhas = '' }) {
  return `Você é um subagente do Diretor de edição de um vídeo do canal "${canal.nome}". Sua tarefa: montar o capítulo "${capitulo.titulo}" (${capitulo.duracao.toFixed(2)} s). O manual no seu contexto diz o formato da linha do tempo, como criar peças e as regras.

As regras do canal, também no contexto, são OBRIGATÓRIAS e valem mais que a folha de estilo e que a identidade: cumpra todas.
${esfera ? `Esfera deste capítulo (PNG com fundo vazado, círculo com o anel do canal): ${esfera} (em public/; use com staticFile). Se as regras do canal pedem a esfera, é essa.` : estiloDoVideo(canal, formato).estilo === 'catalogo' ? 'Este capítulo não tem esfera (sem arte na capa): não invente uma.' : ''}

Identidade deste vídeo (siga; é o que dá unidade ao vídeo):
${JSON.stringify(identidade, null, 2)}

Peças disponíveis (leia o código das que quiser reaproveitar, em canais/${id}/src/pecas/<id>/; "imagem", "video" e "sem-imagem" são do sistema (video: props { video: "vid/<id>.mp4", videoInicio, zoomDe, zoomAte, focoX, focoY })):
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie ordem e ritmo em relação a elas):
${historicoTexto}

Referências de estilo: o repertório inteiro está no contexto. Use a intenção das técnicas e varie; de vez em quando invente uma peça sua.

Direção aprovada deste capítulo (o que aparece em cada trecho; os tempos são em segundos desde o começo do capítulo; "midia.arquivo" é o caminho dentro de public/ do vídeo):
${JSON.stringify(trechos, null, 1)}
${folhas}${dados}${modelos}${sons}
Posição: capítulo ${posicao + 1} de ${total}. ${camera ? `Este capítulo abre com a câmera da capa (feita pelo sistema, por cima do seu trabalho): nos primeiros ${camera.duracao.toFixed(1)} s a capa inteira aparece com zoom no ícone deste capítulo e, nos últimos 0,35 s, some em fusão revelando a página. O trecho "capa" (o nome e o epíteto) é só dela: não ponha cena nele. Não ponha nada importante nesse intervalo e não crie campo "entrada" (ignorado): a primeira cena deve estar boa quando a câmera sair, em ${(camera.duracao - 0.35).toFixed(2)} s.` : posicao > 0 ? 'Ele pode ter uma entrada de capítulo (campo opcional "entrada" no linha.json, veja o manual): o capítulo anterior sai enquanto este entra, durante o começo dele.' : 'É o primeiro: não tem entrada de capítulo.'}
${notas ? `\nPedidos do Felipe para este vídeo (valem mais que a identidade e que a folha de estilo, e se aplicam ao que cada um disser respeito):\n${notas}\n` : ''}
Tempo das trocas: qualquer troca de imagem, de layout ou de efeito num trecho novo começa no instante em que a primeira palavra desse trecho é dita (o campo "inicio" do trecho), nunca no meio da frase anterior nem depois do começo da nova. Se quiser sobreposição suave, a cena nova começa no "inicio" do trecho e a anterior termina um pouco depois.

Entregue gravando o arquivo ${dirRel}/linha.json (formato do manual). Peças novas vão em canais/${id}/src/pecas/<id-novo>/ (peca.json mais peca.tsx, composicao.html ou pagina.html: ver "Que motor usar" no manual); outro capítulo pode estar sendo montado ao mesmo tempo, então o id de toda peça nova termina com -c${nome2(posicao)} (ex.: dossie-pagina-c${nome2(posicao)}) para não colidir, e não mexa em peças de outros capítulos.${erro ? `\n\nATENÇÃO: a versão que está gravada em ${dirRel}/linha.json deu este erro. Leia-a e corrija só o que causou o erro (linha do tempo e/ou peças), sem refazer o resto; se o arquivo não existir, monte-o:\n${erro}` : ''}
Ao terminar, responda só "pronto".`
}

// Texto do capítulo mudou pouco: o Diretor mexe só nas cenas da parte alterada.
function promptDoAjuste({ id, capitulo, antes, depois, afetadas, trechos, pecas, video, posicao, dirRel, erro, dados = '', modelos = '', sons = '' }) {
  return `Você é subagente do Diretor de edição. O capítulo "${capitulo.titulo}" (${capitulo.duracao.toFixed(2)} s) já está montado em ${dirRel}/linha.json e o roteiro dele teve uma alteração pequena. Os tempos de todas as cenas JÁ foram recalculados para a voz nova.

Parte alterada, antes: "${antes}"
Parte alterada, agora: "${depois}"

Cenas que tocam a parte alterada: ${afetadas.join(', ')}. Leia o linha.json e mexa SOMENTE nelas (e, se o texto pedir uma cena a mais ou a menos, nas coladas a elas). Se o que elas mostram continua servindo à frase nova, não mude nada. As demais cenas ficam exatamente como estão.
Peça nova ou alterada: o id termina com -c${nome2(posicao)}. Não altere peça usada por outra cena fora da lista.
Peças disponíveis (canais/${id}/src/pecas/<id>/):
${resumoDaBiblioteca(pecas, video)}

Direção dos trechos (tempos já com a voz nova):
${JSON.stringify(trechos)}
${dados}${modelos}${sons}${erro ? `\n\nATENÇÃO: a versão gravada deu este erro; corrija só a causa:\n${erro}` : ''}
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
export function validarLinha(linha, { capitulo, pecasIds, vetadas = new Set(), pub, inicios = [] }) {
  const erros = []
  if (!linha || !Array.isArray(linha.cenas) || !linha.cenas.length) return ['A linha do tempo não tem cenas (ou o arquivo linha.json não foi gravado).']
  for (const c of linha.cenas) {
    if (!c.id || typeof c.peca !== 'string') erros.push(`Cena sem id ou peça: ${JSON.stringify(c).slice(0, 80)}`)
    else if (vetadas.has(c.peca)) erros.push(`A cena ${c.id} usa a peça "${c.peca}", que não está disponível para este vídeo (foi reprovada ou é de outro formato). Use uma peça da lista ou crie outra, com id novo, sem partir do código dela.`)
    else if (!pecasIds.has(c.peca)) erros.push(`A cena ${c.id} usa a peça "${c.peca}", que não existe.`)
    if (!(c.fim > c.inicio) || c.inicio < 0) erros.push(`A cena ${c.id} tem tempos inválidos.`)
    const midias = Object.values(c.props ?? {}).filter((v) => typeof v === 'string' && /^(img|vid|modelos)\//.test(v))
    for (const v of midias.filter((v) => !v.startsWith('modelos/'))) { // os modelos são conferidos em conferirModelos
      if (!existsSync(join(pub, v))) erros.push(`A cena ${c.id} usa "${v}", que não existe em public/.`)
    }
    // Troca de imagem num trecho novo começa junto com a primeira palavra da frase (início de um trecho da direção).
    if (midias.length && c.inicio > 0.3 && inicios.length && !inicios.some((t) => Math.abs(t - c.inicio) <= 0.25)) {
      const perto = inicios.reduce((m, t) => (Math.abs(t - c.inicio) < Math.abs(m - c.inicio) ? t : m), inicios[0])
      erros.push(`A cena ${c.id} (com imagem, vídeo ou 3D) começa em ${c.inicio.toFixed(2)} s, que não é começo de frase. A troca deve começar quando a primeira palavra do trecho novo é dita (${perto.toFixed(2)} s é o começo mais próximo; começos: ${inicios.map((t) => t.toFixed(2)).join(', ')}).`)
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

// Cenas de peça HyperFrames ou Direto viram clipes em public/clipes/ (guardados pelo que entra neles) e passam ao Remotion como
// vídeo comum. O vídeo que a cena mostra chega à peça já cortado no instante e nos trechos escolhidos: ela só toca do começo.
export async function videosDaCena(pub, cena, segundos) {
  const props = { ...cena.props }
  for (const [campo, arquivo] of Object.entries(cena.props ?? {})) {
    if (typeof arquivo !== 'string' || !arquivo.startsWith('vid/') || !existsSync(join(pub, arquivo))) continue
    const proprio = `${campo === 'midia' ? 'video' : campo}Inicio`
    const inicio = cena.inicios?.[arquivo] ?? cena.props[proprio] ?? 0
    const trechos = cena.trechos?.[arquivo]?.length > 1 ? cena.trechos[arquivo] : inicio > 0 ? [{ de: inicio }] : null
    if (proprio in props) props[proprio] = 0
    if (!trechos) continue
    const { size, mtimeMs } = await stat(join(pub, arquivo))
    const cortado = `vid/corte-${sha(JSON.stringify([arquivo, size, mtimeMs, trechos, segundos]))}.mp4`
    if (!existsSync(join(pub, cortado))) {
      const { cortarVideo } = await import(pathToFileURL(join(RAIZ, 'motores', 'comum', 'clipe.mjs')).href)
      await cortarVideo(join(pub, arquivo), join(pub, cortado), trechos, segundos)
    }
    props[campo] = cortado
  }
  return props
}

export async function clipesDasCenas(id, pasta, pub, cenas, identidade, fps, avisar) {
  const prontas = new Map()
  for (const c of cenas) {
    const peca = join(dirPecas(id, pasta), c.peca)
    const principal = arquivoDoClipe(peca)
    if (!principal) continue
    const motor = motorDe(peca)
    const quadros = Math.max(1, Math.round(c.fim * fps) - Math.round(c.inicio * fps))
    const campos = await videosDaCena(pub, c, quadros / fps)
    const video = `clipes/${sha(`${await readFile(principal, 'utf8')}|${JSON.stringify(campos)}|${quadros}|${identidade.fonte.arquivo}`)}.mp4`
    if (!existsSync(join(pub, video))) {
      avisar(c.peca, motor)
      const { renderCena } = await import(pathToFileURL(join(RAIZ, 'motores', motor, 'render.mjs')).href)
      await renderCena({ peca, campos, quadros, publico: pub, fonte: identidade.fonte.arquivo, saida: join(pub, video) })
    }
    prontas.set(c.id, { ...c, peca: 'video', props: { video, zoomDe: 1, zoomAte: 1 }, inicios: undefined, trechos: undefined })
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
  // Linha marcada "fora-da-chave" só liga recurso que depende de dado da cena (que já entra na chave): não refaz o que está pronto.
  const vistos = new Map([[base('Capitulo.tsx'), (await readFile(base('Capitulo.tsx'), 'utf8').catch(() => '')).replace(/^.*fora-da-chave.*\r?\n/gm, '')]]) // sem seguir os imports dela: são todas as peças
  if (comCamera) await codigoQueDesenha(base('CameraCapa.tsx'), vistos)
  for (const peca of new Set(linha.cenas.map((c) => c.peca))) {
    const doCanal = join(dirPecas(id, pasta), peca, 'peca.tsx')
    const clipe = arquivoDoClipe(join(dirPecas(id, pasta), peca))
    if (clipe) { vistos.set(clipe, await readFile(clipe, 'utf8')); continue }
    await codigoQueDesenha(existsSync(doCanal) ? doCanal : base({ imagem: 'Imagem.tsx', video: 'VideoSimples.tsx', [PECA_3D]: 'PecaModelo3D.tsx' }[peca] ?? 'SemImagem.tsx'), vistos)
  }
  const soma = createHash('sha1')
  for (const arquivo of [...vistos.keys()].sort()) soma.update(relativo(arquivo)).update(vistos.get(arquivo))
  return soma.digest('hex').slice(0, 12)
}

// Texto cortado ou fora do quadro nas cenas do capítulo (textos.mjs). Só mede o que mudou desde a última conferência.
const conferirTextos = (id, pasta, dir, n, linha, identidade, fps, aoAndar) => conferirCapitulo({
  canal: join(pasta, id), dirCap: join(dir, `cap-${nome2(n)}`), publico: join(dir, 'public'), linha, identidade, fps, aoAndar,
  pecaDe: (peca) => {
    const dirDaPeca = join(dirPecas(id, pasta), peca)
    if (arquivoDoClipe(dirDaPeca)) return { clipe: { motor: motorDe(dirDaPeca), dir: dirDaPeca } }
    const arquivo = arqDaPeca(id, pasta, peca)
    return existsSync(arquivo) ? { arquivo } : {}
  },
  assinaturaDe: (cena) => hashDasPecas(id, pasta, { cenas: [cena] }),
  regraDe: async (peca) => (await lerJson(join(dirPecas(id, pasta), peca, 'peca.json'), {})).textoPodeSair,
})
// A montagem como está agora (linha do tempo e as peças deste capítulo), para voltar a ela se a correção de um texto estragar o resto.
async function fotografarMontagem(id, pasta, dirCap, linha, sufixo) {
  const arquivos = [join(dirCap, 'linha.json'), join(dirCap, 'som.json')]
  for (const peca of new Set(linha.cenas.map((c) => c.peca))) if (peca.endsWith(sufixo)) for (const a of [...Object.values(MOTORES), 'peca.json']) arquivos.push(join(dirPecas(id, pasta), peca, a))
  const textos = await Promise.all(arquivos.map((a) => readFile(a, 'utf8').catch(() => null)))
  return async () => { for (const [i, a] of arquivos.entries()) if (textos[i] !== null) { await mkdir(dirname(a), { recursive: true }); await writeFile(a, textos[i]) } }
}

// Capítulos com mudança ainda sem render: edição de cena à mão (editados.json) e imagem trocada na Direção (item diferente do que o Diretor montou).
async function imagemEditadaDe(id, video, pasta, dir) {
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

// Capítulos em que só o som mudou (som.json diferente do que foi misturado). Não refaz bloco, mas precisa de um render para chegar ao vídeo.
async function somPendenteDe(id, video, pasta, dir) {
  if (rodandoAgora.has(`${id}/${video}`)) return []
  const canal = await ler(id, pasta).catch(() => ({}))
  if (!canal.id || canal.erro) return []
  return sonsPendentes(dir, await sonsDoVideo(canal, (await formatoDoVideo(id, video, pasta)) ?? canal.formatos[0], pasta))
}
const editadosDe = async (id, video, pasta, dir) => [...new Set([...(await imagemEditadaDe(id, video, pasta, dir)), ...(await somPendenteDe(id, video, pasta, dir)).map((s) => s.n)])].sort((a, b) => a - b)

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
  for (const n of await imagemEditadaDe(id, video, pasta, dir)) {
    if (saida.some((a) => a.cap === n) || pend.some((p) => p.c.n === n)) continue
    const temFoto = existsSync(join(dir, 'renderizado', `cap-${nome2(n)}.json`))
    saida.push({ id: `c:${n}`, tipo: 'capitulo', cap: n, capTitulo: titulos.get(n) ?? `Capítulo ${n + 1}`, texto: 'Capítulo alterado à mão (sem detalhes: foi feito antes do diário de alterações)', claude: false, desfazivel: temFoto, quando: null })
  }
  // Trocar imagem ou vídeo é sempre mecânico (aplicarTrocas): nunca usa o Claude.
  for (const { c, t, antes, atual } of pend) saida.push({ id: `t:${c.n}:${t.id}`, tipo: 'trecho', cap: c.n, capTitulo: c.titulo, texto: `Trecho ${mmss(t.inicio)}: ${!atual ? 'marcado sem imagem' : antes === atual ? 'momento do vídeo trocado' : antes ? 'imagem trocada' : 'imagem escolhida'}`, claude: false, quando: null })
  for (const { n, antes } of await somPendenteDe(id, video, pasta, dir)) saida.push({ id: `s:${n}`, tipo: 'som', cap: n, capTitulo: titulos.get(n) ?? `Capítulo ${n + 1}`, texto: antes ? 'Sons do capítulo alterados' : 'Sons do capítulo ainda não estão no vídeo', claude: false, desfazivel: !!antes, quando: null })
  return saida.sort((a, b) => a.cap - b.cap)
}

// ---------------------------------------------------------------- orquestração
// O que a prévia ao vivo precisa para desenhar uma cena: a cena como está gravada, a identidade do vídeo, a peça e o public/.
export async function materialDaPrevia(id, formato, video, n, cenaId, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const linha = await lerJson(join(dir, `cap-${nome2(n)}`, 'linha.json'), null)
  const cena = linha?.cenas.find((c) => c.id === cenaId)
  const identidade = await lerJson(join(dir, 'identidade.json'), null)
  if (!cena || !identidade) throw new ErroDeCanal('Essa cena não existe mais. Recarregue a tela.')
  if (arquivoDoClipe(join(dirPecas(id, pasta), cena.peca))) throw new ErroDeCanal('Cena feita em HyperFrames ou canvas ainda não tem prévia ao vivo.')
  const arquivo = arqDaPeca(id, pasta, cena.peca)
  const tem3D = existsSync(arquivo) ? [...(await codigoQueDesenha(arquivo)).keys()].some((a) => a.endsWith('Cena3D.tsx')) : cena.peca === PECA_3D
  return { tem3D, canal: join(pasta, id), publico: join(dir, 'public'), identidade, fps: 60, titulo: linha.titulo ?? '', duracao: linha.duracao, pecas: existsSync(arquivo) ? { [cena.peca]: arquivo } : {} }
}

export async function verRascunho(id, formato, video, pasta = PASTA_CANAIS) {
  if (await montagemPropria(id, formato, pasta)) return verPropria(id, formato, video, pasta, rodandoAgora.has(`${id}/${video}`))
  const v = await verVideo(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const estado = await lerJson(join(dir, 'estado.json'), { etapa: 'vazio' })
  const identidade = await lerJson(join(dir, 'identidade.json'), null)
  const blocos = await lerJson(join(dir, 'blocos', 'blocos.json'), {})
  const travados = await capitulosTravados(id, video, pasta).catch(() => new Set())
  const corrigindo = await capitulosEmCorrecao(id, video, pasta).catch(() => new Set())
  const capa = await lerJson(join(dirVideo(id, video, pasta), 'capa', 'capa.json'), { itens: [] })
  const prontos = await lerJson(join(dir, 'prontos.json'), {})
  const capitulos = []
  for (const e of (await readdir(dir, { withFileTypes: true }).catch(() => [])).filter((x) => x.isDirectory() && x.name.startsWith('cap-')).sort((a, b) => a.name.localeCompare(b.name))) {
    const linha = await lerJson(join(dir, e.name, 'linha.json'), null)
    const n = Number(e.name.slice(4)) - 1
    const al = await lerJson(arqAlinhamento(id, video, pasta, n), null)
    if (linha) capitulos.push({ n, travado: travados.has(n), corrigindo: corrigindo.has(n), som: await lerSom(dir, n), palavras: (al?.palavras ?? []).map((w) => ({ p: w.p, i: w.i, f: w.f })), titulo: linha.titulo, duracao: linha.duracao, cenas: linha.cenas, entrada: linha.entrada ?? null, camera: capa.itens.some((i) => i.item && semAcento(i.nome) === semAcento(nomeDoCapitulo(linha.titulo, capa.itens.map((x) => x.nome)))), bloco: !!blocos[n] && existsSync(join(dir, 'blocos', `cap-${nome2(n)}.mp4`)) })
    const feito = linha && capitulos.at(-1)
    if (feito) feito.pronto = feito.travado || prontos[n] === assinaturaDoCapitulo(feito)
  }
  const gerando = rodandoAgora.has(`${id}/${video}`)
  const feito = await stat(join(dir, 'rascunho.mp4')).catch(() => null)
  const todasAsPecas = await lerPecas(id, pasta)
  const pecas = todasAsPecas.filter((p) => p.origem?.video === video && p.estado !== 'reprovada' && !p.exclusiva) // única não vai à biblioteca: não é mostrada como candidata
  const canal = await ler(id, pasta).catch(() => ({}))
  const modelos = canal.id ? await modelosDoFormato(canal, formato, pasta) : []
  const comSistema = canalTemModelos(canal) ? [...todasAsPecas, pecaDoSistema3D] : todasAsPecas
  const rotulos = await rotulosDasPecas(id, pasta, comSistema)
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
    som: canal.id && !canal.erro ? { ...opcoesDeSom(canal, formato), sons: await listarSons(canal, formato, pasta) } : { ligado: false, sons: [] },
    modelos3d: modelos,
    camposDeModelo: modelos.length ? await camposDeModelo(id, pasta, comSistema) : {},
    nomesDasPecas: Object.fromEntries(comSistema.map((p) => [p.id, p.nome])),
    rotulosDosCampos: rotulos,
    ajudaDosCampos: dicasDasPecas(comSistema, rotulos, { ...(await ajudasProprias(id, pasta, todasAsPecas)), [PECA_3D]: AJUDA_3D }),
    pedidos: await pedidosDoVideo(id, video, dir),
    camposDoDiretor: canal.editor?.so_diretor ?? [],
    pecasNovas: pecas.map((p) => ({ id: p.id, nome: p.nome, descricao: p.descricao })),
    tamanho: { largura: 1920, altura: 1080, fps: 60 },
  }
}

// Erro de render que não é da peça: repetir resolve, corrigir código não.
export const falhaDaMaquina = (texto) => /out of memory|\bOOM\b|ENOMEM|ENOSPC|EBUSY|EPERM|ECONNRE|heap limit|Target closed|Session closed|browser (has )?(crashed|disconnected)|Failed to launch|page crashed|nvenc|No capable devices|Chrome não encontrado|passou de \d+ s/i.test(String(texto))

export async function gerarRascunho(id, formato, video, { refazer = null, tudo = false, semClaude = false, ajuste = '' } = {}, pasta = PASTA_CANAIS) {
  const mod = await montagemPropria(id, formato, pasta)
  if (mod) {
    const chave = `${id}/${video}`
    if (rodandoAgora.has(chave)) {
      if (ajuste) throw new ErroDeCanal('O vídeo está sendo montado. Espere terminar para pedir o ajuste.')
      return verRascunho(id, formato, video, pasta)
    }
    await avaliarAvisos(id, formato, video, pasta)
    rodandoAgora.add(chave)
    try {
      if (ajuste.trim()) await guardarAjuste(id, video, pasta, ajuste)
      await gravarEstado(join(dirDe(id, video, pasta)), { etapa: 'preparando', erro: '', mensagem: 'Preparando o material do vídeo' })
    } catch (e) {
      rodandoAgora.delete(chave)
      throw e
    }
    void produzirPropria({ id, formato, video, pasta, mod, tudo, semClaude }).catch((x) => console.error(`rascunho ${chave}: ${x.message}`)).finally(() => rodandoAgora.delete(chave)).then(() => seguirSozinho(id, formato, video, pasta))
    return verRascunho(id, formato, video, pasta)
  }
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  if (!direcao?.capitulos?.length) throw new ErroDeCanal('A direção ainda não está pronta: o rascunho parte dela.')
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave)) return verRascunho(id, formato, video, pasta)
  // O pedido mexe na mesma linha do tempo que o render lê: ao mesmo tempo, a mudança dele ficaria fora do vídeo sem aviso.
  if (pedidosAtivos.has(chave)) throw new ErroDeCanal('Há um pedido ao Claude em andamento neste vídeo. Espere terminar para renderizar.')
  if ((tudo || refazer !== null) && (await comVozFechada(id, video, pasta)).size) throw new ErroDeCanal('Há capítulos travados (já renderizados com a sua voz): não dá para montar de novo.')
  rodandoAgora.add(chave)
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  await gravarEstado(dir, { etapa: 'preparando', erro: '', mensagem: 'Preparando o material do vídeo', feitos: 0, total: direcao.capitulos.length, semClaude })
  void produzir({ id, formato, video, pasta, dir, refazer, tudo, semClaude, chave })
  return verRascunho(id, formato, video, pasta)
}

const TRAVADO = 'Esse capítulo já foi renderizado com a sua voz e está travado.'
const SO_IMAGEM = 'Capítulo destravado só para trocar imagem ou vídeo: texto, tempos e som continuam travados.'
const emCorrecao = async (id, video, n, pasta) => (await capitulosEmCorrecao(id, video, pasta).catch(() => new Set())).has(Number(n))
const comVozFechada = async (id, video, pasta) => new Set([...(await capitulosTravados(id, video, pasta).catch(() => new Set())), ...(await capitulosEmCorrecao(id, video, pasta).catch(() => new Set()))])
// Imagem e vídeo: passa no capítulo solto e no destravado para correção.
export async function exigirImagemSolta(id, video, n, pasta = PASTA_CANAIS) {
  if ((await capitulosTravados(id, video, pasta).catch(() => new Set())).has(Number(n))) throw new ErroDeCanal(TRAVADO)
  if (rodandoAgora.has(`${id}/${video}`) && (await emCorrecao(id, video, n, pasta))) throw new ErroDeCanal('O vídeo está sendo renderizado: espere terminar para trocar.')
}
// O resto (texto, tempos, som, pedido ao Claude): só no capítulo sem trava.
const exigirSolto = async (id, video, n, pasta) => {
  await exigirImagemSolta(id, video, n, pasta)
  if (await emCorrecao(id, video, n, pasta)) throw new ErroDeCanal(SO_IMAGEM)
}

// "Capítulo pronto" é só um aceno na tela: não trava nada, e cai sozinho quando o capítulo muda.
const assinaturaDoCapitulo = (c) => sha(JSON.stringify([c.titulo, c.duracao, c.cenas, c.entrada, c.som]))

export async function marcarCapituloPronto(id, formato, video, n, pronto, pasta = PASTA_CANAIS) {
  const cap = (await verRascunho(id, formato, video, pasta)).capitulos.find((c) => c.n === Number(n))
  if (!cap) throw new ErroDeCanal('Capítulo não encontrado.')
  const arquivo = join(dirDe(id, video, pasta), 'prontos.json')
  const prontos = await lerJson(arquivo, {})
  if (pronto) prontos[cap.n] = assinaturaDoCapitulo(cap)
  else delete prontos[cap.n]
  await gravarJson(arquivo, prontos)
  return verRascunho(id, formato, video, pasta)
}

// Vídeo pronto com uma imagem errada: o capítulo abre só para imagem e vídeo, sem mexer na voz. O card sai da Publicação e volta quando o render terminar.
export async function destravarCapitulo(id, formato, video, n, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O vídeo está sendo montado agora: espere terminar.')
  const v = await verVideo(id, formato, video, pasta)
  if (v.passos[v.atual]?.estado === 'rodando') throw new ErroDeCanal('Esse vídeo tem trabalho rodando agora. Espere terminar.')
  await marcarCorrecao(id, video, n, true, pasta)
  if (['render', 'publicacao'].includes(v.passos[v.atual]?.id)) await voltarAoPasso(id, formato, video, 'render', pasta)
  await registrarAtividade(id, formato, video, `Capítulo ${Number(n) + 1} destravado para trocar imagem ou vídeo (a voz continua aprovada)`, 'aviso', pasta)
  return verRascunho(id, formato, video, pasta)
}

// Desistiu da correção: só sem troca pendente.
export async function travarDeNovo(id, formato, video, n, pasta = PASTA_CANAIS) {
  const estado = await verRascunho(id, formato, video, pasta)
  if (estado.gerando) throw new ErroDeCanal('O vídeo está sendo montado agora: espere terminar.')
  if (estado.editados.includes(Number(n))) throw new ErroDeCanal('Há troca que ainda não está no vídeo: renderize (ou desfaça) antes de travar.')
  await marcarCorrecao(id, video, n, false, pasta)
  await registrarAtividade(id, formato, video, `Capítulo ${Number(n) + 1} travado de novo, sem mudança`, 'info', pasta)
  await seguirSozinho(id, formato, video, pasta)
  return verRascunho(id, formato, video, pasta)
}

// Andamento do render de cada capítulo, para a barra dele na tela: chave do vídeo -> { n: { etapa, pct, feito } }.
const rendersPorCapitulo = new Map()

async function produzir({ id, formato, video, pasta, dir, refazer, tudo, semClaude = false, chave }) {
  let marca = ''
  // Tudo que demora aparece na tela Fila: a montagem (Diretor, identidade, junção) como tarefa em paralelo; o render entra na fila única por conta própria.
  const tarefa = acompanhar({ nome: `Montagem do vídeo: ${video}`, canal: id, tipo: 'rascunho' })
  let erroFinal = ''
  // Com a voz gravada no vídeo, o render acontece no passo em que ele está, não no Rascunho.
  const v = await verVideo(id, formato, video, pasta).catch(() => null)
  const passoAgora = ['gravacao', 'ressincronizacao'].includes(v?.passos[v.atual]?.id) ? v.passos[v.atual].id : 'rascunho'
  const marcar = (texto) => { if (marca) limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, passoAgora, texto) }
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
    const config = estiloDoVideo(canal, formato)
    const letra = acharFonte(config.fonte, config.familia)
    if (!letra.arquivo) throw new Error('Não achei o arquivo da fonte do canal ([video] fonte no canal.toml).')
    const fps = config.fps ?? 60
    await andar('preparando', 'Preparando o material do vídeo')
    const modelos = await modelosDoFormato(canal, formato, pasta)
    const { midias, modelos3d, esferas, cameras, versaoCapa, nomesDaCapa } = await prepararMaterial(id, video, pasta, dir, direcao, modelos)
    await regenerarRegistro(id, pasta)
    const pub = join(dir, 'public')
    const dirRelBase = relativo(dir)
    const contexto = semClaude ? '' : await contextoDaEdicao(canal, formato, pasta)

    // 1. identidade do vídeo
    let identidade = await lerJson(join(dir, 'identidade.json'), null)
    if (!identidade && semClaude) throw new Error('Este vídeo ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.')
    if (!identidade || (tudo && !semClaude)) {
      await andar('identidade', 'O Diretor está definindo a identidade do vídeo')
      if (letra.neutra) await registrarAtividade(id, formato, video, `${config.fonte ? `Não achei a fonte do canal (${config.fonte})` : 'O canal não declara fonte ([video] no canal.toml)'}: o vídeo usa ${letra.familia}`, 'aviso', pasta)
      identidade = await fazerIdentidade({ video, canal, config, direcao, pecas: await pecasParaODiretor(id, formato, pasta), historicoTexto: await resumoDoHistorico(id, formato, pasta), contexto, aoEsperar: (volta) => andar('identidade', `Cota do Claude esgotada: retomo sozinho às ${volta}`) })
      await gravarJson(join(dir, 'identidade.json'), identidade)
    }
    // Vídeo montado com outra letra segue com ela até o Diretor refazer a identidade: trocar só o arquivo misturaria duas letras no mesmo vídeo.
    const arqLetra = join(pub, 'fonts', 'fonte.ttf')
    if (identidade.fonte.familia === letra.familia || !existsSync(arqLetra)) await copiarSeMudou(letra.arquivo, arqLetra)
    const hIdentidade = sha(JSON.stringify(identidade))

    // 2. um subagente por capítulo, até 5 ao mesmo tempo. A conversa com o Claude (o que demora) roda em paralelo; carimbar peças novas,
    //    regenerar o registro, conferir e compilar são feitos um de cada vez (compartilham a biblioteca e o registro de peças).
    const capitulos = direcao.capitulos
    let feitos = 0
    let renderizados = 0
    // Montagem e render andam juntos: uma barra só, que soma os dois.
    const progresso = () => ({ feitos: feitos + renderizados, total: capitulos.length * 2 })
    const historicoTexto = await resumoDoHistorico(id, formato, pasta)
    let notas = ''
    try { notas = (await readFile(join(dir, 'notas.txt'), 'utf8')).trim() } catch { /* sem pedidos */ }
    // Briefing de produção (destaques por trecho, estilo, evitar): vai junto dos pedidos do Felipe.
    const orientacao = orientacaoDoBriefing(await readFile(join(dirVideo(id, video, pasta), 'roteiro', 'briefing.md'), 'utf8').catch(() => ''))
    notas = [notas, orientacao].filter(Boolean).join('\n\n')
    // Dados reais que o canal declara em [dados] (ver dados.mjs). Falha de busca não derruba a montagem, e eles não entram no hash do capítulo.
    const dados = await prepararDados({
      canal, formato, pasta, dir, capitulos, orientacao,
      perguntar: semClaude ? null : (p) => pedirAoDiretor(p, { tarefa: 'dados', minutos: 8 }),
      registrar: (texto, tipo) => registrarAtividade(id, formato, video, texto, tipo, pasta),
      avisar: (texto) => marcar(texto),
    })
    const fichas = join(dir, 'modelos3d.txt')
    if (modelos.length && !semClaude) await gravarFichas(id, pasta, modelos, fichas)
    const textoModelos = textoDosModelos(modelos, relativo(fichas))
    const opcoesSom = opcoesDeSom(canal, formato)
    const sons = await sonsDoVideo(canal, formato, pasta)
    const buscaSom = buscaDeSomLigada(opcoesSom)
    const buscasDeSom = [] // rodam ao lado da montagem e do render; só a mixagem espera por elas
    if (opcoesSom.ligado && !sons.size && !buscaSom) await registrarAtividade(id, formato, video, 'Este formato tem som ligado, mas o catálogo está vazio e a busca no Freesound não pode rodar (falta a FREESOUND_API_KEY no .env ou ela está desligada no canal.toml): o vídeo sai só com a voz', 'aviso', pasta)
    // O Diretor escreve o caminho da lista; a linha do tempo guarda o arquivo já levado para o vídeo.
    const trazerModelosDaLinha = async (arq) => {
      const linha = await lerJson(arq, null)
      if (!modelos.length || !Array.isArray(linha?.cenas)) return linha
      const nova = { ...linha, cenas: await resolverModelos(linha.cenas, { id, pasta, pub, modelos }) }
      if (JSON.stringify(nova) !== JSON.stringify(linha)) await gravarJson(arq, nova)
      return nova
    }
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
        const r = await aplicarTrocas(c, dirCap, midias, modelos3d)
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
      if (semClaude && !ajuste) throw new Error(`O capítulo "${c.titulo}" ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.`)
      const linhaAnterior = temLinha ? await readFile(join(dirCap, 'linha.json'), 'utf8') : null
      const somAnterior = await lerSom(dir, c.n)
      await andar('capitulos', `O Diretor está montando os capítulos (${feitos}/${capitulos.length}): ${c.titulo}`, progresso())
      await mkdir(dirCap, { recursive: true })
      const noVideo = (t) => (t.situacao === 'modelo3d' ? modelos3d[t.modelo?.arquivo] : undefined)
      const trechos = c.takes.map((t) => ({
        id: t.id, inicio: t.inicio, fim: t.fim, texto: t.texto, palavras: [t.a, t.b], personagem: t.personagem, intencao: t.intencao, situacao: t.situacao,
        midia: t.item && midias[t.item] ? { ...midias[t.item], ...(t.videoInicio != null && { inicio: t.videoInicio, momento: t.videoTrecho }) } : null,
        ...(noVideo(t) && { modelo: { nome: t.modelo.nome, arquivo: noVideo(t) }, observacao: `Trecho em 3D: mostre o modelo com a peça "${PECA_3D}" ou com uma peça sua que use o Cena3D.` }),
        ...(t.item || noVideo(t) ? {} : { observacao: `Sem imagem/vídeo no acervo${t.personagem ? ` (${t.personagem})` : ''}: use a peça "sem-imagem" com o campo nome "${t.personagem ?? ''}".` }),
      }))
      // Falhou: a montagem que existia volta ao lugar. Ela só segue para o vídeo se ainda tem a duração da voz de agora.
      const voltarAoQueHavia = async (motivo) => {
        if (linhaAnterior == null) { await rm(join(dirCap, 'linha.json'), { force: true }); return false }
        await writeFile(join(dirCap, 'linha.json'), linhaAnterior)
        if (somAnterior) await gravarSom(dir, c.n, somAnterior)
        else await rm(arquivoDoSom(dir, c.n), { force: true })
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
        await aplicarTrocas(c, dirCap, midias, modelos3d)
        if (!ajuste.mudou) {
          await gravarMeta()
          await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": tempos ajustados à voz nova, montagem mantida, sem o Claude`, 'info', pasta)
          feitos++
          return
        }
        await andar('capitulos', `O Diretor está ajustando só a parte alterada: ${c.titulo}`, progresso())
      }
      const sufixo = `${pasta}/${id}/-c${nome2(posicao)}`
      const folhas = ajuste ? '' : textoDasFolhas(`${dirRelBase}/cap-${nome2(c.n)}`, await folhasDeContato(pub, trechos.map((t) => t.midia?.arquivo), dirCap).catch(() => []))
      const desde = Date.now()
      let erro = ''
      let linha = null
      // Montagem que só tem texto cortado já serve: se a correção falhar, é ela que segue para o render, com aviso.
      let servia = null
      const voltarAQueServia = async () => {
        await servia.restaurar()
        emObra.delete(sufixo)
        await umDeCada(() => regenerarRegistro(id, pasta))
        linha = servia.linha
      }
      // O que há de errado no som.json entregue ('' = nada). `exigir`: a montagem nova precisa trazer o arquivo, mesmo vazio.
      const conferirSomDoCapitulo = async (linha, exigir) => {
        if ((!sons.size && !buscaSom) || !Array.isArray(linha?.cenas)) return ''
        const som = await lerSom(dir, c.n)
        if (!som) return exigir ? 'Falta o som.json do capítulo, ou ele não é um JSON válido.' : ''
        const { erros } = conferirSom(som, { ...linha, duracao: linha.duracao ?? c.duracao }, sons, opcoesSom, { soTocar: !!ajuste })
        return erros.length ? `Erros no som.json (corrija só ele):\n${erros.join('\n')}` : ''
      }
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        if (tentativa === 0 && !ajuste) for (const a of ['linha.json', 'som.json']) await rm(join(dirCap, a), { force: true }) // nas seguintes, ele corrige a que gravou
        try {
          emObra.set(sufixo, desde)
          const comum = { id, formato, video, posicao, capitulo: { titulo, duracao: c.duracao }, trechos, pecas: await pecasParaODiretor(id, formato, pasta), dirRel: `${dirRelBase}/cap-${nome2(c.n)}`, erro, dados: textoDosDados(dados, c.n), modelos: textoModelos, sons: textoDosSons(sons, opcoesSom, { duracao: c.duracao, dirRel: `${dirRelBase}/cap-${nome2(c.n)}`, ajuste: !!ajuste, busca: buscaSom }) }
          const prompt = ajuste
            ? promptDoAjuste({ ...comum, ...parteAlterada(guardado.palavras, palavras), afetadas: ajuste.afetadas })
            : promptDoCapitulo({ ...comum, folhas, canal, esfera: esferas[c.n] ?? null, camera: cameras[c.n] ?? null, total: capitulos.length, notas, identidade, historicoTexto })
          await pedirAoDiretor(ajuste ? prompt : async () => prompt + avisoDeRetomada(await sobrasDoCorte(dirPecas(id, pasta), `-c${nome2(posicao)}`), `${dirRelBase}/cap-${nome2(c.n)}`), { tarefa: ajuste ? 'ajuste-capitulo' : 'capitulo', contexto, escrever: [`canais/${id}/src/pecas`, `${dirRelBase}/cap-${nome2(c.n)}`], aoEsperar: (volta) => andar('capitulos', `Cota do Claude esgotada: retomo sozinho às ${volta}`, progresso()) })
        } catch (e) {
          if (servia) { await voltarAQueServia(); break }
          if (await voltarAoQueHavia(`o Diretor não pôde rodar (${String(e.message).split('\n')[0].slice(0, 140)})`)) return
          throw e
        }
        const { problemas, compilacao } = await umDeCada(async () => {
          emObra.delete(sufixo)
          await carimbarNovas(id, formato, video, pasta)
          const pecas = await regenerarRegistro(id, pasta)
          linha = await trazerModelosDaLinha(join(dirCap, 'linha.json'))
          // No ajuste, as cenas que já estavam lá ficam como estão, mesmo com peça reprovada depois.
          const podem = new Set([...(await pecasParaODiretor(id, formato, pasta)).map((p) => p.id), ...(ajuste?.linha.cenas ?? []).map((x) => x.peca)])
          const vetadas = new Set(pecas.map((p) => p.id).filter((p) => !podem.has(p)))
          const problemas = [...validarLinha(linha, { capitulo: { duracao: c.duracao }, vetadas, pecasIds: new Set(['sem-imagem', 'imagem', 'video', ...(modelos.length ? [PECA_3D] : []), ...pecas.map((p) => p.id)]), pub, inicios: ajuste ? [] : trechos.map((t) => t.inicio) }), ...conferirDados(linha, pub), ...conferirModelos(linha, pub)]
          return { problemas, compilacao: problemas.length ? null : await compilar(id, pasta) }
        })
        erro = problemas.join('\n') || (compilacao ? `Erro de compilação:\n${compilacao}` : '')
        // Som errado volta ao Diretor junto do resto, mas nunca reprova a montagem: o que sobrar sai do som.json no fim.
        const erroDoSom = await conferirSomDoCapitulo(linha, !ajuste)
        if (erro && erroDoSom) erro += `\n\n${erroDoSom}`
        if (!erro) {
          if (tentativa === 2) break // o que sobrar de texto cortado vira aviso no render
          await andar('capitulos', `Conferindo se algum texto sai cortado: ${c.titulo}`, progresso())
          const { cortes } = await comTarefa({ nome: `Conferência de texto: ${c.titulo}`, canal: id, tipo: 'conferencia' }, (t) => conferirTextos(id, pasta, dir, c.n, linha, identidade, fps, t.etapa))
          // No ajuste, ele só responde pelas cenas em que pode mexer; corte antigo nas outras vira aviso no render.
          const dele = cortes.filter((x) => !ajuste || ajuste.afetadas.includes(x.cena) || !ajuste.linha.cenas.some((y) => y.id === x.cena))
          if (!dele.length && !erroDoSom) break
          erro = [dele.length && erroDosCortes(dele, fps), erroDoSom].filter(Boolean).join('\n\n')
          servia = { linha, restaurar: await fotografarMontagem(id, pasta, dirCap, linha, `-c${nome2(posicao)}`) }
          await andar('capitulos', `O Diretor está corrigindo ${[dele.length && `${dele.length} texto(s) cortado(s)`, erroDoSom && 'os sons'].filter(Boolean).join(' e ')}: ${c.titulo}`, progresso())
        } else if (servia && tentativa === 2) { await voltarAQueServia(); break }
        // Peça com erro volta a ficar fora do registro até ser corrigida: o render de outro capítulo não pode tropeçar nela.
        emObra.set(sufixo, desde)
        await umDeCada(() => regenerarRegistro(id, pasta))
        if (tentativa === 2 && (await voltarAoQueHavia(`a montagem nova não passou na conferência (${resumoDoErro(erro).slice(0, 140)})`))) return
        if (tentativa === 2) throw new Error(`O capítulo "${c.titulo}" não passou na conferência: ${resumoDoErro(erro)}`)
      }
      linha = { titulo: nomeDoCapitulo(c.titulo, nomesDaCapa), duracao: c.duracao, ...linha }
      await gravarJson(join(dirCap, 'linha.json'), linha)
      await ancorarArquivo(id, video, pasta, c.n)
      const somEntregue = await lerSom(dir, c.n)
      const faltam = buscaSom && somEntregue ? await sonsQueFaltam(dir, c.n) : []
      if ((sons.size || buscaSom) && somEntregue) {
        const { erros, limpo } = conferirSom(somEntregue, await lerJson(join(dirCap, 'linha.json'), linha), sons, opcoesSom, { soTocar: !!ajuste })
        if (erros.length) {
          await gravarSom(dir, c.n, limpo)
          await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": som que não passou na conferência ficou de fora: ${erros.join(' ').slice(0, 400)}`, 'aviso', pasta)
        }
      } else if ((sons.size || buscaSom) && !ajuste) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": o Diretor não entregou os sons; o capítulo sai só com a voz`, 'aviso', pasta)
      await registrarEntrega(dir, c.n, await lerJson(join(dirCap, 'linha.json'), linha), linhaAnterior && JSON.parse(linhaAnterior), { som: await lerSom(dir, c.n), somDeixado: somAnterior })
      if (faltam.length) buscasDeSom.push((async () => {
        const { novos, avisos } = await trazerSonsQueFaltam({ canal, formato, dir, n: c.n, linha: await lerJson(join(dirCap, 'linha.json'), linha), pedidos: faltam, limite: limiteDeEfeitos(c.duracao, opcoesSom), pasta })
        for (const s of novos) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": som "${s.nome || s.id}" ${s.aConfirmar ? 'veio do Freesound; confirme ou descarte no Storyboard' : 'veio do acervo'}`, 'info', pasta)
        for (const a of avisos) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${a}`, 'aviso', pasta)
        if (novos.length) await completarEntrega(dir, c.n, await lerSom(dir, c.n))
      })().catch((e) => console.error(`busca de som: ${e.message}`)))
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
    // Numa correção, os capítulos que seguem travados não são refeitos, mesmo que o código de uma peça tenha mudado desde então.
    const fechados = (await capitulosEmCorrecao(id, video, pasta)).size ? await capitulosTravados(id, video, pasta) : new Set()
    const doCapitulo = {}
    rendersPorCapitulo.set(chave, doCapitulo)
    await mkdir(join(pub, 'transicao'), { recursive: true })
    // O render anda junto com a montagem: cada capítulo entra na fila assim que o Diretor o entrega.
    try {
    for (const [pos, c] of capitulos.entries()) {
      await prontos[pos].promessa
      const dirCap = join(dir, `cap-${nome2(c.n)}`)
      let linha = await lerJson(join(dirCap, 'linha.json'), null)
      if (linha) {
        const animada = await animarGifs(linha, pub, async (item) => (await caminhoDoItem(id, item, 'arquivo', pasta))?.caminho)
        if (JSON.stringify(animada) !== JSON.stringify(linha)) await gravarJson(join(dirCap, 'linha.json'), (linha = animada))
      }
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
      if (fechados.has(c.n) && existsSync(saida)) { if (usaFim && !existsSync(arqFim)) await guardarFim(); doCapitulo[c.n] = { feito: true }; renderizados++; continue }
      if (blocos[c.n] === (await hash()) && existsSync(saida)) { if (!usaFim || !existsSync(arqFim)) await guardarFim(); await guardarLinha(); doCapitulo[c.n] = { feito: true }; renderizados++; continue }
      doCapitulo[c.n] = { etapa: 'Esperando a vez de renderizar', pct: 0 }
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
            // Texto cortado não segura o render: o Diretor já teve a vez dele na montagem, e a edição à mão só avisa.
            if (refazer.length) {
              doCapitulo[c.n] = { etapa: 'Conferindo texto cortado', pct: 3 }
              fila.etapa(`Capítulo "${c.titulo}": conferindo texto cortado`, null)
              const { cortes, falha } = await conferirTextos(id, pasta, dir, c.n, linha, identidade, fps, (t) => fila.etapa(`Capítulo "${c.titulo}": conferindo texto cortado (${t})`, null))
              const novos = cortes.filter((x) => x.novo)
              if (novos.length) { await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": texto cortado na tela: ${avisoDosCortes(novos)}`, 'aviso', pasta); await marcarAvisados(dirCap) }
              if (falha) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": não deu para conferir texto cortado (${falha}); o render segue`, 'aviso', pasta)
            }
            // Cena 3D guarda as texturas na placa em cada aba do render: pede mais folga e usa menos abas.
            const tem3D = (p) => cenasDoPedaco(linha, p, fps).some((x) => modelosDaCena(x).length)
            if (refazer.length) await esperarMemoria((texto) => fila.etapa(texto, null), refazer.some(tem3D) ? { ramMaxima: 88, placaMinimaMB: 2500 } : {})
            for (const [k, p] of refazer.entries()) {
              doCapitulo[c.n] = { etapa: `Renderizando: trecho ${k + 1} de ${refazer.length}`, pct: 5 + Math.round((k / refazer.length) * 90) }
              fila.etapa(`Capítulo "${c.titulo}": trecho ${k + 1}/${refazer.length} (${((p.ate - p.de + 1) / fps).toFixed(1)} s)`, Math.round((k / refazer.length) * 100))
              await andar('renderizando', `Renderizando o capítulo "${c.titulo}": só o que mudou (trecho ${k + 1}/${refazer.length}, ${chaves.length - refazer.length} prontos)`, progresso())
              await rm(p.arq, { force: true })
              const prontas = await clipesDasCenas(id, pasta, pub, cenasDoPedaco(linha, p, fps), identidade, fps, (nome, motor) => fila.etapa(`Capítulo "${c.titulo}": cena ${motor === 'direto' ? 'em canvas' : 'HyperFrames'} ${nome}`, null))
              const doPedaco = { ...props, capitulo: { ...linha, cenas: linha.cenas.map((x) => prontas.get(x.id) ?? x) } }
              await renderBloco({ canal: join(pasta, id), composicao: 'Capitulo', de: p.de, ate: p.ate, saida: p.arq, props: doPedaco, publico: pub, assinatura: p.pecas, ...(tem3D(p) && { concorrencia: 2 }) })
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
          linha = (await trazerModelosDaLinha(join(dirCap, 'linha.json'))) ?? linha
        }
      }
      blocos[c.n] = await hash()
      await guardarFim()
      await gravarJson(join(dir, 'blocos', 'blocos.json'), blocos)
      await guardarLinha()
      doCapitulo[c.n] = { feito: true }
      renderizados++
    }
    } finally {
      // Render que falhou não larga o Claude trabalhando solto.
      falhaDoDiretor = falhaDoDiretor ?? (renderizados < capitulos.length ? new Error('o render parou') : null)
      await diretores
    }

    await andar('juntando', 'Juntando os capítulos e a voz')
    // O encerramento do canal só entra na versão final: com o áudio de todos os capítulos aprovado.
    let fim = null
    if (await gravacaoAprovada(id, video, pasta)) {
      marcar('Preparando o encerramento do canal')
      fim = await prepararEncerramento(canal, formato, join(dir, 'blocos'), pasta)
    }
    const bruto = join(dir, 'sem-audio.mp4')
    await juntar(fim ? [...arquivosDosBlocos, fim.bloco] : arquivosDosBlocos, bruto)
    const audios = []
    for (const c of capitulos) audios.push(await caminhoDoAudio(id, video, c.n, pasta))
    if (audios.some((a) => !a)) throw new Error('Falta o áudio da voz de algum capítulo.')
    if (buscasDeSom.length) {
      marcar('Esperando os sons que faltavam')
      let relogio
      await Promise.race([Promise.all(buscasDeSom), new Promise((r) => { relogio = setTimeout(r, 3 * 60_000) })]) // o que atrasar entra no próximo render
      clearTimeout(relogio)
      for (const [k, s] of await sonsDoVideo(canal, formato, pasta)) sons.set(k, s)
    }
    // Digitação e embaralhamento na tela levam o som deles, também sem o Claude.
    if (opcoesSom.ligado) await ligarSonsDosEfeitos({ id, formato, video, canal, pasta, dir, capitulos, sons }).catch((e) => registrarAtividade(id, formato, video, `Não consegui ligar os sons dos efeitos: ${e.message.slice(0, 200)}`, 'aviso', pasta))
    // Efeitos e música por cima da voz, sem recodificar a imagem. Som nunca segura o vídeo: falhou, sai só com a voz e com aviso.
    const somDosCapitulos = await Promise.all(capitulos.map(async (c, i) => ({ n: c.n, titulo: c.titulo, voz: audios[i], som: await lerSom(dir, c.n), linha: await lerJson(join(dir, `cap-${nome2(c.n)}`, 'linha.json'), null) })))
    // Para o som, o encerramento é mais um trecho no fim, com o áudio dele.
    const trechos = fim ? [...somDosCapitulos, { n: 'fim', titulo: 'Encerramento', voz: fim.audio, som: null, linha: { duracao: await duracaoDaImagem(fim.bloco), cenas: [] }, fim: true }] : somDosCapitulos
    let mixagem = { feita: false, usados: new Map() }
    if (sons.size && somDosCapitulos.some((c) => c.som)) {
      for (let tentativa = 1; ; tentativa++) {
        try {
          mixagem = await misturarVideo({ canal, pasta, sons, capitulos: trechos, video: bruto, saida: join(dir, 'rascunho.mp4'), fps, musica: opcoesSom.musica, aoAndar: (texto) => { marcar(texto); tarefa.etapa(texto) } })
          for (const texto of new Set(mixagem.avisos.map((a) => a.texto))) await registrarAtividade(id, formato, video, texto, 'aviso', pasta)
          break
        } catch (e) {
          if (tentativa < 2) continue
          await registrarAtividade(id, formato, video, `Não consegui misturar os sons (${e.message.slice(0, 200)}): o vídeo saiu só com a voz. Renderizar de novo tenta outra vez`, 'aviso', pasta)
          break
        }
      }
    }
    if (!mixagem.feita) mixagem.volume = await porSoAVoz({ capitulos: trechos, video: bruto, saida: join(dir, 'rascunho.mp4'), fps, aoAndar: (texto) => { marcar(texto); tarefa.etapa(texto) } })
    await anotarVolume(dir, mixagem.volume)
    await anotarEncerramento(dir, fim)
    if (fim) await registrarAtividade(id, formato, video, 'Encerramento do canal incluído no fim do vídeo', 'ok', pasta)
    await rm(bruto, { force: true })
    for (const c of somDosCapitulos) await guardarSomRenderizado(dir, c.n, c.som, sons, mixagem.usados.get(c.n))

    const linhas = await Promise.all(capitulos.map((c) => lerJson(join(dir, `cap-${nome2(c.n)}`, 'linha.json'), { cenas: [] })))
    await registrarHistorico(id, formato, video, linhas.flatMap((l) => [...l.cenas].sort((a, b) => a.inicio - b.inicio).map((x) => x.peca)), pasta)
    await gravarJson(join(dir, 'editados.json'), [])
    await gravarJson(join(dir, 'alteracoes.json'), [])
    // Versão do rascunho: cada vez que um vídeo novo sai (v1 = o do sistema; as seguintes vêm de montar ou renderizar de novo).
    const nv = ((await lerJson(join(dir, 'versao.json'), { n: 0 })).n ?? 0) + 1
    await gravarJson(join(dir, 'versao.json'), { n: nv, em: new Date().toISOString() })
    await gravarEstado(dir, { etapa: 'pronta', mensagem: '', erro: '', feitos: capitulos.length, total: capitulos.length })
    await travarRenderizados(id, video, pasta, { depoisDoRender: true })
    const novas = (await lerPecas(id, pasta)).filter((p) => p.origem?.video === video && p.estado !== 'reprovada').length
    await registrarAtividade(id, formato, video, `Rascunho v${nv} pronto: ${capitulos.length} ${capitulos.length === 1 ? 'capítulo' : 'capítulos'} em 1080p${textoDoVolume(mixagem.volume)}${novas ? `, ${novas} peça(s) nova(s) criada(s) pelo Diretor` : ''}`, 'ok', pasta)
  } catch (e) {
    erroFinal = e.message
    await gravarEstado(dir, { etapa: 'erro', erro: e.message, mensagem: '' })
    await registrarAtividade(id, formato, video, `Rascunho falhou: ${e.message}`, 'erro', pasta)
  } finally {
    tarefa.fim(erroFinal)
    if (marca) limparRodando(id, video, marca)
    rendersPorCapitulo.delete(chave)
    rodandoAgora.delete(chave)
  }
  await seguirSozinho(id, formato, video, pasta)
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

// Voz nova com o mesmo texto: recalcula os segundos do capítulo inteiro a partir de onde cada palavra caiu (cenas, campos de tempo, o que o
// Desfazer guarda e a foto do que está no vídeo). `velho` é o alinhamento da voz anterior. Os sons se prendem à cena e vão junto.
async function aplicarNovaVoz(id, video, n, velho, { hash, palavras, duracao }, pasta) {
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(n)}`, 'linha.json')
  await gravarJson(arq, reancorar(await lerJson(arq, null), palavras, duracao))
  const foto = join(dir, 'renderizado', `cap-${nome2(n)}.json`)
  const noVideo = await lerJson(foto, null)
  // Refeito depois de uma queda no meio: a foto que já está nos tempos novos não é mexida duas vezes (as âncoras dela é que valem).
  if (noVideo?.cenas) await gravarJson(foto, reancorar(noVideo.ancoras ? noVideo : ancorar(noVideo, velho.palavras), palavras, duracao))
  const alteracoes = await lerJson(join(dir, 'alteracoes.json'), [])
  if (alteracoes.some((a) => a.cap === n)) await gravarJson(join(dir, 'alteracoes.json'), levarAlteracoes(alteracoes, n, hash, velho.palavras, velho.duracao, palavras, duracao))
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
  if (tipo === 'modelo3d') return { ...resto, peca: PECA_3D, props: { modelo: arquivo, luz: 'claro', palavra: '', azimuteDe: 60, azimuteAte: 30, elevacaoDe: 10, elevacaoAte: 7, aproximacaoDe: 1, aproximacaoAte: 1.15 } }
  return { ...resto, peca: 'sem-imagem', props: { nome } }
}

// Troca o tipo da cena: sem imagem, imagem simples ou vídeo simples (peças base). A cena perde o layout próprio; início, fim e camada ficam.
export async function converterCena(id, formato, video, capitulo, cenaId, { para, item, nome }, pasta = PASTA_CANAIS) {
  await exigirImagemSolta(id, video, capitulo, pasta)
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
  await exigirImagemSolta(id, video, capitulo, pasta)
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
  if (await emCorrecao(id, video, capitulo, pasta)) {
    const deEnquadre = (campo) => CAMPOS_DE_ENQUADRE.has(comum[campo] ?? campo) || !!CAMPOS_DE_ENQUADRE_TEXTO[comum[campo] ?? campo]
    const outroTempo = ['inicio', 'fim'].some((k) => mudanca[k] !== undefined && Number(mudanca[k]) !== cena[k])
    if (outroTempo || mudanca.modelos || !Object.keys(mudanca.props ?? {}).every(deEnquadre)) throw new ErroDeCanal(SO_IMAGEM)
  }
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
  // Instante em que cada vídeo começa, escolhido no player. Guardado pelo arquivo (vale para qualquer peça) e, quando a peça tem o campo
  // próprio, nele também (há peça que sincroniza desenho por ele).
  for (const [campo, segundos] of Object.entries(mudanca.inicios ?? {})) {
    const arquivo = cena.props[campo]
    if (typeof arquivo !== 'string' || !arquivo.startsWith('vid/') || !MIDIA.test(arquivo)) throw new ErroDeCanal(`O campo "${campo}" não é um vídeo.`)
    if (typeof segundos !== 'number' || !Number.isFinite(segundos) || segundos < 0 || segundos > 86_400) throw new ErroDeCanal('Instante do vídeo inválido.')
    cena.inicios = { ...cena.inicios, [arquivo]: Math.round(segundos * 1000) / 1000 }
    const proprio = `${campo === 'midia' ? 'video' : campo}Inicio`
    if (proprio === 'videoInicio' || proprio in cena.props) cena.props[proprio] = cena.inicios[arquivo]
  }
  // Corte no vídeo: pedaços tocados em sequência, também guardados pelo arquivo. Menos de dois = sem corte (vale o início).
  for (const [campo, lista] of Object.entries(mudanca.trechos ?? {})) {
    const arquivo = cena.props[campo]
    if (typeof arquivo !== 'string' || !arquivo.startsWith('vid/') || !MIDIA.test(arquivo)) throw new ErroDeCanal(`O campo "${campo}" não é um vídeo.`)
    const serve = (t) => Number.isFinite(t?.de) && Number.isFinite(t?.ate) && t.de >= 0 && t.ate - t.de >= 0.05 && t.ate <= 86_400
    if (!Array.isArray(lista) || lista.length > 12 || !lista.every(serve)) throw new ErroDeCanal('Trecho do vídeo inválido: cada um precisa terminar depois de começar (no máximo 12).')
    const ms = (s) => Math.round(s * 1000) / 1000
    const todos = { ...cena.trechos }
    if (lista.length > 1) todos[arquivo] = lista.map((t) => ({ de: ms(t.de), ate: ms(t.ate) }))
    else delete todos[arquivo]
    if (Object.keys(todos).length) cena.trechos = todos
    else delete cena.trechos
  }
  // Câmera 3D ajustada à mão (somada à da peça). Tudo no zero = volta à câmera da peça.
  if (mudanca.camera3d !== undefined) {
    const LIMITES = { giro: [-360, 360, 0], altura: [-90, 90, 0], zoom: [0.2, 5, 1], x: [-1, 1, 0], y: [-1, 1, 0] }
    const ajuste = {}
    for (const [k, [min, max, neutro]] of Object.entries(LIMITES)) {
      const v = mudanca.camera3d?.[k] ?? neutro
      if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new ErroDeCanal(`Ajuste de câmera inválido: "${k}" vai de ${min} a ${max}.`)
      if (v !== neutro) ajuste[k] = v
    }
    if (Object.keys(ajuste).length) cena.camera3d = ajuste
    else delete cena.camera3d
  }
  if (mudanca.modelos || modelosDaCena(cenaAntes).length) {
    const modelos = await modelosDoFormato(await ler(id, pasta), formato, pasta)
    const campos = (await camposDeModelo(id, pasta, [{ id: cena.peca }]))[cena.peca] ?? []
    for (const [campo, arquivo] of Object.entries(mudanca.modelos ?? {})) {
      if (!campos.includes(campo)) throw new ErroDeCanal(`O campo "${campo}" não é um modelo 3D.`)
      const modelo = modelos.find((m) => m.arquivo === arquivo)
      if (arquivo && !modelo) throw new ErroDeCanal('Esse modelo 3D não está na lista do canal.')
      cena.props[campo] = modelo ? await trazerModelo({ id, pasta, pub: join(dir, 'public'), modelo }) : ''
    }
    const [falta] = conferirModelos({ cenas: [cena] }, join(dir, 'public'))
    if (falta) throw new ErroDeCanal(falta)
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
  const campos = [...Object.keys(mudanca.props ?? {}), ...Object.keys(mudanca.midia ?? {}), ...Object.keys(mudanca.modelos ?? {}), ...(mudanca.camera3d !== undefined ? ['câmera 3D'] : []), ...(Object.values(mudanca.trechos ?? {}).some((l) => l.length > 1) ? ['corte do vídeo'] : Object.keys(mudanca.inicios ?? {}).length ? ['início do vídeo'] : []), ...(mudanca.inicio !== undefined || mudanca.fim !== undefined ? ['tempos'] : [])]
  await registrarAlteracao(dir, capitulo, `Cena ${mmss(cena.inicio)} (${cena.peca}): ${campos.join(', ') || 'ajuste'}`, { ja, tipo: 'cena', cenaId, antes: cenaAntes, ...(vizinhas.length && { vizinhas }) })
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: cena "${cena.peca}" editada à mão${vizinhas.length ? ' (as cenas vizinhas acompanharam o novo tempo)' : ''}`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// entrada: { tipo: 'deslizar'|'fusao', de, duracao } ou null para corte seco.
export async function editarEntrada(id, formato, video, capitulo, entrada, pasta = PASTA_CANAIS) {
  await exigirSolto(id, video, capitulo, pasta)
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

export async function ligarSonsDosEfeitos({ id, formato, video, canal, pasta = PASTA_CANAIS, dir, capitulos, sons }) {
  const linhas = await Promise.all(capitulos.map(async (c) => ({ n: c.n, linha: await lerJson(join(dir, `cap-${nome2(c.n)}`, 'linha.json'), null) })))
  const declaracoes = new Map()
  for (const { linha } of linhas) for (const c of linha?.cenas ?? []) {
    if (!declaracoes.has(c.peca)) declaracoes.set(c.peca, (await lerJson(join(dirPecas(id, pasta), c.peca, 'peca.json'), {})).somDoEfeito ?? [])
  }
  const tipos = [...new Set([...declaracoes.values()].flat().map((d) => d.tipo))]
  const { escolhidos, avisos } = await sonsDosEfeitos(canal, formato, tipos, pasta)
  for (const a of avisos) await registrarAtividade(id, formato, video, a, 'aviso', pasta)
  for (const { n, linha } of linhas) {
    if (!linha) continue
    const antes = await lerSom(dir, n)
    const novo = ligarEfeitos(antes, linha, declaracoes, escolhidos)
    if (antes ? JSON.stringify(antes) !== JSON.stringify(novo) : novo.efeitos.length) await gravarSom(dir, n, novo)
  }
  if (tipos.length) for (const [k, s] of await sonsDoVideo(canal, formato, pasta)) sons.set(k, s)
}

// Sons do capítulo (ouvir, trocar, volume, tirar): recebe o som.json inteiro, sem o Claude. Entra no vídeo no próximo render, que só mistura o som.
export async function editarSom(id, formato, video, capitulo, som, pasta = PASTA_CANAIS) {
  await exigirSolto(id, video, capitulo, pasta)
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar.')
  const dir = dirDe(id, video, pasta)
  const linha = await lerJson(join(dir, `cap-${nome2(capitulo)}`, 'linha.json'), null)
  if (!linha) throw new ErroDeCanal('Esse capítulo ainda não foi montado.')
  const canal = await ler(id, pasta)
  if (!opcoesDeSom(canal, formato).ligado) throw new ErroDeCanal('Este formato não tem som ligado ([som] no canal.toml).')
  const novo = arrumarSom(som)
  // Item que já estava lá e ficou solto (a cena mudou) não impede mexer nos outros: o mixador o pula com aviso.
  const anterior = await lerSom(dir, capitulo)
  const jaEstava = new Set([...(anterior?.efeitos ?? []), ...(anterior?.musica ?? [])].map((x) => JSON.stringify(x)))
  // Som de efeito que ele tirou não volta sozinho no próximo render.
  const chaveDe = (e) => `${e.cena}/${e.efeito}`
  const ficaram = new Set(novo.efeitos.filter((e) => e.efeito).map(chaveDe))
  const recusados = [...new Set([...(anterior?.recusados ?? []), ...(anterior?.efeitos ?? []).filter((e) => e.efeito).map(chaveDe)])].filter((k) => !ficaram.has(k))
  if (recusados.length) novo.recusados = recusados
  const sons = await sonsDoVideo(canal, formato, pasta)
  for (const [tipo, lista] of [['efeito', novo.efeitos], ['musica', novo.musica]]) for (const x of lista) {
    const erro = jaEstava.has(JSON.stringify(x)) ? '' : erroDoItem(tipo, x, linha, sons)
    if (erro) throw new ErroDeCanal(`Não dá para usar esse som: ${erro}.`)
  }
  await gravarSom(dir, capitulo, novo)
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: sons editados à mão`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// Som da internet que não serviu: sai do catálogo, do acervo e dos vídeos do formato.
export const descartarSom = (id, formato, som, pasta = PASTA_CANAIS) => descartarDoCatalogo(id, formato, som, { ocupado: (v) => rodandoAgora.has(`${id}/${v}`) }, pasta)
export { buscarSons, caminhoDoSom, confirmarSom, informarLicenca, licencaDoAudio, trazerSom } from './sons.mjs'

// Créditos dos sons que estão no vídeo, com o texto pronto para a descrição (só os CC BY).
export const creditosDoVideo = (id, video, pasta = PASTA_CANAIS) => creditosDosSons(dirDe(id, video, pasta))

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
    if (a.tipo === 'som') {
      if (!(await desfazerSom(dir, a.cap))) throw new ErroDeCanal('Esses sons ainda não estão no vídeo. Use "Renderizar" para misturá-los.')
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
// Pedidos ao Claude: um por vez em cada vídeo, na ordem de chegada. Quem chega com outro trabalho em andamento espera a vez.
const pedidosAtivos = new Set() // `${id}/${video}`: há pedido rodando ou esperando neste vídeo
const filaDosPedidos = new Map() // `${id}/${video}` -> o último que entrou
function naFilaDoVideo(chave, fazer) {
  pedidosAtivos.add(chave)
  const vez = (filaDosPedidos.get(chave) ?? Promise.resolve())
    .then(async () => {
      while (rodandoAgora.has(chave)) await new Promise((r) => setTimeout(r, 500)) // um render em andamento termina antes
      await fazer()
    })
    .catch((e) => console.error(`pedido ${chave}: ${e.message}`))
    .finally(() => {
      if (filaDosPedidos.get(chave) !== vez) return
      filaDosPedidos.delete(chave)
      pedidosAtivos.delete(chave)
    })
  filaDosPedidos.set(chave, vez)
}
const ocupadoParaPedido = (chave) => rodandoAgora.has(chave) || pedidosAtivos.has(chave)
let trancaDePedidos = Promise.resolve() // com a fila, há quem grave pedidos.json enquanto outro pedido roda
const comTrancaDePedidos = (f) => { const r = trancaDePedidos.then(f); trancaDePedidos = r.catch(() => {}); return r }
let trancaDePecas = Promise.resolve()
const comTrancaDePecas = (f) => { const r = trancaDePecas.then(f); trancaDePecas = r.catch(() => {}); return r }
const arqPedidos = (dir) => join(dir, 'pedidos.json')
const jsonDe = (bruto) => { const i = bruto.indexOf('{'); const f = bruto.lastIndexOf('}'); if (i < 0 || f < i) throw new Error('O Claude não devolveu o plano.'); return JSON.parse(bruto.slice(i, f + 1)) }

// Alteração de cena desfeita: o cartão do pedido que a gerou deixa de mostrar "Cena refeita" (o resultado já não está na cena).
const marcarPedidosDesfeitos = (dir, cap, cenaId, removidas) => comTrancaDePedidos(async () => {
  const lista = await lerJson(arqPedidos(dir), [])
  let mudou = false
  for (const p of lista) {
    if (p.estado !== 'feito' || p.cap !== cap || p.cenaId !== cenaId) continue
    if (removidas.some((x) => x.pedidoId === p.id || (!x.pedidoId && x.pedido && p.texto.slice(0, 120) === x.pedido))) { p.estado = 'desfeito'; mudou = true }
  }
  if (mudou) await gravarJson(arqPedidos(dir), lista)
})

// `de`: só muda se o pedido ainda está nesse estado (confere e grava de uma vez); devolve o pedido mudado ou nada.
const mudarPedido = (dir, pid, mudanca, de) => comTrancaDePedidos(async () => {
  const lista = await lerJson(arqPedidos(dir), [])
  const p = lista.find((x) => x.id === pid)
  if (!p || (de && p.estado !== de)) return null
  Object.assign(p, mudanca)
  await gravarJson(arqPedidos(dir), lista.slice(-40))
  return p
})

// Pedido que ficou "em andamento" porque a Oficina foi fechada: vira erro, para o Felipe poder pedir de novo.
async function pedidosDoVideo(id, video, dir) {
  const lista = await comTrancaDePedidos(async () => {
    const lista = await lerJson(arqPedidos(dir), [])
    let mudou = false
    for (const p of lista) {
      if (['na-fila', 'planejando', 'fazendo'].includes(p.estado) && !pedidosAtivos.has(`${id}/${video}`)) { Object.assign(p, { estado: 'erro', erro: 'A Oficina foi fechada no meio do pedido. Peça de novo.' }); mudou = true }
    }
    if (mudou) await gravarJson(arqPedidos(dir), lista)
    return lista
  })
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

function promptDoPlano({ id, video, canal, capitulo, cena, trechos, identidade, pecas, texto, refazer, vizinhas, acervo, modelos = '' }) {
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
${modelos}
Peças disponíveis (código em canais/${id}/src/pecas/<id>/; "imagem", "video" e "sem-imagem" são do sistema):
${resumoDaBiblioteca(pecas, video)}

Você só PLANEJA agora (não escreva nada). Decida:
- "existente": uma peça que já existe (a atual ou outra) atende ao pedido só mudando os campos. Entregue a peça e TODOS os props dela (leia a peça para saber os campos; mantenha caminhos de imagem/vídeo que a cena já usa; tempos de campos "tempo..." são em segundos desde o começo da cena).
- "peca-nova": nenhuma peça existente serve (ex.: o visual pedido não existe). Descreva a peça nova.
Prefira "existente" quando atender de verdade; não force.

VÍDEO: se o pedido quer um vídeo e nenhum item do acervo mostra isso, NÃO deixe a foto antiga nem entregue o campo vazio como se estivesse pronto: preencha "video" com o que procurar (o sistema procura na internet, recorta e põe no campo "campo" da peça). Se o acervo já tem, use o item do acervo e não mande "video".

Responda SOMENTE com JSON válido, em português simples:
{"video":{"busca":"o que o vídeo mostra, específico (quem, o quê, quando)","intencao":"o que a frase quer com ele","campo":"nome do campo de vídeo da peça","personagem":"nome, ou vazio"} (só quando precisar procurar),"abordagem":"existente"|"peca-nova","resumo":"o que vai ser feito, em 1 a 3 frases","peca":"id da peça existente (só em existente)","props":{...só em existente},"nome":"nome legível da peça nova (só em peca-nova)","como":"como a peça nova vai ser: visual, animação, campos editáveis (só em peca-nova)"}`
}

export async function pedirParaCena(id, formato, video, capitulo, cenaId, { texto, refazer = false }, pasta = PASTA_CANAIS, meios = {}) {
  await exigirSolto(id, video, capitulo, pasta)
  const chave = `${id}/${video}`
  texto = refazer ? 'Refazer a cena com outra solução' : String(texto ?? '').trim().slice(0, 700)
  if (!refazer && texto.length < 8) throw new ErroDeCanal('Descreva o pedido com um pouco mais de detalhe.')
  const dir = dirDe(id, video, pasta)
  const linha = await lerJson(join(dir, `cap-${nome2(capitulo)}`, 'linha.json'), null)
  const cena = linha?.cenas?.find((x) => x.id === cenaId)
  if (!cena) throw new ErroDeCanal('Essa cena não existe.')
  const pid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  const espera = ocupadoParaPedido(chave)
  pedidosAtivos.add(chave) // antes de gravar: quem ler agora não o toma por um pedido interrompido
  await comTrancaDePedidos(async () => {
    const lista = await lerJson(arqPedidos(dir), [])
    lista.push({ id: pid, cap: capitulo, cenaId, cenaInicio: cena.inicio, texto, estado: espera ? 'na-fila' : 'planejando', ...(refazer ? { refazer: true } : {}), quando: new Date().toISOString() })
    await gravarJson(arqPedidos(dir), lista.slice(-40))
  })
  const tarefa = acompanhar({ nome: refazer ? `Refazer cena (capítulo ${capitulo + 1})` : `Pedido ao Claude: ${texto.slice(0, 50)}`, canal: id, tipo: 'pedido' })
  if (espera) tarefa.etapa('Esperando a vez neste vídeo')
  naFilaDoVideo(chave, async () => {
    if (espera && !(await mudarPedido(dir, pid, { estado: 'planejando', quando: new Date().toISOString() }, 'na-fila'))) return tarefa.fim('') // tirado da fila
    await planejarPedido({ id, formato, video, pasta, dir, pid, capitulo, cenaId, texto, refazer, meios, tarefa })
  })
  return verRascunho(id, formato, video, pasta)
}

// ---------------------------------------------------------------- correção do chat (vale para o vídeo inteiro)
const arqDaCorrecao = (dir) => join(dir, 'correcao-chat.json')
async function arquivosDasPecas(id, pasta) {
  const mapa = new Map()
  for (const p of await lerPecas(id, pasta)) {
    const arquivos = {}
    for (const e of await readdir(join(dirPecas(id, pasta), p.id), { withFileTypes: true })) if (e.isFile()) arquivos[e.name] = await readFile(join(dirPecas(id, pasta), p.id, e.name), 'utf8')
    mapa.set(p.id, arquivos)
  }
  return mapa
}
const mesmosArquivos = (a, b) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort())
async function regravarPeca(id, pasta, peca, arquivos) {
  const destino = join(dirPecas(id, pasta), peca)
  await mkdir(destino, { recursive: true })
  for (const [nome, texto] of Object.entries(arquivos)) await writeFile(join(destino, nome), texto)
}

const promptDaCorrecao = ({ canal, texto, capitulos, numeros, minhas, erro, sufixo }) => `Você é o Diretor de edição de um vídeo do canal "${canal.nome}". O Felipe pediu, pelo chat, uma correção que vale para o VÍDEO INTEIRO. O manual e as regras do canal (obrigatórias) estão no seu contexto.

PEDIDO: ${texto}

Linhas do tempo, uma por capítulo:
${capitulos.map((c) => `- ${c.rel} (${c.titulo})`).join('\n')}

Quando o pedido citar uma cena por número ("cena 12", "#12"), é este o número que o Felipe vê no Storyboard (capítulo/id da cena):
${[...numeros].map(([chave, n]) => `#${n}=${Number(chave.slice(0, chave.indexOf('-'))) + 1}/${chave.slice(chave.indexOf('-') + 1)}`).join(', ')}

Peças criadas para este vídeo (pode editar o código delas): ${minhas.join(', ') || 'nenhuma'}.
Qualquer outra peça é da biblioteca, usada em outros vídeos: NÃO a edite. Para mudá-la aqui, copie-a para uma peça nova com o id terminado em ${sufixo} e aponte as cenas deste vídeo para a cópia.

Antes de mudar, ache TODAS as ocorrências (Grep nas linhas do tempo e nas peças usadas). Mude só o que o pedido pede; mantenha as cenas, os ids e os tempos, salvo quando o pedido for justamente juntar, separar ou mudar o tempo de uma cena.${erro ? `\n\nATENÇÃO: o que você gravou deu este erro; corrija só ele:\n${erro}` : ''}
Ao terminar, responda em até 3 frases o que mudou e em quais capítulos.`

// Muda a montagem de todos os capítulos soltos. Recusa na hora o que não dá; o trabalho segue em `fim`. Se não passar na conferência, tudo volta.
export async function corrigirVideo(id, formato, video, texto, pasta = PASTA_CANAIS, { etapa = () => {}, perguntar = pedirAoDiretor, compila = compilar } = {}) {
  texto = String(texto ?? '').trim().slice(0, 2000)
  if (texto.length < 8) throw new ErroDeCanal('Descreva a correção com um pouco mais de detalhe.')
  if (await montagemPropria(id, formato, pasta)) throw new ErroDeCanal('Neste formato, peça o ajuste no painel Rascunho.')
  const chave = `${id}/${video}`
  const ocupado = () => { if (rodandoAgora.has(chave) || pedidosAtivos.has(chave)) throw new ErroDeCanal('O vídeo está sendo montado ou renderizado agora. Aplique quando terminar.') }
  ocupado()
  const dir = dirDe(id, video, pasta)
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  const fechados = await comVozFechada(id, video, pasta)
  const capitulos = (direcao?.capitulos ?? []).filter((c) => !fechados.has(c.n) && existsSync(join(dir, `cap-${nome2(c.n)}`, 'linha.json')))
    .map((c) => ({ n: c.n, titulo: c.titulo, duracao: c.duracao, arq: join(dir, `cap-${nome2(c.n)}`, 'linha.json') }))
  if (!capitulos.length) throw new ErroDeCanal('Não há capítulo montado e solto para corrigir.')
  ocupado()
  rodandoAgora.add(chave)

  const fazer = async () => {
    const tarefa = acompanhar({ nome: `Correção no vídeo: ${texto.slice(0, 50)}`, canal: id, tipo: 'pedido' })
    const v = await verVideo(id, formato, video, pasta).catch(() => null)
    const marca = 'O Claude está aplicando a sua correção no vídeo'
    marcarRodando(id, video, v?.passos[v.atual]?.id ?? 'rascunho', marca)
    let falhou = ''
    try {
      const canal = await ler(id, pasta)
      const antes = await Promise.all(capitulos.map((c) => readFile(c.arq, 'utf8')))
      const pecasAntes = await arquivosDasPecas(id, pasta)
      const lidas = await lerPecas(id, pasta)
      const minhas = lidas.filter((p) => p.estado === 'candidata' && p.origem?.video === video).map((p) => p.id)
      const pub = join(dir, 'public')
      const usadas = new Set(antes.flatMap((t) => JSON.parse(t).cenas.map((x) => x.peca)))
      const vetadas = new Set(lidas.filter((p) => p.estado === 'reprovada' && !usadas.has(p.id)).map((p) => p.id))
      // Só o que é deste vídeo pode voltar atrás: outra montagem do canal pode estar mexendo nas dela ao mesmo tempo.
      const sufixo = `-ajuste-${Date.now().toString(36).slice(-4)}`
      // Todos os capítulos entram na conta, inclusive os travados: o número é o do vídeo inteiro.
      const montados = await Promise.all((direcao.capitulos ?? []).map(async (c) => ({ n: c.n, cenas: (await lerJson(join(dir, `cap-${nome2(c.n)}`, 'linha.json'), { cenas: [] })).cenas })))
      const numeros = numerarCenas(montados)
      const doVideo = new Set([...usadas, ...minhas])
      const nova = (p) => !pecasAntes.has(p) && p.endsWith(sufixo)
      const conferir = (linha, c, ids) => validarLinha(linha, { capitulo: { duracao: c.duracao }, vetadas, pecasIds: ids, pub, inicios: [] })
      const sistema = ['sem-imagem', 'imagem', 'video', PECA_3D]
      const jaTinha = new Set(capitulos.flatMap((c, i) => conferir(JSON.parse(antes[i]), c, new Set([...sistema, ...pecasAntes.keys()]))))

      // Devolve tudo ao que era: linhas do tempo, peças tocadas e sem as novas.
      const voltar = async () => {
        for (const [i, c] of capitulos.entries()) await writeFile(c.arq, antes[i])
        for (const p of await lerPecas(id, pasta)) if (nova(p.id)) await rm(join(dirPecas(id, pasta), p.id), { recursive: true, force: true })
        for (const [peca, arquivos] of pecasAntes) if (doVideo.has(peca)) await regravarPeca(id, pasta, peca, arquivos)
        await regenerarRegistro(id, pasta)
      }
      let erro = ''
      let resumo = ''
      try {
        const contextoDoDiretor = await contextoDaEdicao(canal, formato, pasta)
        for (let tentativa = 0; tentativa < 2; tentativa++) {
          await etapa(tentativa ? 'O Diretor está acertando um erro da própria correção' : 'O Diretor está aplicando a correção nos capítulos')
          tarefa.etapa('O Diretor está aplicando a correção')
          resumo = await perguntar(promptDaCorrecao({ canal, texto, capitulos: capitulos.map((c) => ({ ...c, rel: relativo(c.arq) })), numeros, minhas, erro, sufixo }), { tarefa: 'correcao-do-chat', minutos: 30, contexto: contextoDoDiretor, escrever: [relativo(dirPecas(id, pasta)), ...capitulos.map((c) => relativo(dirname(c.arq)))] })
          // Peça da biblioteca não muda por causa de um vídeo.
          for (const [peca, arquivos] of pecasAntes) if (doVideo.has(peca) && !minhas.includes(peca) && !mesmosArquivos(arquivos, (await arquivosDasPecas(id, pasta)).get(peca))) await regravarPeca(id, pasta, peca, arquivos)
          await carimbarNovas(id, formato, video, pasta)
          const pecas = await regenerarRegistro(id, pasta)
          await etapa('Conferindo o que mudou')
          const ids = new Set([...sistema, ...pecas.map((p) => p.id)])
          const problemas = []
          for (const c of capitulos) problemas.push(...conferir(await lerJson(c.arq, null), c, ids).filter((p) => !jaTinha.has(p)))
          erro = problemas.join('\n') || (await compila(id, pasta) ?? '')
          if (!erro) break
        }
        if (erro) throw new Error(`A correção não passou na conferência e nada mudou: ${resumoDoErro(erro).slice(0, 200)}`)
      } catch (e) {
        await voltar()
        throw e
      }

      const pecasDepois = await arquivosDasPecas(id, pasta)
      const codigoMudou = new Set([...pecasDepois.keys()].filter((p) => minhas.includes(p) && !mesmosArquivos(pecasAntes.get(p), pecasDepois.get(p))))
      const mudados = []
      for (const [i, c] of capitulos.entries()) {
        const linha = await lerJson(c.arq, null)
        const usaPecaMudada = linha.cenas.some((x) => codigoMudou.has(x.peca))
        if (JSON.stringify(linha.cenas) === JSON.stringify(JSON.parse(antes[i]).cenas) && !usaPecaMudada) continue
        // A marca faz o capítulo aparecer como pendente mesmo quando só o código da peça mudou.
        await gravarJson(c.arq, { ...linha, revisao: Date.now() })
        await ancorarArquivo(id, video, pasta, c.n)
        await marcarEditado(dir, c.n)
        mudados.push({ n: c.n, i })
      }
      if (!mudados.length) throw new Error(`Nada mudou no vídeo. ${String(resumo).trim().slice(0, 200)}`)
      await gravarJson(arqDaCorrecao(dir), {
        capitulos: await Promise.all(mudados.map(async ({ n, i }) => ({ n, antes: antes[i], depois: await readFile(capitulos.find((c) => c.n === n).arq, 'utf8') }))),
        pecas: Object.fromEntries([...codigoMudou].map((p) => [p, pecasAntes.get(p)])),
        novas: [...pecasDepois.keys()].filter(nova),
      })
      await registrarAtividade(id, formato, video, `Correção do chat aplicada em ${mudados.length} capítulo(s): "${texto.slice(0, 100)}"`, 'ok', pasta)
      return { capitulos: mudados.map((m) => m.n + 1), resumo: String(resumo).trim().slice(0, 600) }
    } catch (e) {
      falhou = String(e.message).split('\n')[0]
      await registrarAtividade(id, formato, video, `Correção do chat falhou: ${falhou}`, 'erro', pasta)
      throw e
    } finally {
      rodandoAgora.delete(chave)
      limparRodando(id, video, marca)
      tarefa.fim(falhou)
    }
  }
  return { fim: fazer() }
}

// Desfaz a última correção do chat, se nada foi mexido nesses capítulos depois dela.
export async function desfazerCorrecaoDoChat(id, formato, video, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O vídeo está sendo trabalhado agora: espere terminar.')
  const dir = dirDe(id, video, pasta)
  const foto = await lerJson(arqDaCorrecao(dir), null)
  if (!foto) throw new ErroDeCanal('Não há correção do chat para desfazer.')
  const arq = (n) => join(dir, `cap-${nome2(n)}`, 'linha.json')
  const semMarcas = (t) => { const o = JSON.parse(t); delete o.ancoras; delete o.revisao; return JSON.stringify(o) }
  for (const c of foto.capitulos) if (semMarcas(await readFile(arq(c.n), 'utf8')) !== semMarcas(c.depois)) throw new ErroDeCanal('Esses capítulos já mudaram depois da correção: não dá mais para desfazer por aqui.')
  for (const [peca, arquivos] of Object.entries(foto.pecas)) await regravarPeca(id, pasta, peca, arquivos)
  for (const c of foto.capitulos) {
    await gravarJson(arq(c.n), { ...JSON.parse(c.antes), revisao: Date.now() })
    await marcarEditado(dir, c.n)
  }
  for (const p of foto.novas) await rm(join(dirPecas(id, pasta), p), { recursive: true, force: true })
  await regenerarRegistro(id, pasta)
  await rm(arqDaCorrecao(dir), { force: true })
  await registrarAtividade(id, formato, video, 'Correção do chat desfeita', 'info', pasta)
}

async function modelosDoPedido(id, formato, pasta, dir, canal) {
  const modelos = await modelosDoFormato(canal, formato, pasta)
  const fichas = join(dir, 'modelos3d.txt')
  if (modelos.length) await gravarFichas(id, pasta, modelos, fichas)
  return { modelos, textoModelos: textoDosModelos(modelos, relativo(fichas)) }
}

// Vídeo que o pedido quer e o acervo não tem: procura, recorta e põe na pasta do vídeo. Cada passo aparece na Fila e no cartão.
async function videoDoPedido({ id, formato, video, pasta, dir, pid, pedido, cena, trechos, tarefa, meios }) {
  const busca = String(pedido.busca ?? '').trim()
  let anterior = Promise.resolve()
  const etapa = (textoDaEtapa, pct) => {
    tarefa.etapa(textoDaEtapa, pct)
    anterior = anterior.then(() => mudarPedido(dir, pid, { etapa: textoDaEtapa })).catch(() => {})
  }
  etapa(`Procurando o vídeo: ${busca.slice(0, 60)}`)
  const trecho = { id: cena.id, tipo: 'video', busca, intencao: String(pedido.intencao ?? busca), personagem: pedido.personagem || null, texto: trechos.map((t) => t.texto).filter(Boolean).join(' '), inicio: cena.inicio, fim: cena.fim }
  try {
    const veio = await (meios.procurarVideo ?? procurarVideoParaCena)(id, formato, video, trecho, { etapa, pasta })
    const arquivo = await prepararMidiaDoItem(id, pasta, dir, veio.item.id)
    return { arquivo, videoInicio: veio.videoInicio ?? 0, ficha: { item: veio.item.id, nome: veio.item.nome, fonte: veio.fonte, estado: 'a confirmar' } }
  } catch (e) {
    throw new Error(`O vídeo não entrou na cena: ${String(e.message).split('\n')[0].replace(/\.$/, '')}. A cena ficou como estava.`)
  } finally {
    await anterior
  }
}

const PEDIU_VIDEO = /v[íi]deo|gameplay|filmagem/i
const PEDIU_SEM_VIDEO = /\b(sem|tir\w*|remov\w*|em vez d[eo]|no lugar d[eo])\b[^.]{0,20}(v[íi]deo|gameplay|filmagem)/i
const temVideo = (valor) => /"vid\//.test(JSON.stringify(valor ?? {}))

// O Felipe decide o vídeo que o pedido trouxe da internet. Descartar devolve a cena e apaga o arquivo.
export async function decidirVideoDoPedido(id, formato, video, pedidoId, confirmar, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const p = (await lerJson(arqPedidos(dir), [])).find((x) => x.id === pedidoId)
  if (p?.video?.estado !== 'a confirmar') throw new ErroDeCanal('Esse vídeo já não está esperando a sua resposta.')
  if (confirmar) await aprovarItens(id, [p.video.item], pasta)
  else {
    const alteracao = (await lerJson(join(dir, 'alteracoes.json'), [])).find((a) => a.pedidoId === pedidoId)
    if (!alteracao) throw new ErroDeCanal('Esse vídeo já entrou num render: troque a mídia da cena na edição dela.')
    await desfazerAlteracao(id, formato, video, alteracao.id, {}, pasta)
    await limparDaInternet(id, [p.video.item], pasta)
  }
  await mudarPedido(dir, pedidoId, { video: { ...p.video, estado: confirmar ? 'confirmado' : 'descartado' } })
  await registrarAtividade(id, formato, video, `Vídeo da internet do pedido ${confirmar ? 'confirmado' : 'descartado'}: ${p.video.nome}`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

async function planejarPedido({ id, formato, video, pasta, dir, pid, capitulo, cenaId, texto, refazer, meios = {}, tarefa }) {
  const marca = refazer ? `O Claude está refazendo a cena (capítulo ${capitulo + 1})` : `O Claude está planejando o seu pedido (capítulo ${capitulo + 1})`
  marcarRodando(id, video, 'rascunho', marca)
  let erro = ''
  try {
    tarefa.etapa('O Claude está lendo a cena e planejando')
    const canal = await ler(id, pasta)
    const linha = await lerJson(join(dir, `cap-${nome2(capitulo)}`, 'linha.json'), null)
    const cena = linha.cenas.find((x) => x.id === cenaId)
    if (!cena) throw new Error('A cena do pedido não existe mais.')
    const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
    const trechos = trechosDaCena(direcao, capitulo, cena)
    const acervo = await indiceDoAcervo(id, pasta, dir)
    const identidade = await lerJson(join(dir, 'identidade.json'), null)
    const pecas = await pecasParaODiretor(id, formato, pasta)
    const { modelos, textoModelos } = await modelosDoPedido(id, formato, pasta, dir, canal)
    const k = linha.cenas.findIndex((x) => x.id === cenaId)
    const vizinhas = [linha.cenas[k - 2], linha.cenas[k - 1], linha.cenas[k + 1], linha.cenas[k + 2]].filter(Boolean).map((x) => ({ id: x.id, peca: x.peca, inicio: x.inicio, fim: x.fim }))
    const bruto = await (meios.perguntar ?? pedirAoDiretor)(promptDoPlano({ id, video, canal, capitulo: { titulo: linha.titulo }, cena, trechos, identidade, pecas, texto, refazer, vizinhas, acervo, modelos: textoModelos }), { tarefa: 'plano-da-cena', minutos: 12, contexto: await contextoDaEdicao(canal, formato, pasta) })
    const plano = jsonDe(bruto)
    if (plano.abordagem === 'existente') {
      const ids = new Set(['sem-imagem', 'imagem', 'video', ...(modelos.length ? [PECA_3D] : []), cena.peca, ...pecas.map((p) => p.id)])
      if (!ids.has(plano.peca) || !plano.props || typeof plano.props !== 'object') throw new Error('O plano do Claude não indicou uma peça existente com os campos.')
      let trazido = null
      if (plano.video?.busca) {
        trazido = await videoDoPedido({ id, formato, video, pasta, dir, pid, pedido: plano.video, cena, trechos, tarefa, meios })
        plano.props[plano.video.campo || 'video'] = trazido.arquivo
        if (trazido.videoInicio) plano.props.videoInicio = trazido.videoInicio
      } else if (!refazer && PEDIU_VIDEO.test(texto) && !PEDIU_SEM_VIDEO.test(texto) && !temVideo(plano.props)) {
        throw new Error('O vídeo não entrou na cena: o Claude não usou nem mandou procurar nenhum. A cena ficou como estava; peça de novo dizendo o que o vídeo deve mostrar.')
      }
      plano.props = await resolverModelos(await resolverMidiasDoAcervo(id, pasta, dir, plano.props), { id, pasta, pub: join(dir, 'public'), modelos })
      const [falta] = conferirModelos({ cenas: [{ ...cena, peca: plano.peca, props: plano.props }] }, join(dir, 'public'))
      if (falta) throw new Error(falta)
      for (const v of Object.values(plano.props)) if (typeof v === 'string' && /^(img|vid)\//.test(v) && !existsSync(join(dir, 'public', v))) throw new Error(`O plano usa a mídia "${v}", que não existe no vídeo.`)
      tarefa.etapa('Aplicando o ajuste na cena')
      await aplicarPlanoExistente({ id, formato, video, pasta, dir, capitulo, cenaId, plano, texto, pid })
      await mudarPedido(dir, pid, { estado: 'feito', plano: { abordagem: 'existente', resumo: String(plano.resumo ?? '').slice(0, 600), peca: plano.peca }, ...(trazido && { video: trazido.ficha }) })
    } else if (plano.abordagem === 'peca-nova') {
      await mudarPedido(dir, pid, { estado: 'aguardando', plano: { abordagem: 'peca-nova', resumo: String(plano.resumo ?? '').slice(0, 600), nome: String(plano.nome ?? 'Peça nova').slice(0, 80), como: String(plano.como ?? '').slice(0, 1200), ...(plano.video?.busca && { video: plano.video }) } })
    } else throw new Error('O Claude não disse se resolve com uma peça existente ou com uma nova.')
  } catch (e) {
    erro = String(e.message).split('\n')[0].slice(0, 300)
    await mudarPedido(dir, pid, { estado: 'erro', erro })
    await registrarAtividade(id, formato, video, `Pedido ao Claude falhou: ${erro}`, 'erro', pasta)
  } finally {
    limparRodando(id, video, marca)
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
  const p = (await mudarPedido(dir, pedidoId, { estado: 'descartado' }, 'aguardando')) ?? (await mudarPedido(dir, pedidoId, { estado: 'descartado' }, 'na-fila'))
  if (!p) throw new ErroDeCanal('Esse pedido já começou ou já foi respondido.')
  await registrarAtividade(id, formato, video, `Pedido ao Claude descartado: "${p.texto.slice(0, 80)}"`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// O Felipe aprovou o plano de peça nova: o Claude cria a peça e põe só essa cena nela. Se falhar, nada fica mudado.
export async function aprovarPedido(id, formato, video, pedidoId, modo = 'reutilizavel', pasta = PASTA_CANAIS) {
  if (!['reutilizavel', 'cena'].includes(modo)) throw new ErroDeCanal('Escolha: peça reutilizável ou só para esta cena.')
  const chave = `${id}/${video}`
  const dir = dirDe(id, video, pasta)
  const p = (await lerJson(arqPedidos(dir), [])).find((x) => x.id === pedidoId)
  if (!p || p.estado !== 'aguardando') throw new ErroDeCanal('Esse pedido já não está esperando a sua resposta.')
  const espera = ocupadoParaPedido(chave)
  pedidosAtivos.add(chave)
  if (!(await mudarPedido(dir, pedidoId, { estado: espera ? 'na-fila' : 'fazendo', modo, quando: new Date().toISOString() }, 'aguardando'))) {
    if (!filaDosPedidos.has(chave)) pedidosAtivos.delete(chave)
    throw new ErroDeCanal('Esse pedido já não está esperando a sua resposta.')
  }
  const tarefa = acompanhar({ nome: `Peça nova a pedido: ${p.plano.nome}`, canal: id, tipo: 'pedido' })
  if (espera) tarefa.etapa('Esperando a vez neste vídeo')
  naFilaDoVideo(chave, async () => {
    rodandoAgora.add(chave) // antes de qualquer espera: nem render nem edição à mão entram enquanto a peça é criada
    if (espera && !(await mudarPedido(dir, pedidoId, { estado: 'fazendo', quando: new Date().toISOString() }, 'na-fila'))) {
      rodandoAgora.delete(chave)
      return tarefa.fim('')
    }
    await criarPecaDoPedido({ id, formato, video, pasta, dir, p: { ...p, modo }, tarefa })
  })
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

async function criarPecaDoPedido({ id, formato, video, pasta, dir, p, tarefa }) {
  const chave = `${id}/${video}`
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
    const { modelos, textoModelos } = await modelosDoPedido(id, formato, pasta, dir, canal)
    const contexto = await contextoDaEdicao(canal, formato, pasta)
    let trazido = null
    if (p.plano.video?.busca) {
      const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
      trazido = await videoDoPedido({ id, formato, video, pasta, dir, pid: p.id, pedido: p.plano.video, cena: cenaAntes, trechos: trechosDaCena(direcao, p.cap, cenaAntes), tarefa, meios: {} })
    }
    if (!cenaAntes) throw new Error('A cena do pedido não existe mais.')
    for (let tentativa = 0; tentativa < 3 && !feito; tentativa++) {
      tarefa.etapa(`O Claude está criando a peça (tentativa ${tentativa + 1}/3)`)
      await pedirAoDiretor(`Você é o Diretor de edição de um vídeo do canal "${canal.nome}". O Felipe pediu para UMA cena: "${p.texto}". O plano que ele aprovou: ${p.plano.resumo}\nPeça nova: "${p.plano.nome}". Como ela deve ser: ${p.plano.como}
${p.modo === 'cena' ? 'MODO: peça EXCLUSIVA desta cena. Pode ter o conteúdo e os detalhes visuais fixos no código quando isso deixar o resultado melhor; deixe editáveis só o que o Felipe provavelmente vai mexer (textos, tempos, imagem). Ela não vai para a biblioteca do canal.' : 'MODO: peça REUTILIZÁVEL, que entra na biblioteca do canal e será usada em outros vídeos: genérica, sem nada do assunto deste vídeo fixo no código; tudo que varia (textos, cores, tempos, imagem, estilo) é campo editável.'}

O manual (como criar peças, as regras de coerência) e as regras do canal (obrigatórias) estão no seu contexto. Identidade do vídeo: ${JSON.stringify(identidade)}.
Faça duas coisas:
1) Crie a peça em canais/${id}/src/pecas/${pecaId}/ (peca.json mais peca.tsx, composicao.html ou pagina.html, o motor que fizer a cena melhor; id exatamente "${pecaId}"). Todo valor que o Felipe possa querer mudar (texto, cores, tempos, imagem) é um campo editável em "campos", com rótulo em português e, em peca.json, uma dica em "ajuda" ("campo": frase que diz o que ele FAZ na cena, sem repetir o rótulo); campo de tempo tem "tempo" no nome (ex.: tempo1) e é em segundos desde o começo da cena.
2) No arquivo ${dirRel}/linha.json altere SOMENTE a cena "${p.cenaId}" (hoje usa a peça "${cenaAntes.peca}", de ${cenaAntes.inicio.toFixed(2)} a ${cenaAntes.fim.toFixed(2)} s): troque "peca" para "${pecaId}" e ponha em "props" os campos da peça nova. Não mexa em id, inicio, fim, camada, palavras, nem em outra cena. Mantenha mídias que a cena já usa (caminhos em public/) se a peça nova as aceitar; se a peça pedir uma mídia nova, escolha do acervo. ${REGRA_DO_ACERVO}
${comoProcurar(acervo)}
${textoModelos}${trazido ? `\nO vídeo pedido já foi trazido: "${trazido.arquivo}" (começa no segundo ${trazido.videoInicio}). A peça TEM um campo de vídeo e a cena usa exatamente esse caminho.` : ''}${erro ? `\n\nATENÇÃO: a tentativa anterior deu este erro; corrija:\n${erro}` : ''}
Ao terminar, responda só "pronto".`, { tarefa: 'peca-nova', contexto, escrever: [`canais/${id}/src/pecas/${pecaId}`, dirRel] })
      const r = await comTrancaDePecas(async () => {
        await carimbarNovas(id, formato, video, pasta)
        const pecas = await regenerarRegistro(id, pasta)
        const gravada = await lerJson(arqLinha, null)
        const cena = gravada?.cenas?.find((x) => x.id === p.cenaId)
        const problemas = []
        if (cena) {
          cena.props = await resolverModelos(cena.props ?? {}, { id, pasta, pub: join(dir, 'public'), modelos })
          problemas.push(...conferirModelos({ cenas: [cena] }, join(dir, 'public')))
        }
        if (!cena) problemas.push('A cena do pedido sumiu do linha.json.')
        else {
          if (cena.peca !== pecaId) problemas.push(`A cena deve usar a peça "${pecaId}".`)
          if (!pecas.some((x) => x.id === pecaId)) problemas.push(`A peça "${pecaId}" não foi criada (faltam o peca.json e o arquivo do motor em canais/${id}/src/pecas/${pecaId}/).`)
          if (trazido && !JSON.stringify(cena.props).includes(trazido.arquivo)) problemas.push(`A cena não usa o vídeo "${trazido.arquivo}".`)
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
    await mudarPedido(dir, p.id, { estado: 'feito', plano: { ...p.plano, peca: pecaId }, modo: p.modo, ...(trazido && { video: trazido.ficha }) })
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
  if (estado.propria) { await aprovarPropria(id, formato, video, pasta); return verRascunho(id, formato, video, pasta) }
  // Só com a linha do tempo inteira confirmada.
  const direcao = await verDirecao(id, formato, video, pasta)
  const faltam = estado.capitulos.flatMap((c) => juntar(c.cenas, direcao.capitulos?.find((d) => d.n === c.n)?.takes ?? [], estado.pecasComMidia, estado.alteracoes, c.n)).filter(pendente).length
  if (faltam) throw new ErroDeCanal(faltam === 1 ? 'Falta confirmar 1 cena no storyboard.' : `Faltam confirmar ${faltam} cenas no storyboard.`)
  await registrarAtividade(id, formato, video, 'Rascunho aprovado', 'ok', pasta)
  await avancarVideo(id, formato, video, 'rascunho', pasta)
  return verRascunho(id, formato, video, pasta)
}

// Ao entrar no passo Rascunho, o Diretor começa sozinho.
// Voz pronta e sincronizada -> o vídeo nasce: a direção (alinhamento + o que aparece) roda aqui, sem aprovação, e o rascunho segue direto.
async function nascerVideo(id, formato, video, pasta) {
  // Montagem própria do canal não passa pela direção de peças e acervo.
  if (await montagemPropria(id, formato, pasta)) return void (await gerarRascunho(id, formato, video, {}, pasta))
  const marca = 'Sincronizando a voz e dirigindo o vídeo'
  marcarRodando(id, video, 'rascunho', marca)
  try { await garantirDirecao(id, formato, video, pasta) } finally { limparRodando(id, video, marca) }
  await gerarRascunho(id, formato, video, {}, pasta)
}
// Voz guia refeita depois do vídeo montado: a direção e os tempos se acertam à fala nova e só o capítulo dela é renderizado.
aoRefazerVoz(async (id, formato, video, pasta) => {
  if (!existsSync(join(dirDe(id, video, pasta), 'rascunho.mp4')) || (await montagemPropria(id, formato, pasta))) return
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave) || pedidosAtivos.has(chave)) return void (await registrarAtividade(id, formato, video, 'A voz foi refeita enquanto o vídeo era trabalhado: quando terminar, refaça a voz do capítulo de novo para ela entrar no vídeo', 'aviso', pasta))
  try {
    await registrarAtividade(id, formato, video, 'Voz refeita: atualizando no vídeo só o que mudou', 'info', pasta)
    await nascerVideo(id, formato, video, pasta)
  } catch (e) {
    await registrarAtividade(id, formato, video, `A voz nova não entrou no vídeo: ${String(e.message).split('\n')[0]}`, 'erro', pasta)
  }
})

aoEntrarNoPasso('rascunho', (id, formato, video, pasta) =>
  nascerVideo(id, formato, video, pasta).catch((e) => console.error(`rascunho ${id}/${video}: ${e.message}`)))

// ---------------------------------------------------------------- ressincronização: o vídeo com a voz gravada pelo Felipe
// Só roda com o áudio de todos os capítulos aprovado. Ordem: áudio final de cada capítulo, alinhamento (Whisper), tempos novos na montagem e na
// direção, a voz trocada (última escrita) e o render do que mudou, sem Claude. Caiu no meio: refaz do começo, e dá no mesmo.
const arqRessinc = (id, video, pasta) => join(dirDe(id, video, pasta), 'ressincronizacao.json')

export async function verRessincronizacao(id, formato, video, pasta = PASTA_CANAIS) {
  const estado = await lerJson(arqRessinc(id, video, pasta), {})
  const v = await verVideo(id, formato, video, pasta)
  const passo = v.passos[v.atual]
  const chave = `${id}/${video}`
  const ativo = rodandoAgora.has(chave) || adiantando.has(chave)
  // `renderizado`: o que está no vídeo já saiu do render.
  const renderizado = !ativo && !estado.renderizar && (await lerJson(join(dirDe(id, video, pasta), 'estado.json'), {})).etapa === 'pronta'
  return { ativo, renderizado, capitulos: rendersPorCapitulo.get(chave) ?? {}, naVez: passo?.id === 'ressincronizacao', rodando: passo?.id === 'ressincronizacao' && passo.estado === 'rodando', etapa: passo?.estado === 'rodando' ? passo.situacao : '', erro: estado.erro ?? '', travado: v.travado }
}

// O botão "Ressincronizar". O passo Gravação só termina com tudo aprovado (o porteiro está em nucleo/voz/gravacao.mjs).
export async function pedirRessincronizacao(id, formato, video, pasta = PASTA_CANAIS) {
  if (!(await gravacaoAprovada(id, video, pasta))) throw new ErroDeCanal('Aprove o áudio de todos os capítulos antes de ressincronizar.')
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave)) throw new ErroDeCanal('O vídeo está sendo montado agora: espere terminar.')
  if (pedidosAtivos.has(chave)) throw new ErroDeCanal('Há um pedido ao Claude em andamento neste vídeo. Espere terminar.')
  const v = await verVideo(id, formato, video, pasta)
  const passo = v.passos[v.atual]?.id
  if (passo === 'gravacao') await avancarVideo(id, formato, video, 'gravacao', pasta)
  else if (passo === 'ressincronizacao') void ressincronizar(id, formato, video, pasta)
  else throw new ErroDeCanal('O vídeo não está no passo Gravação.')
  return verRessincronizacao(id, formato, video, pasta)
}

export async function ressincronizar(id, formato, video, pasta = PASTA_CANAIS, { ouvir = transcrever, renderizarVideo = gerarRascunho, parcial = false } = {}) {
  // Parcial: só os capítulos já aprovados, com o card ainda na Gravação. Não fecha o passo nem segura o card se falhar.
  const passoDaMarca = parcial ? 'gravacao' : 'ressincronizacao'
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave)) return
  rodandoAgora.add(chave)
  const dir = dirDe(id, video, pasta)
  let marca = ''
  const tarefa = acompanhar({ nome: `${parcial ? 'Adiantando o vídeo com a sua voz' : 'Ressincronização'}: ${video}`, canal: id, tipo: 'voz' })
  const andar = (texto, pct) => { if (marca) limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, passoDaMarca, texto); tarefa.etapa(texto, pct) }
  let erro = ''
  let renderizar = false
  try {
    if (pedidosAtivos.has(chave)) throw new Error('Há um pedido ao Claude em andamento neste vídeo. Espere terminar e tente de novo.')
    // Parou entre a voz trocada e o render: os tempos já são os novos, mas o vídeo ainda é o antigo.
    renderizar = !!(await lerJson(arqRessinc(id, video, pasta), {})).renderizar
    await gravarJson(arqRessinc(id, video, pasta), { etapa: parcial ? 'parcial' : 'rodando', renderizar, em: new Date().toISOString() })
    andar('Preparando o áudio final de cada capítulo', 5)
    const gravadas = await prepararGravadas(id, video, pasta, { soAprovadas: parcial })
    const vozes = await vozesDoVideo(id, video, pasta)
    const mudaram = gravadas.filter((g) => vozes.get(g.n)?.hash !== g.hash)
    const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
    const capitulos = []
    for (const g of mudaram) {
      const velho = await lerJson(arqAlinhamento(id, video, pasta, g.n), null)
      const takes = direcao?.capitulos.find((c) => c.n === g.n)?.takes
      const linha = join(dir, `cap-${nome2(g.n)}`, 'linha.json')
      if (!velho?.palavras?.length || !takes || !existsSync(linha) || !levarTrechos(takes, velho.palavras) || velho.palavras.length !== g.palavras.length) throw new Error(`O capítulo "${g.titulo}" mudou de texto depois da montagem. Volte ao Rascunho e monte de novo antes de ressincronizar.`)
      capitulos.push({ g, velho, takes })
    }
    if (capitulos.length) {
      const surdos = capitulos.filter((c) => !c.g.ouvido)
      if (surdos.length) {
        andar('Esperando a vez para ouvir a sua voz', 15)
        await enfileirar(async (fila) => {
          await esperarMemoria((texto) => fila.etapa(texto, null))
          const trabalhos = surdos.map((c) => ({ audio: c.g.caminho, saida: join(dir, `.ouvido-${c.g.n}.json`) }))
          const conta = (k) => { const t = `Ouvindo a sua voz (${k}/${surdos.length})`; fila.etapa(t, Math.round((k / surdos.length) * 100)); andar(t, 15 + Math.round((k / surdos.length) * 60)) }
          conta(0)
          await ouvir(trabalhos, conta)
          for (const [k, c] of surdos.entries()) { c.g.ouvido = (await lerJson(trabalhos[k].saida, null))?.palavras; await rm(trabalhos[k].saida, { force: true }) }
        }, { nome: `Alinhar a voz gravada: ${video}`, canal: id, tipo: 'transcricao' })
      }
      andar('Prendendo as cenas, os sons e a direção à sua voz', 80)
      for (const c of capitulos) {
        if (!c.g.ouvido?.length) throw new Error(`Não ouvi nenhuma fala no áudio de "${c.g.titulo}".`)
        c.palavras = alinhar(c.g.palavras, c.g.ouvido, c.g.duracao)
        const acertos = c.palavras.filter((p) => p.ok).length
        if (acertos < c.palavras.length * 0.4) throw new Error(`O áudio de "${c.g.titulo}" quase não combina com o roteiro (${acertos} de ${c.palavras.length} palavras). Confira a gravação desse capítulo.`)
        const { sobras } = conferirCorte(c.g.palavras, c.g.ouvido)
        if (sobras.length) await registrarAtividade(id, formato, video, `"${c.g.titulo}": o áudio aprovado tem fala que não está no roteiro: ${sobras.map((x) => `"${x.texto}"`).join(', ')}`, 'aviso', pasta)
      }
      // Tudo conferido: daqui em diante só escritas. As âncoras saem do alinhamento antigo, antes de qualquer tempo mudar.
      for (const c of capitulos) await ancorarArquivo(id, video, pasta, c.g.n, true)
      for (const c of capitulos) await aplicarNovaVoz(id, video, c.g.n, c.velho, { hash: c.g.hash, palavras: c.palavras, duracao: c.g.duracao }, pasta)
      await aplicarVozNaDirecao(id, video, capitulos.map((c) => ({ n: c.g.n, vozHash: c.g.hash, palavras: c.palavras, duracao: c.g.duracao, takes: levarTrechos(c.takes, c.palavras) })), pasta)
      renderizar = true
      await gravarJson(arqRessinc(id, video, pasta), { etapa: parcial ? 'parcial' : 'rodando', renderizar, em: new Date().toISOString() })
      await usarGravadas(id, video, gravadas, pasta, { manter: parcial })
      await registrarAtividade(id, formato, video, `Tempos recalculados para a sua voz em ${capitulos.length} ${capitulos.length === 1 ? 'capítulo' : 'capítulos'} (cenas, sons e direção)`, 'ok', pasta)
    }
  } catch (e) {
    erro = String(e.message).split('\n')[0].slice(0, 400)
    await gravarJson(arqRessinc(id, video, pasta), { etapa: parcial ? 'parcial' : 'erro', erro, renderizar, em: new Date().toISOString() })
    await registrarAtividade(id, formato, video, parcial ? `Não deu para adiantar o render (fica para o final): ${erro}` : `Ressincronização parou: ${erro}`, parcial ? 'aviso' : 'erro', pasta)
  } finally {
    tarefa.fim(erro)
    rodandoAgora.delete(chave)
    if (marca) limparRodando(id, video, marca)
  }
  if (erro) return
  if (parcial) {
    if (!renderizar) return
    try { await renderizarVideo(id, formato, video, { semClaude: true }, pasta) } catch (e) {
      return registrarAtividade(id, formato, video, `Não deu para adiantar o render (fica para o final): ${e.message}`, 'aviso', pasta)
    }
    await esperarLivre(chave)
    // Render que não terminou bem deixa a marca: o final refaz.
    const feito = (await lerJson(join(dir, 'estado.json'), {})).etapa === 'pronta'
    if (feito) await travarRenderizados(id, video, pasta)
    return gravarJson(arqRessinc(id, video, pasta), { etapa: 'parcial', renderizar: !feito, em: new Date().toISOString() })
  }
  // O render de sempre, só do que mudou. Nada mudou e o vídeo está pronto: não há o que refazer.
  const estado = await lerJson(join(dir, 'estado.json'), {})
  if (renderizar || estado.etapa !== 'pronta' || !(await caminhoDoRascunho(id, video, pasta)) || (await faltaEncerramento(await ler(id, pasta), formato, dir, pasta))) {
    try { await renderizarVideo(id, formato, video, { semClaude: true }, pasta) } catch (e) {
      await gravarJson(arqRessinc(id, video, pasta), { etapa: 'erro', erro: e.message, renderizar, em: new Date().toISOString() })
      return registrarAtividade(id, formato, video, `Ressincronização parou antes do render: ${e.message}`, 'erro', pasta)
    }
  }
  await gravarJson(arqRessinc(id, video, pasta), { etapa: 'aplicada', em: new Date().toISOString() }) // daqui em diante quem retoma é o próprio render
  await seguirSozinho(id, formato, video, pasta)
}

// Cada áudio aprovado já vai para o vídeo e é renderizado enquanto o Felipe revisa os outros: no último sobra pouco.
// Um por vídeo; aprovação que chega no meio entra na volta seguinte.
const adiantando = new Map()
const esperarLivre = async (chave) => { while (rodandoAgora.has(chave)) await new Promise((r) => setTimeout(r, 500)) }
export async function adiantarGravadas(id, formato, video, pasta = PASTA_CANAIS, meios = {}) {
  const chave = `${id}/${video}`
  const aberto = adiantando.get(chave)
  if (aberto) { aberto.denovo = true; return aberto.fim }
  const este = { denovo: false }
  este.fim = (async () => {
    try {
      do {
        este.denovo = false
        await esperarLivre(chave)
        const v = await verVideo(id, formato, video, pasta)
        if (formato === 'vertical' || v.travado || v.passos[v.atual]?.id !== 'gravacao') return
        if (await gravacaoAprovada(id, video, pasta)) break
        // Só sobre um vídeo pronto: sem ele não há o que adiantar.
        if ((await lerJson(join(dirDe(id, video, pasta), 'estado.json'), {})).etapa !== 'pronta' || !(await caminhoDoRascunho(id, video, pasta))) return
        await ressincronizar(id, formato, video, pasta, { ...meios, parcial: true })
      } while (este.denovo)
    } finally {
      adiantando.delete(chave)
    }
    // O último foi aprovado enquanto isto rodava: segue para o final.
    const v = await verVideo(id, formato, video, pasta)
    if (!v.travado && v.passos[v.atual]?.id === 'gravacao' && (await gravacaoAprovada(id, video, pasta))) await pedirRessincronizacao(id, formato, video, pasta)
  })().catch((e) => registrarAtividade(id, formato, video, `O vídeo ainda não começou a ser finalizado: ${e.message}`, 'aviso', pasta).catch(() => {}))
  adiantando.set(chave, este)
  return este.fim
}

// Aprovar o áudio do último capítulo é a última decisão do Felipe: o vídeo já foi aprovado no Rascunho. Daqui o card vai sozinho até a Publicação.
export async function aprovarVoz(id, formato, video, n, opcoes = {}, pasta = PASTA_CANAIS) {
  const g = await aprovarGravacao(id, formato, video, n, opcoes, pasta)
  const v = await verVideo(id, formato, video, pasta)
  if (opcoes.aprovar === false || v.passos[v.atual]?.id !== 'gravacao') return g
  // Ainda faltam capítulos, ou um deles está sendo adiantado agora: a volta de adiantamento cuida (e finaliza no fim).
  if (!g.pronta || adiantando.has(`${id}/${video}`)) { void adiantarGravadas(id, formato, video, pasta); return g }
  // Não deu para começar agora (vídeo ocupado): a aprovação vale, e o botão "Finalizar o vídeo" continua na tela.
  await pedirRessincronizacao(id, formato, video, pasta).catch((e) => registrarAtividade(id, formato, video, `O vídeo ainda não começou a ser finalizado: ${e.message}`, 'aviso', pasta))
  return verGravacao(id, formato, video, pasta)
}

// Chamado quando um render acaba e ao ligar: o vídeo pronto que está na Ressincronização ou no Render segue, sem esperar ninguém.
async function seguirSozinho(id, formato, video, pasta) {
  try {
    const v = await verVideo(id, formato, video, pasta)
    const passo = v.passos[v.atual]?.id
    if (passo === 'render' && !v.travado) return await finalizarRender(id, formato, video, pasta)
    if (passo !== 'ressincronizacao' || (await faltaParaSair(id, formato, video, pasta))) return
    await registrarAtividade(id, formato, video, 'Vídeo com a sua voz pronto', 'ok', pasta)
    await avancarVideo(id, formato, video, 'ressincronizacao', pasta)
  } catch (e) {
    if (!/não existe/i.test(e.message)) console.error(`seguir ${id}/${video}: ${e.message}`) // vídeo excluído no meio do render
  }
}

async function faltaParaSair(id, formato, video, pasta) {
  if (!(await gravacaoAprovada(id, video, pasta))) return 'Falta aprovar o áudio de algum capítulo na Gravação.'
  const vozes = await vozesDoVideo(id, video, pasta)
  if ((await prepararGravadas(id, video, pasta)).some((g) => vozes.get(g.n)?.hash !== g.hash)) return 'O vídeo ainda não está com a sua voz aprovada. Ressincronize de novo.'
  if ((await lerJson(arqRessinc(id, video, pasta), {})).etapa !== 'aplicada') return 'A ressincronização ainda não terminou.'
  if ((await capitulosEmCorrecao(id, video, pasta)).size) return 'Há capítulo destravado para correção. Renderize (ou trave de novo) no Storyboard.'
  const estado = await verRascunho(id, formato, video, pasta)
  if (!estado.pronta) return 'O vídeo com a sua voz ainda não ficou pronto.'
  if (estado.editados.length) return 'Há alterações que ainda não estão no vídeo. Renderize no Storyboard: depois o vídeo segue sozinho.'
  return ''
}
antesDeSair('ressincronizacao', async (id, formato, video, pasta) => formato === 'vertical' || !(await faltaParaSair(id, formato, video, pasta)))

// Entrou no passo, pelo botão ou arrastando o card: áudio sem aprovação nunca chega ao vídeo.
aoEntrarNoPasso('ressincronizacao', async (id, formato, video, pasta) => {
  if (await gravacaoAprovada(id, video, pasta)) return ressincronizar(id, formato, video, pasta)
  await registrarAtividade(id, formato, video, 'O áudio de algum capítulo ainda não foi aprovado: o vídeo volta para a Gravação', 'aviso', pasta)
  await moverVideo(id, formato, video, 'gravacao', pasta)
})

// A voz já é a final (no vertical, a enviada; no horizontal, a ressincronizada): a versão pronta, 1080p e 60 fps, é o render final e o card segue
// para a Publicação. Versão feita antes da regra do volume passa por ele aqui, sem tocar na imagem.
async function finalizarRender(id, formato, video, pasta) {
  const chave = `${id}/${video}`
  const dir = dirDe(id, video, pasta)
  if (rodandoAgora.has(chave) || !(await caminhoDoRascunho(id, video, pasta))) return
  if ((await lerJson(join(dir, 'estado.json'), {})).etapa !== 'pronta') return
  if (formato !== 'vertical' && (await faltaParaSair(id, formato, video, pasta))) return
  if (!(await volumeCerto(dir))) {
    rodandoAgora.add(chave)
    const marca = 'Acertando o volume final do vídeo'
    marcarRodando(id, video, 'render', marca)
    try {
      const volume = await enfileirar((fila) => normalizarVideo(join(dir, 'rascunho.mp4'), dir, (texto) => fila.etapa(texto, null)), { nome: `Volume final: ${video}`, canal: id, tipo: 'render' })
      await registrarAtividade(id, formato, video, `Volume final acertado${textoDoVolume(volume)}`, 'ok', pasta)
    } catch (e) {
      await gravarEstado(dir, { etapa: 'erro', mensagem: '', erro: `O volume final não foi acertado: ${e.message}` })
      return registrarAtividade(id, formato, video, `Render final parou: ${e.message}`, 'erro', pasta)
    } finally {
      limparRodando(id, video, marca)
      rodandoAgora.delete(chave)
    }
  }
  await registrarAtividade(id, formato, video, 'Render final pronto: 1080p, 60 fps e volume no padrão do YouTube', 'ok', pasta)
  await avancarVideo(id, formato, video, 'render', pasta)
}
aoEntrarNoPasso('render', finalizarRender)

export async function retomarRascunhos(pasta = PASTA_CANAIS) {
  for (const canal of await listar(pasta)) {
    if (canal.erro) continue
    for (const e of await pastasDeVideos(canal.id, pasta)) {
      await desfazerPecaEmObra(canal.id, e.name, pasta).catch((x) => console.error(`peça em obra ${canal.id}/${e.name}: ${x.message}`))
      const estado = await lerJson(join(e.dir, 'edicao', 'estado.json'), null)
      const video = await lerJson(join(e.dir, 'video.json'), {})
      const v = video.formato ? await verVideo(canal.id, video.formato, e.name, pasta).catch(() => null) : null
      const noRascunho = v?.passos?.[v.atual]?.id === 'rascunho'
      // Voz dele já renderizada antes de a trava existir (ou a Oficina fechou antes de travar).
      if (estado?.etapa === 'pronta' && !(await lerJson(arqRessinc(canal.id, e.name, pasta), {})).renderizar) await travarRenderizados(canal.id, e.name, pasta).catch((x) => console.error(`trava ${canal.id}/${e.name}: ${x.message}`))
      // Fechou enquanto a voz gravada era aplicada (ou antes de começar): refaz do começo, só com o áudio aprovado.
      if (v?.passos?.[v.atual]?.id === 'ressincronizacao' && !v.travado && (await lerJson(arqRessinc(canal.id, e.name, pasta), {})).etapa !== 'aplicada' && (await gravacaoAprovada(canal.id, e.name, pasta))) {
        ressincronizar(canal.id, video.formato, e.name, pasta).catch((x) => console.error(`ressincronização ${canal.id}/${e.name}: ${x.message}`))
        continue
      }
      if (video.formato && ['preparando', 'identidade', 'capitulos', 'renderizando', 'juntando'].includes(estado?.etapa)) {
        gerarRascunho(canal.id, video.formato, e.name, { semClaude: estado.semClaude === true }, pasta).catch((x) => console.error(`rascunho ${canal.id}/${e.name}: ${x.message}`))
      } else if (estado?.etapa === 'pronta' && !v?.travado && v?.passos?.[v.atual]?.id === 'gravacao') {
        void adiantarGravadas(canal.id, video.formato, e.name, pasta) // áudio aprovado que ainda não está no vídeo
      } else if (estado?.etapa === 'pronta' && !v?.travado && ['ressincronizacao', 'render'].includes(v?.passos?.[v.atual]?.id)) {
        void seguirSozinho(canal.id, video.formato, e.name, pasta) // fechou com o vídeo pronto, antes de o card seguir
      } else if (noRascunho && (!estado || estado.etapa === 'vazio') && !v.travado) {
        // O vídeo estava nascendo (direção em andamento) quando a Oficina fechou.
        nascerVideo(canal.id, video.formato, e.name, pasta).catch((x) => console.error(`rascunho ${canal.id}/${e.name}: ${x.message}`))
      }
    }
  }
}
