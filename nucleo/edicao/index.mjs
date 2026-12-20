// Passo 4 da esteira: rascunho. O Diretor de edição (Opus) e os subagentes por capítulo montam o vídeo a partir da direção aprovada,
// usando as referências do canal como repertório (nunca como receita) e criando peças novas de vez em quando.
// Saem DADOS editáveis (identidade e linha do tempo por capítulo) e, quando preciso, peças novas (código) na biblioteca do canal.
// O render é por capítulo (bloco), 1080p 60 fps, com a voz guia por cima; só o capítulo que mudou é refeito.
// Guardado em dados/videos/<video>/edicao/: identidade.json, cap-NN/linha.json, blocos/cap-NN.mp4, rascunho.mp4, public/ e estado.json.
// Peças do canal: canais/<canal>/src/pecas/<id>/{peca.tsx,peca.json}. Peça criada num vídeo nasce "candidata" e vira "disponivel"
// quando esse vídeo é publicado (promoverPecasDoVideo): assim a biblioteca cresce com o que foi ao ar.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as esbuild from 'esbuild'
import sharp from 'sharp'
import { caminhoDoItem, itensDoAcervo } from '@studio/acervo'
import { cameraDaCapa, esferaDoCapitulo, nomeDoCapitulo } from '@studio/capa'
import { ErroDeCanal, ler, listar, PASTA_CANAIS } from '@studio/canais'
import { acompanhar, enfileirar } from '@studio/fila'
import { aoEntrarNoPasso, avancarVideo, limparRodando, marcarRodando, registrarAtividade, verVideo } from '@studio/videos'
import { garantirDirecao } from '@studio/direcao'
import { caminhoDoAudio } from '@studio/voz'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const CLAUDE_EXE = join(process.env.APPDATA ?? '', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')
const VERSAO_DO_DIRETOR = 3 // muda quando o prompt muda: refaz o que foi guardado
const MANUAL = 'nucleo/edicao/MANUAL.md'

const dirVideo = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video)
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'edicao')
const dirPecas = (id, pasta) => join(pasta, id, 'src', 'pecas')
const lerJson = (arquivo, padrao) => readFile(arquivo, 'utf8').then((t) => JSON.parse(t)).catch(() => padrao)
const gravarJson = (arquivo, dados) => writeFile(arquivo, JSON.stringify(dados, null, 2) + '\n')
const sha = (t) => createHash('sha1').update(t).digest('hex').slice(0, 16)
const nome2 = (n) => String(n + 1).padStart(2, '0')
const relativo = (p) => p.replace(/\\/g, '/').replace(RAIZ.replace(/\\/g, '/'), '')
const rodandoAgora = new Set()

async function gravarEstado(dir, mudanca) {
  const atual = await lerJson(join(dir, 'estado.json'), {})
  await gravarJson(join(dir, 'estado.json'), { ...atual, ...mudanca, atualizado: new Date().toISOString() })
}

// ---------------------------------------------------------------- biblioteca de peças do canal
async function lerPecas(id, pasta) {
  const raiz = dirPecas(id, pasta)
  const lista = []
  for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
    if (!e.isDirectory() || !existsSync(join(raiz, e.name, 'peca.tsx'))) continue
    const meta = await lerJson(join(raiz, e.name, 'peca.json'), {})
    lista.push({ id: e.name, nome: meta.nome ?? e.name, descricao: meta.descricao ?? '', motor: meta.motor ?? 'remotion', tecnica: meta.tecnica ?? '', estado: meta.estado ?? 'candidata', origem: meta.origem ?? null, usos: meta.usos ?? [] })
  }
  return lista
}

// O registro que o Remotion importa é gerado a partir das pastas: o subagente só cria a pasta.
async function regenerarRegistro(id, pasta) {
  const pecas = await lerPecas(id, pasta)
  const linhas = pecas.map((p, i) => `import * as p${i} from './${p.id}/peca'`)
  const corpo = pecas.map((p, i) => `  '${p.id}': { Peca: p${i}.Peca, meta: p${i}.meta },`)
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
  const promovidas = []
  for (const p of await lerPecas(id, pasta)) {
    const arquivo = join(dirPecas(id, pasta), p.id, 'peca.json')
    if (p.estado === 'candidata' && p.origem?.video === video) {
      if (usadas.has(p.id)) {
        await gravarJson(arquivo, { ...(await lerJson(arquivo, {})), estado: 'disponivel', usos: [{ video, em: new Date().toISOString() }] })
        promovidas.push(p.id)
      } else await rm(join(dirPecas(id, pasta), p.id), { recursive: true, force: true })
    } else if (p.estado === 'disponivel' && usadas.has(p.id) && !p.usos.some((u) => u.video === video)) {
      await gravarJson(arquivo, { ...(await lerJson(arquivo, {})), usos: [...p.usos, { video, em: new Date().toISOString() }] })
    }
  }
  await regenerarRegistro(id, pasta)
  return promovidas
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

// ---------------------------------------------------------------- Claude (Opus) com ferramentas, para criar dados e peças
function pedirAoClaude(prompt, { escrever = [], minutos = 25 } = {}) {
  return new Promise((ok, falha) => {
    const exe = existsSync(CLAUDE_EXE) ? CLAUDE_EXE : 'claude'
    const permitidos = ['Read', 'Glob', 'Grep', ...escrever.map((p) => `Edit(${p}/**)`)]
    const args = ['-p', '--model', 'claude-opus-5-5', '--effort', 'medium', '--setting-sources', 'project', '--strict-mcp-config', '--tools', escrever.length ? 'Read,Glob,Grep,Write,Edit' : 'Read,Glob,Grep', '--permission-mode', 'dontAsk', '--allowedTools', permitidos.join(',')]
    const filho = spawn(exe, args, { cwd: RAIZ, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
    let saida = ''
    let erro = ''
    const limite = setTimeout(() => filho.kill(), minutos * 60_000)
    filho.stdout.setEncoding('utf8').on('data', (d) => (saida += d))
    filho.stderr.setEncoding('utf8').on('data', (d) => (erro = (erro + d).slice(-1500)))
    filho.on('error', (e) => (clearTimeout(limite), falha(e)))
    filho.on('close', (c) => {
      clearTimeout(limite)
      if (c === 0) return ok(saida)
      falha(new Error((erro.trim() || saida.trim()).split('\n').pop()?.slice(0, 300) || `o Claude parou com código ${c}`))
    })
    filho.stdin.end(prompt)
  })
}

// ---------------------------------------------------------------- material do vídeo (public/)
async function prepararMaterial(id, video, pasta, dir, direcao, config) {
  const pub = join(dir, 'public')
  for (const sub of ['img', 'vid', 'fonts', 'esfera']) await mkdir(join(pub, sub), { recursive: true })
  const fonte = [config.fonte, 'C:/Windows/Fonts/comicbd.ttf', 'C:/Windows/Fonts/arialbd.ttf'].find((f) => f && existsSync(f))
  if (!fonte) throw new Error('Não achei o arquivo da fonte do canal ([video] fonte no canal.toml).')
  await copyFile(fonte, join(pub, 'fonts', 'fonte.ttf'))
  const ids = [...new Set(direcao.capitulos.flatMap((c) => c.takes.map((t) => t.item)).filter(Boolean))]
  const itens = new Map((await itensDoAcervo(id, ids, pasta)).map((i) => [i.id, i]))
  const midias = {}
  for (const item of ids) {
    const meta = itens.get(item)
    const origem = (await caminhoDoItem(id, item, 'arquivo', pasta))?.caminho
    if (!meta || !origem || !existsSync(origem)) continue
    const base = { descricao: meta.descricao ?? '', etiquetas: meta.etiquetas ?? [], largura: meta.largura, altura: meta.altura }
    if (meta.tipo === 'video') {
      const destino = `vid/${item}.mp4`
      if (!existsSync(join(pub, destino))) await copyFile(origem, join(pub, destino))
      midias[item] = { arquivo: destino, tipo: 'video', duracao: meta.duracao, ...base }
    } else {
      const destino = `img/${item}.jpg`
      if (!existsSync(join(pub, destino))) await sharp(origem, { failOn: 'none' }).rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toFile(join(pub, destino))
      midias[item] = { arquivo: destino, tipo: 'imagem', ...base }
    }
  }
  // Esfera de cada capítulo: o mesmo círculo da capa, com o anel, para o vídeo usar como marca do capítulo.
  const esferas = {}
  for (const c of direcao.capitulos) {
    const png = await esferaDoCapitulo(id, video, c.titulo, 512, pasta).catch(() => null)
    if (png) {
      await writeFile(join(pub, 'esfera', `cap-${nome2(c.n)}.png`), png)
      esferas[c.n] = `esfera/cap-${nome2(c.n)}.png`
    }
  }
  // Câmera da capa: a capa em alta resolução e, por capítulo, de onde a câmera parte e onde fecha.
  const cameras = {}
  const cam = await cameraDaCapa(id, video, pasta).catch(() => null)
  if (cam) {
    await mkdir(join(pub, 'capa'), { recursive: true })
    await copyFile(cam.arquivo, join(pub, 'capa', 'capa.png'))
    const sem = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    let anterior = null
    for (const c of direcao.capitulos) {
      const it = cam.itens.find((i) => i.tem && sem(i.nome) === sem(nomeDoCapitulo(c.titulo, cam.nomes)))
      if (!it) continue
      // A câmera cobre o trecho de abertura (nome + epíteto) e some em fusão até o começo do trecho seguinte.
      const abertura = c.takes[0]?.situacao === 'capa' ? c.takes[0] : null
      const ate = abertura ? (c.takes[1]?.inicio ?? abertura.fim + 0.3) : 0
      const movimento = Math.min(8, Math.max(anterior ? 1.0 : 1.2, ate - 0.35))
      cameras[c.n] = { imagem: 'capa/capa.png', fundo: cam.fundo, zoom: cam.zoom, para: { x: it.x, y: it.y }, de: anterior ? { x: anterior.x, y: anterior.y, zoom: cam.zoom } : null, duracao: Math.round((movimento + 0.35) * 100) / 100 }
      anterior = it
    }
  }
  return { midias, esferas, cameras, versaoCapa: cam?.versao ?? 0, nomesDaCapa: cam?.nomes ?? [] }
}

// Trocas de imagem/vídeo feitas pelo Felipe depois do Diretor: trocar o arquivo nas cenas é mecânico, não precisa do Claude.
// meta.itens guarda qual item cada trecho tinha quando o Diretor montou; o que mudou é trocado (imagem por imagem, vídeo por vídeo) em todo texto igual ao caminho antigo.
const trocarTextos = (valor, mapa) => {
  if (typeof valor === 'string') return mapa.get(valor) ?? valor
  if (Array.isArray(valor)) return valor.map((v) => trocarTextos(v, mapa))
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, trocarTextos(v, mapa)]))
  return valor
}
async function aplicarTrocas(c, dirCap, midias) {
  const meta = await lerJson(join(dirCap, 'meta.json'), null)
  const linha = await lerJson(join(dirCap, 'linha.json'), null)
  if (!meta || !linha) return { trocadas: 0, precisaDoClaude: 0 }
  const agora = Object.fromEntries(c.takes.filter((t) => t.situacao !== 'capa').map((t) => [t.id, t.item ?? null]))
  if (!meta.itens) { await gravarJson(join(dirCap, 'meta.json'), { ...meta, itens: agora }); return { trocadas: 0, precisaDoClaude: 0 } }
  const mapa = new Map()
  let precisaDoClaude = 0
  let convertidas = 0
  const novos = { ...meta.itens }
  for (const [tid, atual] of Object.entries(agora)) {
    const antes = meta.itens[tid] ?? null
    if (antes === atual) continue
    const trecho = c.takes.find((x) => x.id === tid)
    if (antes && atual && midias[atual]) {
      const velho = [`img/${antes}.jpg`, `vid/${antes}.mp4`].find((p) => JSON.stringify(linha).includes(JSON.stringify(p).slice(1, -1)))
      if (velho && velho.split('/')[0] === midias[atual].arquivo.split('/')[0]) { mapa.set(velho, midias[atual].arquivo); novos[tid] = atual; continue }
    }
    // Troca de tipo (sem imagem ↔ imagem/vídeo, imagem ↔ vídeo): as cenas que começam dentro do trecho viram peças base do sistema.
    const dentro = (x) => trecho && x.inicio >= trecho.inicio - 0.3 && x.inicio < trecho.fim - 0.05
    const velhos = antes ? [`img/${antes}.jpg`, `vid/${antes}.mp4`] : []
    const alvo = linha.cenas.map((x, i) => [x, i]).filter(([x]) => dentro(x) && (antes ? ['imagem', 'video'].includes(x.peca) && Object.values(x.props).some((v) => velhos.includes(v)) : x.peca === 'sem-imagem'))
    if (alvo.length && (atual ? midias[atual] : true)) {
      for (const [x, i] of alvo) linha.cenas[i] = atual ? cenaBase(x, midias[atual].tipo === 'video' ? 'video' : 'imagem', midias[atual].arquivo) : cenaBase(x, 'sem-imagem', '', trecho.personagem ?? '')
      convertidas += alvo.length
      novos[tid] = atual
      continue
    }
    precisaDoClaude++
  }
  if (!mapa.size && !convertidas) return { trocadas: 0, precisaDoClaude }
  await gravarJson(join(dirCap, 'linha.json'), trocarTextos(linha, mapa))
  await gravarJson(join(dirCap, 'meta.json'), { ...meta, itens: novos })
  return { trocadas: mapa.size + convertidas, precisaDoClaude }
}

// ---------------------------------------------------------------- identidade e capítulos
const arrumarIdentidade = (bruta, config) => ({
  nome: String(bruta.nome ?? 'Identidade do vídeo').slice(0, 80),
  paleta: Object.fromEntries(Object.entries(bruta.paleta ?? {}).filter(([, v]) => typeof v === 'string').slice(0, 12)),
  fonte: { arquivo: 'fonts/fonte.ttf', familia: config.familia ?? 'FontePadrao' }, // fixa: a fonte padrão do canal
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

async function fazerIdentidade({ id, video, pasta, canal, direcao, pecas }) {
  const resumo = direcao.capitulos.map((c) => `- ${c.titulo}: ${c.takes.map((t) => t.intencao).join(' / ').slice(0, 500)}`).join('\n')
  const prompt = `Você é o Diretor de edição de um vídeo do canal "${canal.nome}" (assunto: ${canal.roteiro?.assunto ?? 'não informado'}). Leia ${MANUAL} e defina a IDENTIDADE VISUAL deste vídeo: o jeito dele, que faz o vídeo parecer um só do começo ao fim.

Antes, leia ${relativo(join('canais', id, 'referencias', 'folha_estilo.md'))} e, se quiser mais detalhe, as análises em ${relativo(join('canais', id, 'referencias'))}/<video>/analise.md, além de ${relativo(join('canais', id, 'CLAUDE.md'))}. Elas são repertório: escolha a direção (não copie) e crie a sua identidade, com personalidade própria.

Peças que a biblioteca já tem:
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie em relação a elas):
${await resumoDoHistorico(id, pasta)}

O que este vídeo mostra, por capítulo:
${resumo}

Restrições fixas: a fonte é a padrão do canal (Comic Sans Bold, já embutida), 1920x1080 a 60 fps.
Responda SOMENTE com JSON válido:
{"nome":"nome curto da identidade","paleta":{"fundo":"#hex","texto":"#hex","destaque":"#hex","apoio":"#hex"},"movimento":"como as coisas se mexem (velocidade, curvas, tipos de entrada e saída)","ritmo":"cadência dos cortes e quando acelerar ou segurar","tecnicas":["técnicas da folha que vai priorizar, em suas palavras"],"notas":"o que o diferencia e o que evitar"}`
  const bruto = await pedirAoClaude(prompt, { minutos: 12 })
  const ini = bruto.indexOf('{')
  const fim = bruto.lastIndexOf('}')
  if (ini < 0) throw new Error('O Diretor não devolveu a identidade.')
  return arrumarIdentidade(JSON.parse(bruto.slice(ini, fim + 1)), canal.video ?? {})
}

function promptDoCapitulo({ id, video, canal, esfera, camera, capitulo, posicao, total, notas, trechos, identidade, pecas, historicoTexto, dirRel, erro }) {
  return `Você é um subagente do Diretor de edição de um vídeo do canal "${canal.nome}". Sua tarefa: montar o capítulo "${capitulo.titulo}" (${capitulo.duracao.toFixed(2)} s). Leia ${MANUAL} primeiro: ele diz o formato da linha do tempo, como criar peças e as regras.

Regras do canal (OBRIGATÓRIAS, valem mais que a folha de estilo e que a identidade): leia canais/${id}/CLAUDE.md e canais/${id}/regras.md e cumpra tudo que estiver ali.
${esfera ? `Esfera deste capítulo (PNG com fundo vazado, círculo com o anel do canal): ${esfera} (em public/; use com staticFile). Se as regras do canal pedem a esfera, é essa.` : 'Este capítulo não tem esfera (sem arte na capa): não invente uma.'}

Identidade deste vídeo (siga; é o que dá unidade ao vídeo):
${JSON.stringify(identidade, null, 2)}

Peças disponíveis (leia o código das que quiser reaproveitar, em canais/${id}/src/pecas/<id>/peca.tsx; "imagem", "video" e "sem-imagem" são do sistema (video: props { video: "vid/<id>.mp4", videoInicio, zoomDe, zoomAte, focoX, focoY })):
${resumoDaBiblioteca(pecas, video)}

Sequência de peças dos vídeos recentes (varie ordem e ritmo em relação a elas):
${historicoTexto}

Referências de estilo: ${relativo(join('canais', id, 'referencias', 'folha_estilo.md'))} (repertório) e as análises ${relativo(join('canais', id, 'referencias'))}/<video>/analise.md. Use a intenção das técnicas e varie; de vez em quando invente uma peça sua.

Direção aprovada deste capítulo (o que aparece em cada trecho; os tempos são em segundos desde o começo do capítulo; "midia.arquivo" é o caminho dentro de public/ do vídeo):
${JSON.stringify(trechos, null, 1)}

Posição: capítulo ${posicao + 1} de ${total}. ${camera ? `Este capítulo abre com a câmera da capa (feita pelo sistema, por cima do seu trabalho): nos primeiros ${camera.duracao.toFixed(1)} s a capa inteira aparece com zoom no ícone deste capítulo e, nos últimos 0,35 s, some em fusão revelando a página. O trecho "capa" (o nome e o epíteto) é só dela: não ponha cena nele. Não ponha nada importante nesse intervalo e não crie campo "entrada" (ignorado): a primeira cena deve estar boa quando a câmera sair, em ${(camera.duracao - 0.35).toFixed(2)} s.` : posicao > 0 ? 'Ele pode ter uma entrada de capítulo (campo opcional "entrada" no linha.json, veja o manual): o capítulo anterior sai enquanto este entra, durante o começo dele.' : 'É o primeiro: não tem entrada de capítulo.'}
${notas ? `\nPedidos do Felipe para este vídeo (valem mais que a identidade e que a folha de estilo, e se aplicam ao que cada um disser respeito):\n${notas}\n` : ''}
Tempo das trocas: qualquer troca de imagem, de layout ou de efeito num trecho novo começa no instante em que a primeira palavra desse trecho é dita (o campo "inicio" do trecho), nunca no meio da frase anterior nem depois do começo da nova. Se quiser sobreposição suave, a cena nova começa no "inicio" do trecho e a anterior termina um pouco depois.

Entregue gravando o arquivo ${dirRel}/linha.json (formato do manual). Peças novas vão em canais/${id}/src/pecas/<id-novo>/ (peca.tsx e peca.json); outro capítulo pode estar sendo montado ao mesmo tempo, então o id de toda peça nova termina com -c${nome2(posicao)} (ex.: dossie-pagina-c${nome2(posicao)}) para não colidir, e não mexa em peças de outros capítulos.${erro ? `\n\nATENÇÃO: a versão anterior deu este erro e precisa ser corrigida (corrija a linha do tempo e/ou as peças):\n${erro}` : ''}
Ao terminar, responda só "pronto".`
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

// Compila o projeto Remotion do canal: pega erro de sintaxe e de import antes do render.
async function compilar(id, pasta) {
  try {
    await esbuild.build({ absWorkingDir: join(pasta, id), entryPoints: ['src/index.ts'], outdir: 'nao-grava', write: false, bundle: true, jsx: 'automatic', logLevel: 'silent', loader: { '.ttf': 'file', '.png': 'file', '.jpg': 'file', '.svg': 'file' } })
    return null
  } catch (e) {
    return (e.errors ?? []).slice(0, 5).map((x) => `${x.location?.file ?? ''}:${x.location?.line ?? ''} ${x.text}`).join('\n') || e.message
  }
}

const hashDasPecas = async (id, pasta, linha) => {
  const soma = createHash('sha1')
  for (const peca of [...new Set(linha.cenas.map((c) => c.peca))].sort()) {
    const arquivo = join(dirPecas(id, pasta), peca, 'peca.tsx')
    if (existsSync(arquivo)) soma.update(await readFile(arquivo))
  }
  return soma.digest('hex').slice(0, 12)
}

// Capítulos com mudança ainda sem render: edição de cena à mão (editados.json) e imagem trocada na Direção (item diferente do que o Diretor montou).
async function editadosDe(id, video, pasta, dir) {
  const lista = new Set(await lerJson(join(dir, 'editados.json'), []))
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  for (const c of direcao?.capitulos ?? []) {
    const meta = await lerJson(join(dir, `cap-${nome2(c.n)}`, 'meta.json'), null)
    if (!meta?.itens) continue
    if (c.takes.some((t) => t.situacao !== 'capa' && (t.item ?? null) !== (meta.itens[t.id] ?? null))) lista.add(c.n)
  }
  return [...lista].sort((a, b) => a - b)
}

// ---------------------------------------------------------------- orquestração
export async function verRascunho(id, formato, video, pasta = PASTA_CANAIS) {
  const v = await verVideo(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const estado = await lerJson(join(dir, 'estado.json'), { etapa: 'vazio' })
  const identidade = await lerJson(join(dir, 'identidade.json'), null)
  const blocos = await lerJson(join(dir, 'blocos', 'blocos.json'), {})
  const capa = await lerJson(join(dirVideo(id, video, pasta), 'capa', 'capa.json'), { itens: [] })
  const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const capitulos = []
  for (const e of (await readdir(dir, { withFileTypes: true }).catch(() => [])).filter((x) => x.isDirectory() && x.name.startsWith('cap-')).sort((a, b) => a.name.localeCompare(b.name))) {
    const linha = await lerJson(join(dir, e.name, 'linha.json'), null)
    const n = Number(e.name.slice(4)) - 1
    if (linha) capitulos.push({ n, titulo: linha.titulo, duracao: linha.duracao, cenas: linha.cenas, entrada: linha.entrada ?? null, camera: capa.itens.some((i) => i.item && semAcento(i.nome) === semAcento(nomeDoCapitulo(linha.titulo, capa.itens.map((x) => x.nome)))), bloco: !!blocos[n] && existsSync(join(dir, 'blocos', `cap-${nome2(n)}.mp4`)) })
  }
  const gerando = rodandoAgora.has(`${id}/${video}`)
  const feito = await stat(join(dir, 'rascunho.mp4')).catch(() => null)
  const pecas = (await lerPecas(id, pasta)).filter((p) => p.origem?.video === video)
  return {
    etapa: gerando ? estado.etapa : estado.etapa === 'erro' ? 'erro' : feito && estado.etapa === 'pronta' ? 'pronta' : 'vazio',
    gerando, mensagem: estado.mensagem ?? '', erro: gerando ? '' : estado.erro ?? '', feitos: estado.feitos ?? 0, total: estado.total ?? 0,
    identidade, capitulos, pronta: !gerando && !!feito && estado.etapa === 'pronta', aprovada: v.atual > 2,
    numero: (await lerJson(join(dir, 'versao.json'), { n: feito ? 1 : 0 })).n ?? 0,
    versao: feito ? Math.round(feito.mtimeMs) : 0, segundos: Math.round(capitulos.reduce((s, c) => s + c.duracao, 0)),
    editados: await editadosDe(id, video, pasta, dir),
    pecasNovas: pecas.map((p) => ({ id: p.id, nome: p.nome, descricao: p.descricao })),
    tamanho: { largura: 1920, altura: 1080, fps: 60 },
  }
}

export async function gerarRascunho(id, formato, video, { refazer = null, tudo = false, semClaude = false } = {}, pasta = PASTA_CANAIS) {
  const direcao = await lerJson(join(dirVideo(id, video, pasta), 'direcao', 'direcao.json'), null)
  if (!direcao?.capitulos?.length) throw new ErroDeCanal('A direção ainda não está pronta: o rascunho parte dela.')
  const chave = `${id}/${video}`
  if (rodandoAgora.has(chave)) return verRascunho(id, formato, video, pasta)
  rodandoAgora.add(chave)
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  await gravarEstado(dir, { etapa: 'preparando', erro: '', mensagem: 'Preparando o material do vídeo', feitos: 0, total: direcao.capitulos.length })
  void produzir({ id, formato, video, pasta, dir, direcao, refazer, tudo, semClaude, chave })
  return verRascunho(id, formato, video, pasta)
}

async function produzir({ id, formato, video, pasta, dir, direcao, refazer, tudo, semClaude = false, chave }) {
  let marca = ''
  // Tudo que demora aparece na tela Fila: a montagem (Diretor, identidade, junção) como tarefa em paralelo; o render entra na fila única por conta própria.
  const tarefa = acompanhar({ nome: `Montagem do vídeo: ${video}`, canal: id, tipo: 'rascunho' })
  let erroFinal = ''
  const marcar = (texto) => { if (marca) limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, 'rascunho', texto) }
  const andar = async (etapa, mensagem, extra = {}) => { marcar(mensagem); tarefa.etapa(mensagem, extra.total ? Math.round(((extra.feitos ?? 0) / extra.total) * 100) : undefined); await gravarEstado(dir, { etapa, mensagem, ...extra }) }
  try {
    const canal = await ler(id, pasta)
    const config = canal.video ?? {}
    const fps = config.fps ?? 60
    await andar('preparando', 'Preparando o material do vídeo')
    const { midias, esferas, cameras, versaoCapa, nomesDaCapa } = await prepararMaterial(id, video, pasta, dir, direcao, config)
    await regenerarRegistro(id, pasta)
    const pub = join(dir, 'public')
    const dirRelBase = relativo(dir)

    // 1. identidade do vídeo
    let identidade = await lerJson(join(dir, 'identidade.json'), null)
    if (!identidade && semClaude) throw new Error('Este vídeo ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.')
    if (!identidade || (tudo && !semClaude)) {
      await andar('identidade', 'O Diretor está definindo a identidade do vídeo')
      identidade = await fazerIdentidade({ id, video, pasta, canal, direcao, pecas: await lerPecas(id, pasta) })
      await gravarJson(join(dir, 'identidade.json'), identidade)
    }
    const hIdentidade = sha(JSON.stringify(identidade))

    // 2. um subagente por capítulo, até 2 ao mesmo tempo. A conversa com o Claude (o que demora) roda em paralelo; carimbar peças novas,
    //    regenerar o registro, conferir e compilar são feitos um de cada vez (compartilham a biblioteca e o registro de peças).
    const capitulos = direcao.capitulos
    let feitos = 0
    const historicoTexto = await resumoDoHistorico(id, pasta)
    let notas = ''
    try { notas = (await readFile(join(dir, 'notas.txt'), 'utf8')).trim() } catch { /* sem pedidos */ }
    let vez = Promise.resolve()
    const umDeCada = (tarefa) => { const r = vez.then(tarefa); vez = r.catch(() => {}); return r }
    const montarCapitulo = async (c) => {
      const dirCap = join(dir, `cap-${nome2(c.n)}`)
      const hash = sha(`${JSON.stringify(c.takes.map((t) => [t.item ? 1 : 0, t.inicio, t.fim, t.situacao === 'capa' ? 'capa' : t.situacao === 'nao_encontrado' ? 'n' : 's', t.texto]))}|${hIdentidade}|${VERSAO_DO_DIRETOR}|${notas}|${cameras[c.n] ? cameras[c.n].duracao : 0}`)
      const guardado = await lerJson(join(dirCap, 'meta.json'), null)
      const temLinha = existsSync(join(dirCap, 'linha.json'))
      if (guardado?.hash === hash && temLinha && !tudo && c.n !== refazer) {
        const r = await aplicarTrocas(c, dirCap, midias)
        if (r.trocadas) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${r.trocadas} imagem(ns)/vídeo(s) trocado(s) direto nas cenas, sem o Claude`, 'info', pasta)
        if (r.precisaDoClaude) await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": ${r.precisaDoClaude} trecho(s) mudaram de um jeito que só o Diretor refaz (ex.: de sem imagem para com imagem); seguem como estavam`, 'aviso', pasta)
        feitos++
        return
      }
      // Sem o Claude (pedido do Felipe, ou cota esgotada): o que já foi montado segue para o render como está.
      if (semClaude && temLinha) { await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": mudanças de estrutura ficam para quando o Diretor puder rodar; render com o que já existe`, 'aviso', pasta); feitos++; return }
      if (semClaude) throw new Error(`O capítulo "${c.titulo}" ainda não foi montado pelo Diretor: o primeiro rascunho precisa do Claude.`)
      const linhaAnterior = temLinha ? await readFile(join(dirCap, 'linha.json'), 'utf8') : null
      await andar('capitulos', `O Diretor está montando os capítulos (${feitos}/${capitulos.length}): ${c.titulo}`, { feitos, total: capitulos.length })
      await mkdir(dirCap, { recursive: true })
      const trechos = c.takes.map((t) => ({
        id: t.id, inicio: t.inicio, fim: t.fim, texto: t.texto, palavras: [t.a, t.b], personagem: t.personagem, intencao: t.intencao, situacao: t.situacao,
        midia: t.item && midias[t.item] ? midias[t.item] : null,
        ...(t.item ? {} : { observacao: `Sem imagem/vídeo no acervo${t.personagem ? ` (${t.personagem})` : ''}: use a peça "sem-imagem" com o campo nome "${t.personagem ?? ''}".` }),
      }))
      let erro = ''
      let linha = null
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        await rm(join(dirCap, 'linha.json'), { force: true })
        try {
          await pedirAoClaude(promptDoCapitulo({ id, video, canal, esfera: esferas[c.n] ?? null, camera: cameras[c.n] ?? null, posicao: capitulos.indexOf(c), total: capitulos.length, notas, capitulo: { titulo: nomeDoCapitulo(c.titulo, nomesDaCapa), duracao: c.duracao }, trechos, identidade, pecas: await lerPecas(id, pasta), historicoTexto, dirRel: `${dirRelBase}/cap-${nome2(c.n)}`, erro }), { escrever: [`canais/${id}/src/pecas`, `${dirRelBase}/cap-${nome2(c.n)}`] })
        } catch (e) {
          if (linhaAnterior == null) throw e
          await writeFile(join(dirCap, 'linha.json'), linhaAnterior)
          await registrarAtividade(id, formato, video, `Capítulo "${c.titulo}": o Diretor não pôde rodar (${String(e.message).split('\n')[0].slice(0, 140)}); render com a montagem que já existia`, 'aviso', pasta)
          feitos++
          return
        }
        const { problemas, compilacao } = await umDeCada(async () => {
          await carimbarNovas(id, video, pasta)
          const pecas = await regenerarRegistro(id, pasta)
          linha = await lerJson(join(dirCap, 'linha.json'), null)
          const problemas = validarLinha(linha, { capitulo: { duracao: c.duracao }, pecasIds: new Set(['sem-imagem', 'imagem', 'video', ...pecas.map((p) => p.id)]), pub, inicios: trechos.map((t) => t.inicio) })
          return { problemas, compilacao: problemas.length ? null : await compilar(id, pasta) }
        })
        erro = problemas.join('\n') || (compilacao ? `Erro de compilação:\n${compilacao}` : '')
        if (!erro) break
        if (tentativa === 2) throw new Error(`O capítulo "${c.titulo}" não passou na conferência: ${erro.split('\n')[0]}`)
      }
      linha = { titulo: nomeDoCapitulo(c.titulo, nomesDaCapa), duracao: c.duracao, ...linha }
      await gravarJson(join(dirCap, 'linha.json'), linha)
      await gravarJson(join(dirCap, 'meta.json'), { hash, em: new Date().toISOString(), itens: Object.fromEntries(c.takes.filter((t) => t.situacao !== 'capa').map((t) => [t.id, t.item ?? null])) })
      feitos++
    }
    const filaDeCapitulos = [...capitulos]
    let falhaDoDiretor = null
    const trabalhadorDoDiretor = async () => {
      for (let c = filaDeCapitulos.shift(); c && !falhaDoDiretor; c = filaDeCapitulos.shift()) {
        try { await montarCapitulo(c) } catch (e) { falhaDoDiretor = falhaDoDiretor ?? e }
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, capitulos.length) }, trabalhadorDoDiretor))
    if (falhaDoDiretor) throw falhaDoDiretor

    // 3. render por capítulo (fila única: é pesado) e emenda
    await mkdir(join(dir, 'blocos'), { recursive: true })
    const blocos = await lerJson(join(dir, 'blocos', 'blocos.json'), {})
    const { renderBloco } = await import(pathToFileURL(join(RAIZ, 'motores', 'remotion', 'render.mjs')).href)
    const { juntar } = await import(pathToFileURL(join(RAIZ, 'motores', 'comum', 'video.mjs')).href)
    const arquivosDosBlocos = []
    let renderizados = 0
    await mkdir(join(pub, 'transicao'), { recursive: true })
    for (const [pos, c] of capitulos.entries()) {
      const dirCap = join(dir, `cap-${nome2(c.n)}`)
      let linha = await lerJson(join(dirCap, 'linha.json'), null)
      const saida = join(dir, 'blocos', `cap-${nome2(c.n)}.mp4`)
      arquivosDosBlocos.push(saida)
      // A entrada deslizante usa o último quadro do capítulo anterior: o hash do anterior entra no deste.
      const ant = pos > 0 && linha?.entrada && !cameras[c.n] ? capitulos[pos - 1] : null
      const anteriorPng = ant ? `transicao/fim-cap-${nome2(ant.n)}.png` : null
      const hash = async () => sha(`${JSON.stringify(linha)}|${hIdentidade}|${await hashDasPecas(id, pasta, linha)}|${ant ? blocos[ant.n] : ''}|${JSON.stringify(cameras[c.n] ?? null)}|${cameras[c.n] ? versaoCapa : 0}`)
      const guardarFim = async () => { if (!existsSync(saida)) return; try { await ultimoQuadro(saida, join(pub, 'transicao', `fim-cap-${nome2(c.n)}.png`)) } catch { /* só atrapalha a transição do próximo */ } }
      if (blocos[c.n] === (await hash()) && existsSync(saida)) { if (!existsSync(join(pub, 'transicao', `fim-cap-${nome2(c.n)}.png`))) await guardarFim(); renderizados++; continue }
      await andar('renderizando', `Renderizando o capítulo "${c.titulo}" (${renderizados}/${capitulos.length}) em 1080p`, { feitos: renderizados, total: capitulos.length })
      const quadros = Math.ceil(linha.duracao * fps)
      let tentativa = 0
      for (;;) {
        try {
          const props = { fps, identidade, capitulo: linha, ...(cameras[c.n] ? { camera: cameras[c.n] } : {}), ...(anteriorPng && existsSync(join(pub, anteriorPng)) ? { anterior: anteriorPng } : {}) }
          await enfileirar(async (fila) => {
            fila.etapa(`Capítulo "${c.titulo}": ${quadros} quadros`, null)
            await renderBloco({ canal: join(pasta, id), composicao: 'Capitulo', de: 0, ate: quadros - 1, saida, props, publico: pub })
          }, { nome: `Rascunho: ${c.titulo}`, canal: id, tipo: 'render' })
          break
        } catch (e) {
          if (++tentativa >= 2 || semClaude) throw new Error(`O render do capítulo "${c.titulo}" falhou: ${e.message.split('\n')[0].slice(0, 240)}`)
          // Erro de render quase sempre é de uma peça: o subagente corrige e o render roda de novo.
          await andar('capitulos', `Corrigindo o capítulo "${c.titulo}" depois de erro no render`)
          await pedirAoClaude(`Você é subagente do Diretor de edição do canal "${canal.nome}". O render do capítulo "${c.titulo}" falhou com:\n${e.message.slice(-1800)}\n\nLeia ${MANUAL}, ${dirRelBase}/cap-${nome2(c.n)}/linha.json e as peças que ele usa em canais/${id}/src/pecas/, e corrija o que causou o erro (peça e/ou linha do tempo). Mantenha a intenção do capítulo. Responda só "pronto".`, { escrever: [`canais/${id}/src/pecas`, `${dirRelBase}/cap-${nome2(c.n)}`] })
          await regenerarRegistro(id, pasta)
          linha = await lerJson(join(dirCap, 'linha.json'), linha)
        }
      }
      blocos[c.n] = await hash()
      await guardarFim()
      await gravarJson(join(dir, 'blocos', 'blocos.json'), blocos)
      renderizados++
    }

    await andar('juntando', 'Juntando os capítulos e a voz guia')
    const bruto = join(dir, 'sem-audio.mp4')
    juntar(arquivosDosBlocos, bruto)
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
    // Versão do rascunho: cada vez que um vídeo novo sai (v1 = o do sistema; as seguintes vêm de montar ou renderizar de novo).
    const nv = ((await lerJson(join(dir, 'versao.json'), { n: 0 })).n ?? 0) + 1
    await gravarJson(join(dir, 'versao.json'), { n: nv, em: new Date().toISOString() })
    await registrarAtividade(id, formato, video, `Rascunho v${nv} pronto`, 'ok', pasta)
    await gravarEstado(dir, { etapa: 'pronta', mensagem: '', erro: '', feitos: capitulos.length, total: capitulos.length })
    const novas = (await lerPecas(id, pasta)).filter((p) => p.origem?.video === video).length
    await registrarAtividade(id, formato, video, `Rascunho pronto: ${capitulos.length} ${capitulos.length === 1 ? 'capítulo' : 'capítulos'} em 1080p${novas ? `, ${novas} peça(s) nova(s) criada(s) pelo Diretor` : ''}`, 'ok', pasta)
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

async function marcarEditado(dir, n) {
  const arq = join(dir, 'editados.json')
  const lista = new Set(await lerJson(arq, []))
  lista.add(n)
  await gravarJson(arq, [...lista])
}

async function prepararMidiaDoItem(id, pasta, dir, item) {
  const pub = join(dir, 'public')
  await mkdir(join(pub, 'img'), { recursive: true })
  await mkdir(join(pub, 'vid'), { recursive: true })
  const meta = (await itensDoAcervo(id, [item], pasta))[0]
  const origem = (await caminhoDoItem(id, item, 'arquivo', pasta))?.caminho
  if (!meta || !origem || !existsSync(origem)) throw new ErroDeCanal('Essa mídia não está mais no acervo.')
  if (meta.tipo === 'video') {
    const destino = `vid/${item}.mp4`
    if (!existsSync(join(pub, destino))) await copyFile(origem, join(pub, destino))
    return destino
  }
  if (meta.tipo !== 'imagem') throw new ErroDeCanal('Só imagem ou vídeo servem para a cena.')
  const destino = `img/${item}.jpg`
  if (!existsSync(join(pub, destino))) await sharp(origem, { failOn: 'none' }).rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toFile(join(pub, destino))
  return destino
}

// Cena simples com uma mídia (ou sem ela): as peças base do sistema. Serve para trocar sem imagem por imagem, imagem por vídeo e vice-versa.
function cenaBase(cena, tipo, arquivo, nome = '') {
  const { peca: _p, props: _o, ...resto } = cena
  if (tipo === 'imagem') return { ...resto, peca: 'imagem', props: { imagem: arquivo, zoomDe: 1, zoomAte: 1.06, focoX: 0.5, focoY: 0.4 } }
  if (tipo === 'video') return { ...resto, peca: 'video', props: { video: arquivo, videoInicio: 0, zoomDe: 1, zoomAte: 1.04, focoX: 0.5, focoY: 0.5 } }
  return { ...resto, peca: 'sem-imagem', props: { nome } }
}

// Troca o tipo da cena: sem imagem, imagem simples ou vídeo simples (peças base). A cena perde o layout próprio; início, fim e camada ficam.
export async function converterCena(id, formato, video, capitulo, cenaId, { para, item, nome }, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar para editar.')
  if (!['imagem', 'video', 'sem-imagem'].includes(para)) throw new ErroDeCanal('Tipo de cena inválido.')
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  const i = linha?.cenas?.findIndex((x) => x.id === cenaId) ?? -1
  if (i < 0) throw new ErroDeCanal('Essa cena não existe.')
  let arquivo = ''
  if (para !== 'sem-imagem') {
    if (!/^[0-9a-f]{12}$/.test(String(item))) throw new ErroDeCanal('Escolha a imagem ou o vídeo do acervo.')
    arquivo = await prepararMidiaDoItem(id, pasta, dir, item)
    if ((para === 'imagem') !== arquivo.startsWith('img/')) throw new ErroDeCanal(para === 'imagem' ? 'Isso é um vídeo: escolha "Vídeo".' : 'Isso é uma imagem: escolha "Imagem".')
  }
  linha.cenas[i] = cenaBase(linha.cenas[i], para, arquivo, String(nome ?? '').slice(0, 80))
  await gravarJson(arq, linha)
  await marcarEditado(dir, capitulo)
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: cena virou ${para === 'sem-imagem' ? 'sem imagem' : para === 'imagem' ? 'imagem simples' : 'vídeo simples'}`, 'info', pasta)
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
  for (const [campo, valor] of Object.entries(mudanca.props ?? {})) {
    if (!(campo in cena.props)) throw new ErroDeCanal(`A cena não tem o campo "${campo}".`)
    if (tipoDe(valor) !== tipoDe(cena.props[campo])) throw new ErroDeCanal(`O campo "${campo}" é ${tipoDe(cena.props[campo])}.`)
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
  if (mudanca.inicio !== undefined) cena.inicio = Number(mudanca.inicio)
  if (mudanca.fim !== undefined) cena.fim = Number(mudanca.fim)
  if (!(cena.inicio >= 0 && cena.fim > cena.inicio && cena.fim <= linha.duracao + 0.01)) throw new ErroDeCanal(`Tempos inválidos: a cena precisa ficar entre 0 e ${linha.duracao.toFixed(1)} s, com início antes do fim.`)
  await gravarJson(arq, linha)
  await marcarEditado(dir, capitulo)
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: cena "${cena.peca}" editada à mão`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
}

// entrada: { tipo: 'deslizar'|'fusao', de, duracao } ou null para corte seco.
export async function editarEntrada(id, formato, video, capitulo, entrada, pasta = PASTA_CANAIS) {
  if (rodandoAgora.has(`${id}/${video}`)) throw new ErroDeCanal('O rascunho está sendo feito agora: espere terminar para editar.')
  const dir = dirDe(id, video, pasta)
  const arq = join(dir, `cap-${nome2(capitulo)}`, 'linha.json')
  const linha = await lerJson(arq, null)
  if (!linha) throw new ErroDeCanal('Esse capítulo ainda não foi montado.')
  if (entrada) {
    if (!['deslizar', 'fusao'].includes(entrada.tipo)) throw new ErroDeCanal('Entrada inválida.')
    const de = ['direita', 'esquerda', 'cima', 'baixo'].includes(entrada.de) ? entrada.de : 'direita'
    linha.entrada = { tipo: entrada.tipo, de, duracao: Math.min(1, Math.max(0.3, Number(entrada.duracao) || 0.7)) }
  } else delete linha.entrada
  await gravarJson(arq, linha)
  await marcarEditado(dir, capitulo)
  await registrarAtividade(id, formato, video, `Capítulo ${capitulo + 1}: entrada do capítulo editada à mão`, 'info', pasta)
  return verRascunho(id, formato, video, pasta)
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
