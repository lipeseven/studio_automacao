// Passo 3 da esteira: direção. Dois trabalhos, nesta ordem:
//  1. Alinhamento: o áudio da voz guia vira tempos por palavra, presos às palavras do roteiro (Whisper na placa, pela fila única).
//  2. Diretor (Opus): lê cada frase e diz o que deve aparecer; o sistema procura no acervo e dá a cada trecho uma situação
//     (validado, não validado, não encontrado). Nunca entrega o "menos pior" como certo: sem imagem, o trecho sai "[sem imagem/vídeo]".
// Núcleo sem assunto: o assunto e o estilo do canal vêm do canal.toml e dos arquivos do canal. O Felipe revisa e aprova o resultado.
// Guardado em dados/videos/<video>/direcao/: alinhamento/cap-NN.json, direcao.json e estado.json.
import { spawn } from 'node:child_process'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { caminhoDoItem, etiquetasDoAcervo, listarAcervo, baixarParaUso, aprovarItens, apagarNaoAprovados, itensDoAcervo } from '@studio/acervo'
import { criarTranca, gravarJson, lerJson, semAcento as sem, sha } from '@studio/base'
import { ErroDeCanal, ler, listar, PASTA_CANAIS, pastaDoEstilo } from '@studio/canais'
import { tipoDaCapa } from '@studio/capa'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, enfileirar } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { orientacaoDoBriefing, secoesDoRoteiro } from '@studio/roteiro'
import { limparRodando, marcarRodando, registrarAtividade, verVideo } from '@studio/videos'
import { vozesDoVideo } from '@studio/voz'
import { alinhar, frases } from './alinhar.mjs'
import { juntarTrechos, reaproveitarTrechos } from './reuso.mjs'
import { imagemDaPagina, lerAchados, lerAchadosEmLote, perguntarAoSonnet, perguntarEmLote, promptDaBusca, promptDaBuscaEmLote } from './internet.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PYTHON = join(RAIZ, '.venv', 'Scripts', 'python.exe')
const VERSAO_DO_DIRETOR = 2 // muda quando o prompt muda: refaz a direção guardada
const TRECHO_MAXIMO = 7 // segundos; trecho maior é dividido para a imagem mudar
const RUINS = new Set(['pagina branca', 'logo']) // meme, reação, print e documento NÃO são ruins na direção: servem a piadas e referências

const dirVideo = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video)
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'direcao')
const nomeCap = (n) => `cap-${String(n + 1).padStart(2, '0')}.json`

const comTranca = criarTranca()
const rodandoAgora = new Set()
const hashDaDirecao = (c, versao = VERSAO_DO_DIRETOR) => sha(`${c.vozHash}|${versao}`)
// Feita sobre a voz de agora, com qualquer versão do prompt: prompt novo não invalida sozinho um vídeo já montado.
const daVozDeAgora = (feito, c) => Array.from({ length: VERSAO_DO_DIRETOR }, (_, k) => hashDaDirecao(c, k + 1)).includes(feito.hash)

async function gravarEstado(dir, mudanca) {
  const atual = await lerJson(join(dir, 'estado.json'), {})
  await gravarJson(join(dir, 'estado.json'), { ...atual, ...mudanca, atualizado: new Date().toISOString() })
}

// ---------------------------------------------------------------- dados do vídeo
async function capitulosDoVideo(id, formato, video, pasta) {
  const texto = await readFile(join(dirVideo(id, video, pasta), 'roteiro', 'roteiro.md'), 'utf8').catch(() => '')
  const vozes = await vozesDoVideo(id, video, pasta)
  // Só a capa em grade tem câmera que cobre o nome do capítulo; com thumb, o trecho do nome ganha imagem como os outros.
  const comCamera = tipoDaCapa(await ler(id, pasta), formato, texto) === 'grade'
  return secoesDoRoteiro(texto).map((s, n) => ({ n, titulo: s.titulo ?? 'Roteiro', nTitulo: s.titulo && comCamera ? s.titulo.split(/\s+/).filter(Boolean).length : 0, palavras: (s.titulo ? [`${s.titulo}.`, ...s.paragrafos] : s.paragrafos).join(' ').split(/\s+/).filter(Boolean), vozHash: vozes.get(n)?.hash ?? null, audio: vozes.get(n)?.arquivo ?? null })).filter((c) => c.palavras.length)
}

// ---------------------------------------------------------------- 1. alinhamento
function rodarPython(trabalhos, aoProgresso) {
  return new Promise((ok, falha) => {
    const lista = join(RAIZ, 'dados', `alinhar-${process.pid}.json`)
    mkdir(join(RAIZ, 'dados'), { recursive: true })
      .then(() => writeFile(lista, JSON.stringify(trabalhos)))
      .then(() => {
        const filho = spawn(PYTHON, [fileURLToPath(new URL('./transcrever.py', import.meta.url)), lista], { cwd: RAIZ, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
        let saida = ''
        let erro = ''
        filho.stdout.setEncoding('utf8').on('data', (d) => {
          saida += d
          for (const m of d.matchAll(/^ok (\d+)/gm)) aoProgresso(Number(m[1]))
        })
        filho.stderr.setEncoding('utf8').on('data', (d) => (erro = (erro + d).slice(-1500)))
        filho.on('error', falha)
        filho.on('close', (c) => (rm(lista, { force: true }), c === 0 ? ok() : falha(new Error(erro.trim().split('\n').pop()?.slice(0, 300) || saida.trim().split('\n').pop() || `o Whisper parou com código ${c}`))))
      })
      .catch(falha)
  })
}

async function semAlinhamento(dir, capitulos) {
  const pasta2 = join(dir, 'alinhamento')
  await mkdir(pasta2, { recursive: true })
  const pendentes = []
  for (const c of capitulos) {
    const guardado = await lerJson(join(pasta2, nomeCap(c.n)), null)
    if (!(guardado && guardado.hash === c.vozHash)) pendentes.push(c)
  }
  return pendentes
}

async function alinharCapitulos(dir, pendentes, fila) {
  const pasta2 = join(dir, 'alinhamento')
  const trabalhos = []
  for (const c of pendentes) {
    if (!c.audio) throw new Error(`O capítulo "${c.titulo}" ainda não tem áudio da voz guia.`)
    trabalhos.push({ audio: c.audio, saida: join(pasta2, `.ouvido-${c.n}.json`) })
  }
  await esperarMemoria((texto) => fila?.etapa(texto, null))
  fila?.etapa(`Ouvindo o áudio (0/${pendentes.length})`, 0)
  await rodarPython(trabalhos, (feito) => fila?.etapa(`Ouvindo o áudio (${feito}/${pendentes.length})`, Math.round((feito / pendentes.length) * 100)))
  for (const [k, c] of pendentes.entries()) {
    const ouvido = await lerJson(trabalhos[k].saida, null)
    if (!ouvido) throw new Error(`O Whisper não devolveu o capítulo "${c.titulo}".`)
    const palavras = alinhar(c.palavras, ouvido.palavras, ouvido.duracao)
    const acertos = palavras.filter((p) => p.ok).length
    await gravarJson(join(pasta2, nomeCap(c.n)), { hash: c.vozHash, duracao: ouvido.duracao, acertos, total: palavras.length, palavras })
  }
}

// ---------------------------------------------------------------- 2. diretor
function promptDoDiretor({ canal, capitulo, frasesDoCap, nomesNoAcervo, orientacao = '' }) {
  const lista = frasesDoCap.map((f, i) => `[${i}] (${f.inicio.toFixed(1)}s a ${f.fim.toFixed(1)}s, ${(f.fim - f.inicio).toFixed(1)}s) ${f.texto}`).join('\n')
  return `Você é o Diretor de um vídeo do canal "${canal.nome}" (assunto: ${canal.roteiro?.assunto ?? 'não informado'}).
Sua tarefa: para o capítulo "${capitulo}", dizer o que deve APARECER na tela enquanto cada trecho da narração é falado. Você só decide o que aparece; outra parte do sistema procura a imagem ou o vídeo no acervo do canal.

Você tem no contexto as regras do canal (cumpra as que tocam à escolha das imagens) e o repertório de técnicas dele (se houver), só para ver como ele costuma usar imagens e vídeos: é repertório, não receita. Não precisa ler arquivo nenhum.

Regras:
- O roteiro dirige a escolha: leia o que a frase FAZ e mostre o que ela pede (quem é citado, o lugar, o objeto, a ideia). Seja específico: nome do personagem, lugar ou objeto.
- Descreva o que a frase pede MESMO que talvez não exista no acervo. Nunca troque por algo "parecido" só porque você acha que existe: se a frase fala de um personagem, o trecho é desse personagem.
- Agrupe frases seguidas num mesmo trecho quando o assunto visual é o mesmo (de..ate são índices de frases, inclusive). Cada trecho deve ficar entre 2 e ${TRECHO_MAXIMO} segundos; frase sozinha maior que isso pode ficar sozinha (o sistema divide). Todas as frases devem pertencer a algum trecho, em ordem, sem buracos.
- Varie: não repita a mesma ideia visual em trechos seguidos sem motivo.
- "personagem": o nome exato do personagem principal que a imagem deve mostrar, ou null se o trecho não é sobre um personagem específico (lugar, objeto, conceito).
- Memes e imagens de reação do acervo (há muitos): quem decide é o roteiro, sem cota nem frequência fixa. Quando a frase é uma piada, ironia, exagero, absurdo, referência da internet ou uma reação óbvia (ex.: "e sumiram sem deixar explicações" pede o meme do homem confuso), peça um meme em vez de uma imagem séria. Escreva "meme" na busca junto da emoção ou situação (\"meme espanto\", \"meme ironia\"). Frase séria ou de lore pesado não leva meme; frase que pede um leva, mesmo que apareçam vários seguidos ou nenhum no capítulo.
- "busca": 3 a 6 palavras-chave em português para procurar no acervo (lugar, objeto, clima), sem repetir o nome do personagem.
- "tipo": "imagem", "video" ou "qualquer". Peça "video" quando a frase é AÇÃO ou movimento que um vídeo mostra muito melhor que uma imagem parada (luta, ataque, transformação, explosão, perseguição, cena de cinemática); "qualquer" quando os dois servem; "imagem" para retrato, lugar parado, objeto e ideia.
- "intencao": uma frase curta sobre o que esse trecho mostra e por quê.
${nomesNoAcervo.length ? `\nNomes de personagem que o acervo usa (só para escrever os nomes do mesmo jeito; NÃO limite sua direção a eles): ${nomesNoAcervo.join(', ')}.\n` : ''}
${orientacao ? `\nBriefing do dono do canal para este vídeo (vale mais que o repertório; siga o que ele pede para cada fala e o que manda evitar):\n${orientacao}\n` : ''}
Frases do capítulo "${capitulo}":
${lista}

Responda SOMENTE com JSON válido, sem texto antes nem depois, neste formato:
{"takes":[{"de":0,"ate":1,"personagem":"Nome ou null","busca":"palavras chave","tipo":"imagem","intencao":"..."}]}`
}

function lerResposta(texto) {
  const ini = texto.indexOf('{')
  const fim = texto.lastIndexOf('}')
  if (ini < 0 || fim < ini) throw new Error('O Diretor não devolveu um JSON.')
  const dados = JSON.parse(texto.slice(ini, fim + 1))
  if (!Array.isArray(dados.takes)) throw new Error('O Diretor não devolveu os trechos.')
  return dados.takes
}

// A abertura do capítulo: nome + epíteto, ditos no começo da voz. A câmera da capa cobre esse trecho; o Diretor não escolhe imagem para ele.
function tomadaDeCapa(palavras, n) {
  if (!n || palavras.length <= n || palavras[0].i == null || palavras[n - 1].f == null) return null
  return { id: 'capa', a: 0, b: n - 1, inicio: palavras[0].i, fim: palavras[n - 1].f, texto: palavras.slice(0, n).map((w) => w.p).join(' '), personagem: null, busca: '', tipo: 'qualquer', intencao: 'Abertura do capítulo: a câmera da capa cobre o nome e o epíteto.', situacao: 'capa', item: null, nota: 0, alternativas: [], motivo: '', manual: false }
}

// Direção guardada antes da abertura existir: separa o trecho do nome, sem chamar o Diretor.
async function comCapa(velho, c, dir) {
  // O roteiro deixou de ser catálogo: não há mais câmera cobrindo a abertura, ela passa a pedir imagem.
  if (c.nTitulo === 0 && velho.takes[0]?.situacao === 'capa') {
    return { ...velho, takes: velho.takes.map((t) => (t.situacao === 'capa' ? { ...t, id: 't0', situacao: 'nao_encontrado', busca: t.texto, intencao: 'Abertura do capítulo.' } : t)) }
  }
  if (!c.nTitulo || velho.takes[0]?.situacao === 'capa') return velho
  const al = await lerJson(join(dir, 'alinhamento', nomeCap(c.n)), null)
  const abertura = al && tomadaDeCapa(al.palavras, c.nTitulo)
  if (!abertura) return velho
  const takes = []
  for (const t of velho.takes) {
    if (t.b < c.nTitulo) continue
    takes.push(t.a < c.nTitulo ? { ...t, a: c.nTitulo, inicio: al.palavras[c.nTitulo].i, texto: al.palavras.slice(c.nTitulo, t.b + 1).map((w) => w.p).join(' ') } : t)
  }
  return { ...velho, takes: [abertura, ...takes] }
}

// Garante trechos contíguos cobrindo todas as frases, e divide o que passa do tamanho máximo.
function montarTrechos(takes, frasesDoCap, palavras) {
  const ordenados = takes.map((t) => ({ ...t, de: Math.max(0, Math.floor(Number(t.de))), ate: Math.floor(Number(t.ate)) })).filter((t) => Number.isInteger(t.de) && Number.isInteger(t.ate) && t.ate >= t.de && t.de < frasesDoCap.length).sort((a, b) => a.de - b.de)
  const final = []
  let proxima = 0
  for (const t of ordenados) {
    if (t.ate < proxima) continue
    if (t.de > proxima) final.push({ de: proxima, ate: t.de - 1, personagem: null, busca: frasesDoCap.slice(proxima, t.de).map((f) => f.texto).join(' ').slice(0, 80), tipo: 'qualquer', intencao: 'Trecho que o Diretor não cobriu: busca pelo texto da frase.' })
    final.push({ ...t, de: Math.max(t.de, proxima), ate: Math.min(t.ate, frasesDoCap.length - 1) })
    proxima = final.at(-1).ate + 1
  }
  if (proxima < frasesDoCap.length) final.push({ de: proxima, ate: frasesDoCap.length - 1, personagem: null, busca: frasesDoCap.slice(proxima).map((f) => f.texto).join(' ').slice(0, 80), tipo: 'qualquer', intencao: 'Trecho que o Diretor não cobriu: busca pelo texto da frase.' })

  const trechos = []
  for (const t of final) {
    // Agrupa frases até o máximo; uma frase maior que o máximo é dividida em palavras, de preferência em vírgulas.
    let grupo = null
    const fecha = () => grupo && (trechos.push(grupo), (grupo = null))
    for (let k = t.de; k <= t.ate; k++) {
      const f = frasesDoCap[k]
      if (f.fim - f.inicio > TRECHO_MAXIMO * 1.3) {
        fecha()
        const pedacos = Math.ceil((f.fim - f.inicio) / TRECHO_MAXIMO)
        let a = f.a
        for (let p = 1; p <= pedacos; p++) {
          let b = f.b
          if (p < pedacos) {
            // Corta perto do ponto ideal, preferindo o fim de uma oração (vírgula, ponto e vírgula, dois pontos).
            const alvo = f.inicio + ((f.fim - f.inicio) * p) / pedacos
            let melhor = a
            let menor = Infinity
            for (let w = a; w < f.b; w++) {
              const distancia = Math.abs(palavras[w].f - alvo) - (/[,;:—]$/.test(palavras[w].p) ? 0.8 : 0)
              if (distancia < menor) { menor = distancia; melhor = w }
            }
            b = melhor
          }
          trechos.push({ ...t, a, b, divisao: pedacos > 1 })
          a = b + 1
        }
        continue
      }
      if (grupo && f.fim - grupo.inicioTempo > TRECHO_MAXIMO) fecha()
      if (!grupo) grupo = { ...t, a: f.a, b: f.b, inicioTempo: f.inicio }
      else grupo.b = f.b
    }
    fecha()
  }
  return trechos.filter((t) => t.b >= t.a).map((t, i) => ({
    id: `t${i + 1}`, a: t.a, b: t.b, inicio: palavras[t.a].i, fim: palavras[t.b].f,
    texto: palavras.slice(t.a, t.b + 1).map((w) => w.p).join(' '),
    personagem: t.personagem && String(t.personagem).toLowerCase() !== 'null' ? String(t.personagem).trim() : null,
    busca: String(t.busca ?? '').slice(0, 120), tipo: ['imagem', 'video', 'qualquer'].includes(t.tipo) ? t.tipo : 'qualquer', intencao: String(t.intencao ?? '').slice(0, 240),
  }))
}

// ---------------------------------------------------------------- acervo: procurar e dar a situação
const naoAudio = (i) => i.tipo !== 'audio'
const qualidade = (i) => {
  const t = (i.etiquetas ?? []).map(sem)
  return (t.some((x) => RUINS.has(x)) ? -2 : 0) + Math.min(((i.largura ?? 0) * (i.altura ?? 0)) / 2_000_000, 1.5)
}

async function procurar(id, trecho, usados, pasta) {
  const pers = trecho.personagem
  let candidatos
  if (pers) {
    // Personagem nomeado: só vale quem tem a etiqueta dele. Sem ela, não há imagem (nunca um substituto).
    const todos = (await listarAcervo(id, { etiquetas: [pers], limite: 200 }, pasta)).itens.filter(naoAudio)
    const relevantes = trecho.busca ? (await listarAcervo(id, { etiquetas: [pers], texto: trecho.busca, limite: 200 }, pasta)).itens : []
    const nota = new Map(relevantes.map((i) => [i.id, i.nota]))
    const momento = new Map(relevantes.map((i) => [i.id, i.trecho]))
    candidatos = todos.map((i) => ({ i, relev: nota.get(i.id) ?? 0, momento: momento.get(i.id) }))
  } else {
    const r = await listarAcervo(id, { texto: trecho.busca, limite: 40 }, pasta)
    candidatos = r.itens.filter(naoAudio).map((i) => ({ i, relev: i.nota, momento: i.trecho }))
  }
  // O que o Felipe descartou neste trecho não volta.
  if (trecho.recusadas?.length) candidatos = candidatos.filter((c) => !trecho.recusadas.includes(c.i.id))
  if (trecho.tipo !== 'qualquer') {
    const doTipo = candidatos.filter((c) => (trecho.tipo === 'video' ? c.i.tipo === 'video' : c.i.tipo === 'imagem'))
    if (doTipo.length) candidatos = doTipo
  }
  const ordem = candidatos.map((c) => ({ ...c, pontos: c.relev * 10 + qualidade(c.i) - (usados.has(c.i.id) ? 4 : 0) + (trecho.tipo !== 'imagem' && c.momento ? 0.5 : 0) })).sort((a, b) => b.pontos - a.pontos)
  const melhor = ordem[0]
  const alternativas = ordem.slice(1, 9).map((c) => ({ id: c.i.id, nota: c.relev }))
  const doMomento = { videoInicio: melhor?.momento?.de, videoTrecho: melhor?.momento?.descricao } // sem momento: os campos somem do trecho
  if (!melhor) return { ...doMomento, item: null, situacao: 'nao_encontrado', nota: 0, alternativas: [], motivo: pers ? `Não há nenhuma imagem de ${pers} no acervo.` : `Nada no acervo passa da nota mínima para: ${trecho.busca || 'o pedido'}.` }
  const validado = pers ? melhor.relev >= 0.6 : melhor.relev >= 0.8
  const motivo = validado ? '' : pers ? `É ${pers}, mas nada no acervo confirma a cena pedida.` : 'Parecida com o pedido, sem certeza.'
  return { ...doMomento, item: melhor.i.id, situacao: validado ? 'validado' : 'nao_validado', nota: Math.round(melhor.relev * 100) / 100, alternativas, motivo }
}

async function procurarTodos(id, capitulos, pasta) {
  const usados = new Set()
  for (const c of capitulos) {
    for (const t of c.takes) {
      if (t.situacao === 'capa') continue
      if (t.manual) { if (t.item) usados.add(t.item); continue }
      Object.assign(t, await procurar(id, t, usados, pasta))
      if (t.item) usados.add(t.item)
    }
  }
}

// ---------------------------------------------------------------- orquestração
export async function verDirecao(id, formato, video, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const estado = await lerJson(join(dir, 'estado.json'), { etapa: 'vazio' })
  const dados = await lerJson(join(dir, 'direcao.json'), { capitulos: [] })
  const caps = await capitulosDoVideo(id, formato, video, pasta)
  const gerando = rodandoAgora.has(`${id}/${video}`)
  const capitulos = dados.capitulos.map((c) => ({ ...c, nome: c.titulo }))
  const completa = dados.capitulos.length > 0 && dados.capitulos.length === caps.length
  // Direção de outro roteiro ou de outra voz não vale: os textos e tempos dela são os antigos.
  const emDia = completa && caps.every((c) => dados.capitulos.some((d) => d.n === c.n && daVozDeAgora(d, c)))
  const trechos = capitulos.flatMap((c) => c.takes)
  // Fala com vídeo leva a lista de momentos dele, para o Felipe escolher outro.
  const comMomentos = new Map((await itensDoAcervo(id, [...new Set(trechos.map((t) => t.item).filter(Boolean))], pasta)).filter((i) => i.trechos).map((i) => [i.id, i.trechos]))
  for (const t of trechos) if (comMomentos.has(t.item)) t.momentos = comMomentos.get(t.item)
  const conta = (s) => trechos.filter((t) => t.situacao === s).length
  return {
    etapa: gerando ? estado.etapa : estado.etapa === 'erro' ? 'erro' : completa ? 'pronta' : 'vazio',
    gerando, mensagem: estado.mensagem ?? '', erro: gerando ? '' : estado.erro ?? '', feitos: estado.feitos ?? 0, total: estado.total ?? caps.length,
    vozPronta: caps.length > 0 && caps.every((c) => c.vozHash),
    capitulos, resumo: { trechos: trechos.length, validados: conta('validado'), naoValidados: conta('nao_validado'), semImagem: conta('nao_encontrado') },
    pronta: !gerando && emDia && estado.etapa !== 'erro', desatualizada: completa && !emDia,
    segundos: Math.round(capitulos.reduce((s, c) => s + (c.takes.at(-1)?.fim ?? 0), 0)),
  }
}

export async function gerarDirecao(id, formato, video, { refazer = null, tudo = false } = {}, pasta = PASTA_CANAIS) {
  const chave = `${id}/${video}`
  const caps = await capitulosDoVideo(id, formato, video, pasta)
  if (!caps.length) throw new ErroDeCanal('O roteiro está vazio.')
  if (!caps.every((c) => c.vozHash)) throw new ErroDeCanal('A voz guia ainda não está pronta: a direção usa o áudio dela.')
  if (rodandoAgora.has(chave)) return verDirecao(id, formato, video, pasta)
  rodandoAgora.add(chave)
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  await gravarEstado(dir, { etapa: 'alinhando', erro: '', mensagem: 'Preparando', feitos: 0, total: caps.length })
  void produzir({ id, formato, video, pasta, dir, caps, refazer, tudo, chave })
  return verDirecao(id, formato, video, pasta)
}

const CAMPOS_DA_ESCOLHA = ['item', 'manual', 'situacao', 'nota', 'motivo', 'fonte', 'automatico', 'anterior', 'recusadas', 'linksRecusados', 'buscou']
// Traz para a direção nova o estado de agora de cada trecho: no capítulo que não foi refeito, tudo; no refeito, só o que o Felipe
// escolheu à mão, no trecho com o mesmo texto narrado.
export function manterEscolhas(novos, atuais, refeitos = new Set()) {
  for (const c of novos) {
    const atual = atuais.find((x) => x.hash === c.hash && x.n === c.n) ?? atuais.find((x) => x.hash === c.hash) ?? atuais.find((x) => x.titulo === c.titulo)
    if (!atual) continue
    for (const t of c.takes) {
      if (t.situacao === 'capa') continue
      const refeito = refeitos.has(c.n)
      const antes = atual.takes.find((x) => x.texto === t.texto && (refeito ? x.manual : x.id === t.id))
      if (!antes) continue
      for (const campo of CAMPOS_DA_ESCOLHA) {
        if (antes[campo] !== undefined) t[campo] = antes[campo]
        else if (!refeito) delete t[campo]
      }
    }
  }
}

async function produzir({ id, formato, video, pasta, dir, caps, refazer, tudo, chave }) {
  const orientacao = orientacaoDoBriefing(await readFile(join(dirVideo(id, video, pasta), 'roteiro', 'briefing.md'), 'utf8').catch(() => ''))
  let marca = ''
  const tarefa = acompanhar({ nome: `Direção do vídeo: ${video}`, canal: id, tipo: 'direcao' })
  let erroFinal = ''
  const marcar = (texto, pct) => { if (marca) limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, 'rascunho', texto); tarefa.etapa(texto, pct) }
  try {
    marcar('Alinhando o áudio ao roteiro')
    await gravarEstado(dir, { etapa: 'alinhando', mensagem: 'Alinhando o áudio ao roteiro (Whisper)' })
    const semAudioLido = await semAlinhamento(dir, caps)
    // Só entra na fila única (atrás de um render, por exemplo) se há áudio novo para ouvir.
    if (semAudioLido.length) await enfileirar((fila) => alinharCapitulos(dir, semAudioLido, fila), { nome: 'Alinhamento do áudio', canal: id, tipo: 'transcricao' })

    const canal = await ler(id, pasta)
    const grupos = await etiquetasDoAcervo(id, pasta).catch(() => null)
    const nomesNoAcervo = (grupos?.grupos?.find((g) => g.nome === 'personagem')?.etiquetas ?? []).filter((e) => e.qtd > 0).slice(0, 60).map((e) => e.nome)
    const antigo = await lerJson(join(dir, 'direcao.json'), { capitulos: [] })
    const resultado = []
    const pendentes = []
    for (const c of caps) {
      const hash = hashDaDirecao(c)
      // Pelo texto narrado, não pela posição: capítulo que só mudou de lugar não volta ao Diretor.
      const velho = antigo.capitulos.find((x) => x.n === c.n && x.hash === hash) ?? antigo.capitulos.find((x) => x.hash === hash)
      if (velho && !tudo && c.n !== refazer) resultado[c.n] = await comCapa({ ...velho, n: c.n, titulo: c.titulo }, c, dir)
      else pendentes.push({ c, hash })
    }
    let feitos = caps.length - pendentes.length
    await gravarEstado(dir, { etapa: 'dirigindo', mensagem: `O Diretor está lendo os capítulos (${feitos}/${caps.length})`, feitos, total: caps.length })
    marcar(`O Diretor está lendo os capítulos (${feitos}/${caps.length})`, Math.round((feitos / caps.length) * 100))
    const estilo = pastaDoEstilo(canal, formato, pasta)
    const texto = (arq) => (pendentes.length ? readFile(arq, 'utf8').then((t) => t.trim()).catch(() => '') : '')
    // Regras e folha vão inteiras: é o estilo do canal, e resumir aqui custa qualidade.
    const folha = await texto(join(estilo, 'referencias', 'folha_estilo.md'))
    const regras = await Promise.all([...new Set([join(pasta, id, 'CLAUDE.md'), join(estilo, 'CLAUDE.md'), join(estilo, 'regras.md')])].map(texto))
    const contexto = [
      regras.some(Boolean) && `Regras do canal (obrigatórias no que toca à escolha das imagens):\n${regras.filter(Boolean).join('\n\n')}`,
      folha && `Repertório de técnicas do canal (é repertório, não receita; a observação do Felipe numa técnica vale à risca):\n${folha}`,
    ].filter(Boolean).join('\n\n')
    const fila = [...pendentes]
    let falha = null
    const trabalhador = async () => {
      for (let p = fila.shift(); p && !falha; p = fila.shift()) {
        try {
          const al = await lerJson(join(dir, 'alinhamento', nomeCap(p.c.n)), null)
          if (!al) throw new Error(`Falta o alinhamento do capítulo "${p.c.titulo}".`)
          const abertura = tomadaDeCapa(al.palavras, p.c.nTitulo)
          const fr = frases(al.palavras).filter((f) => !abertura || f.a >= p.c.nTitulo)
          // Texto alterado num capítulo já dirigido: o que continua igual é mantido e o Diretor só lê as frases que mudaram.
          const velho = tudo || p.c.n === refazer ? null : antigo.capitulos.find((x) => x.titulo === p.c.titulo)
          const { mantidos, buracos } = velho ? reaproveitarTrechos(velho.takes, al.palavras, fr) : { mantidos: [], buracos: [fr] }
          const novos = []
          for (const buraco of buracos) {
            const bruto = await pedirAoClaude(promptDoDiretor({ canal, capitulo: p.c.titulo, frasesDoCap: buraco, nomesNoAcervo, orientacao }), { tarefa: 'direcao', contexto, simples: true, aoEsperar: (volta) => marcar(`Cota do Claude esgotada: retomo sozinho às ${volta}`) })
            novos.push(...montarTrechos(lerResposta(bruto), buraco, al.palavras))
          }
          const takes = juntarTrechos(mantidos, novos)
          if (abertura) takes.unshift(abertura)
          resultado[p.c.n] = { n: p.c.n, titulo: p.c.titulo, hash: p.hash, duracao: al.duracao, takes }
          feitos++
          await gravarEstado(dir, { mensagem: `O Diretor está lendo os capítulos (${feitos}/${caps.length})`, feitos })
          marcar(`O Diretor está lendo os capítulos (${feitos}/${caps.length})`, Math.round((feitos / caps.length) * 100))
        } catch (e) {
          falha = falha ?? e
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, pendentes.length) }, trabalhador))
    if (falha) throw falha

    await gravarEstado(dir, { etapa: 'buscando', mensagem: 'Procurando as imagens no acervo' })
    marcar('Procurando as imagens no acervo')
    const capitulos = resultado.filter(Boolean)
    // Escolhas manuais do Felipe continuam valendo, inclusive as feitas enquanto o Diretor trabalhava: vale o arquivo de agora, não a cópia do começo.
    await comTranca(dir, async () => {
      manterEscolhas(capitulos, (await lerJson(join(dir, 'direcao.json'), { capitulos: [] })).capitulos, new Set(pendentes.map((p) => p.c.n)))
      await procurarTodos(id, capitulos, pasta)
      await gravarJson(join(dir, 'direcao.json'), { capitulos, atualizado: new Date().toISOString() })
    })
    await limparDaInternet(id, antigo.capitulos.flatMap((c) => c.takes).map((t) => t.item), pasta)
    await completarNaInternet(id, formato, video, capitulos, pasta, marcar)
    await gravarEstado(dir, { etapa: 'pronta', mensagem: '', erro: '' })
    const total = (await lerJson(join(dir, 'direcao.json'), { capitulos })).capitulos.flatMap((c) => c.takes)
    const sem = total.filter((t) => t.situacao === 'nao_encontrado').length
    await registrarAtividade(id, formato, video, `Direção pronta: ${total.length} trechos, ${total.filter((t) => t.situacao === 'validado').length} validados, ${sem} sem imagem/vídeo`, sem ? 'aviso' : 'ok', pasta)
  } catch (e) {
    erroFinal = e.message
    await gravarEstado(dir, { etapa: 'erro', erro: e.message, mensagem: '' })
    await registrarAtividade(id, formato, video, `Direção falhou: ${e.message}`, 'erro', pasta)
  } finally {
    tarefa.fim(erroFinal)
    if (marca) limparRodando(id, video, marca)
    rodandoAgora.delete(chave)
  }
}

// Procura de novo no acervo, sem chamar o Diretor: serve depois que o Felipe sobe imagens novas. Escolhas manuais ficam.
export async function procurarDeNovo(id, formato, video, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  return comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    if (!dados?.capitulos?.length) throw new ErroDeCanal('Ainda não há direção para procurar de novo.')
    const caps = await capitulosDoVideo(id, formato, video, pasta)
    dados.capitulos = await Promise.all(dados.capitulos.map((c) => comCapa(c, caps.find((x) => x.n === c.n) ?? {}, dir)))
    const antes = dados.capitulos.flatMap((c) => c.takes).filter((t) => t.situacao === 'nao_encontrado').length
    await procurarTodos(id, dados.capitulos, pasta)
    await gravarJson(join(dir, 'direcao.json'), { ...dados, atualizado: new Date().toISOString() })
    const depois = dados.capitulos.flatMap((c) => c.takes).filter((t) => t.situacao === 'nao_encontrado').length
    await registrarAtividade(id, formato, video, `Acervo procurado de novo: ${antes - depois} trechos ganharam imagem, ${depois} seguem sem imagem/vídeo`, 'info', pasta)
    return verDirecao(id, formato, video, pasta)
  })
}

// O Felipe troca (ou tira) a imagem de um trecho; a escolha dele nunca é refeita sozinha.
// O Felipe escolhe o momento do vídeo que entra nesta fala (um dos trechos analisados).
export async function escolherMomento(id, formato, video, capitulo, trechoId, inicio, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    const t = dados?.capitulos.find((c) => c.n === capitulo)?.takes.find((x) => x.id === trechoId)
    if (!t?.item) throw new ErroDeCanal('Esse trecho não tem vídeo.')
    const momento = (await itensDoAcervo(id, [t.item], pasta))[0]?.trechos?.find((m) => m.de === inicio)
    if (!momento) throw new ErroDeCanal('Esse momento não existe no vídeo.')
    Object.assign(t, { videoInicio: momento.de, videoTrecho: momento.descricao, manual: true })
    await gravarJson(join(dir, 'direcao.json'), dados)
  })
  return verDirecao(id, formato, video, pasta)
}

export async function trocarImagem(id, formato, video, capitulo, trechoId, item, pasta = PASTA_CANAIS, motivo = 'Escolhida por você.') {
  const dir = dirDe(id, video, pasta)
  let saiu = null
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    const t = dados?.capitulos.find((c) => c.n === capitulo)?.takes.find((x) => x.id === trechoId)
    if (!t) throw new ErroDeCanal('Esse trecho não existe.')
    if (t.situacao === 'capa') throw new ErroDeCanal('Esse trecho é a abertura do capítulo: a câmera da capa cobre o nome.')
    if (item) {
      if (!(await caminhoDoItem(id, item, 'arquivo', pasta))) throw new ErroDeCanal('Essa imagem não está mais no acervo.')
    }
    saiu = t.item
    t.automatico ??= { item: t.item ?? null, situacao: t.situacao } // a primeira escolha do sistema: base do aprendizado
    t.anterior = { item: t.item ?? null, manual: !!t.manual, situacao: t.situacao, nota: t.nota ?? 0, motivo: t.motivo ?? '' } // para desfazer a troca
    delete t.videoInicio
    delete t.videoTrecho
    if (item && item !== saiu && t.busca) {
      // vídeo escolhido à mão: já começa no momento que combina com a fala
      const achado = (await listarAcervo(id, { texto: t.busca, tipo: 'video', limite: 200 }, pasta)).itens.find((i) => i.id === item)
      if (achado?.trecho) Object.assign(t, { videoInicio: achado.trecho.de, videoTrecho: achado.trecho.descricao })
    }
    Object.assign(t, { item: item ?? null, manual: true, situacao: item ? 'validado' : 'nao_encontrado', nota: item ? 1 : 0, motivo: item ? motivo : 'Marcado por você sem imagem/vídeo.' })
    if (item && t.recusadas) t.recusadas = t.recusadas.filter((x) => x !== item)
    delete t.fonte
    await gravarJson(join(dir, 'direcao.json'), dados)
  })
  if (item) await aprovarItens(id, [item], pasta) // escolhida por ele: está aprovada
  if (saiu && saiu !== item) await limparDaInternet(id, [saiu], pasta)
  await registrarAtividade(id, formato, video, `Direção: trecho ${trechoId} do capítulo ${capitulo + 1} ${item ? 'com imagem trocada' : 'marcado sem imagem/vídeo'}`, 'info', pasta)
  return verDirecao(id, formato, video, pasta)
}

const acharTrecho = (dados, capitulo, trechoId) => {
  const t = dados?.capitulos.find((c) => c.n === capitulo)?.takes.find((x) => x.id === trechoId)
  if (!t) throw new ErroDeCanal('Esse trecho não existe.')
  if (t.situacao === 'capa') throw new ErroDeCanal('Esse trecho é a abertura do capítulo: a câmera da capa cobre o nome.')
  return t
}

// "Essa não serve": a imagem sai do trecho, não é mais oferecida para ele e o acervo sugere a próxima (sem outra, o trecho fica sem imagem).
export async function descartarImagem(id, formato, video, capitulo, trechoId, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  let novo = null
  let saiu = null
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    const t = acharTrecho(dados, capitulo, trechoId)
    if (!t.item) throw new ErroDeCanal('Este trecho não tem imagem para descartar.')
    t.automatico ??= { item: t.item, situacao: t.situacao }
    t.anterior = { item: t.item, manual: !!t.manual, situacao: t.situacao, nota: t.nota ?? 0, motivo: t.motivo ?? '' }
    t.recusadas = [...new Set([...(t.recusadas ?? []), t.item])]
    saiu = t.item
    const link = (await itensDoAcervo(id, [t.item], pasta))[0]?.link
    if (link) t.linksRecusados = [...new Set([...(t.linksRecusados ?? []), link])]
    delete t.fonte
    const usados = new Set(dados.capitulos.flatMap((c) => c.takes).filter((x) => x !== t && x.item).map((x) => x.item))
    Object.assign(t, { manual: false }, await procurar(id, t, usados, pasta))
    if (!t.item) t.motivo = 'Você descartou o que o acervo tinha para este trecho.'
    novo = t.item
    await gravarJson(join(dir, 'direcao.json'), dados)
  })
  await limparDaInternet(id, [saiu], pasta)
  await registrarAtividade(id, formato, video, `Direção: imagem descartada no trecho ${trechoId} do capítulo ${capitulo + 1}${novo ? ', há outra sugestão' : ', sem outra opção no acervo'}`, 'info', pasta)
  return { novo }
}

// O Felipe manda o link: a Oficina baixa para o acervo e usa no trecho. Link enviado por ele já vale como confirmado.
export async function usarLink(id, formato, video, capitulo, trechoId, link, pasta = PASTA_CANAIS) {
  acharTrecho(await lerJson(join(dirDe(id, video, pasta), 'direcao.json'), null), capitulo, trechoId)
  const item = await baixarParaUso(id, link, pasta)
  if (item.tipo === 'audio') throw new ErroDeCanal('Esse link é de um áudio: o trecho precisa de imagem ou vídeo.')
  await trocarImagem(id, formato, video, capitulo, trechoId, item.id, pasta, 'Do link que você enviou.')
  return { item: item.id, nome: item.nome }
}

// Apaga o que veio da internet, não foi aprovado e nenhum trecho de nenhum vídeo do canal usa mais.
async function limparDaInternet(id, ids, pasta) {
  const videos = join(pasta, id, 'dados', 'videos')
  const usados = new Set()
  for (const v of await readdir(videos).catch(() => [])) {
    const dados = await lerJson(join(videos, v, 'direcao', 'direcao.json'), null)
    for (const t of dados?.capitulos.flatMap((c) => c.takes) ?? []) if (t.item) usados.add(t.item)
  }
  const orfaos = ids.filter((i) => i && !usados.has(i))
  if (orfaos.length) await apagarNaoAprovados(id, orfaos, pasta)
}

const procurandoNaInternet = new Set()
const LARGURA_MINIMA = 600

// Procura na internet a imagem de um trecho, baixa para o acervo e deixa no trecho para o Felipe confirmar. Pode não achar nada.
export async function buscarNaInternet(id, formato, video, capitulo, trechoId, pasta = PASTA_CANAIS, { perguntar = perguntarAoSonnet } = {}) {
  const dir = dirDe(id, video, pasta)
  const trecho = acharTrecho(await lerJson(join(dir, 'direcao.json'), null), capitulo, trechoId)
  const chave = `${id}/${video}/${capitulo}/${trechoId}`
  if (procurandoNaInternet.has(chave)) throw new ErroDeCanal('Já estou procurando uma imagem para este trecho.')
  procurandoNaInternet.add(chave)
  const tarefa = acompanhar({ nome: `Internet: imagem para "${(trecho.busca || trecho.texto).slice(0, 40)}"`, canal: id, tipo: 'busca' })
  let erro = ''
  try {
    const canal = await ler(id, pasta)
    const recusados = trecho.linksRecusados ?? []
    const servir = async (endereco, fechados) => {
      if (!endereco) return null
      const item = await baixarParaUso(id, endereco, pasta, { soImagem: true, aConfirmar: true }).catch(() => (fechados.add(new URL(endereco).hostname), null))
      if (!item || item.tipo !== 'imagem') return null
      if (item.id === trecho.item) return null
      if ((item.aConfirmar && item.largura < LARGURA_MINIMA) || trecho.recusadas?.includes(item.id)) return limparDaInternet(id, [item.id], pasta).then(() => null)
      return item
    }
    let item = null
    let pagina = null
    const fechados = new Set()
    // Se nada baixar porque os sites recusam, pesquisa mais uma vez fora deles (a recusa é respeitada, nunca contornada).
    for (let rodada = 1; rodada <= 2 && !item && (rodada === 1 || fechados.size); rodada++) {
      tarefa.etapa(rodada === 1 ? 'O Sonnet está pesquisando' : 'Pesquisando em outros sites')
      const achados = lerAchados(await perguntar(promptDaBusca({ assunto: canal.roteiro?.assunto, trecho, recusados, sitesFechados: [...fechados] })))
      for (const [i, achado] of achados.entries()) {
        tarefa.etapa(`Baixando a opção ${i + 1} de ${achados.length}`)
        item = (await servir(achado.imagem, fechados)) ?? (achado.pagina ? await servir(await imagemDaPagina(achado.pagina).catch(() => null), fechados) : null)
        if (item) { pagina = achado.pagina ?? achado.imagem; break }
      }
    }
    let saiu = null
    await comTranca(dir, async () => {
      const dados = await lerJson(join(dir, 'direcao.json'), null)
      const t = acharTrecho(dados, capitulo, trechoId)
      t.buscou = true
      if (item) {
        saiu = t.item
        t.anterior = { item: t.item ?? null, manual: !!t.manual, situacao: t.situacao, nota: t.nota ?? 0, motivo: t.motivo ?? '' }
        Object.assign(t, { item: item.id, manual: true, situacao: 'nao_validado', nota: 0.5, fonte: pagina, motivo: `Baixada da internet (${new URL(pagina).hostname}): confirme.` })
      } else if (!t.item) t.motivo = 'Procurei no acervo e na internet e não achei nada que sirva. Cole um link.'
      await gravarJson(join(dir, 'direcao.json'), dados)
    })
    if (saiu) await limparDaInternet(id, [saiu], pasta)
    await registrarAtividade(id, formato, video, `Internet: ${item ? `imagem encontrada para o trecho ${trechoId} do capítulo ${capitulo + 1} (confirme)` : `nada que sirva para o trecho ${trechoId} do capítulo ${capitulo + 1}`}`, item ? 'info' : 'aviso', pasta)
    return { achou: !!item, nome: item?.nome ?? '' }
  } catch (e) {
    erro = e.message
    throw e instanceof ErroDeCanal ? e : new ErroDeCanal(`A busca na internet falhou: ${e.message}`)
  } finally {
    procurandoNaInternet.delete(chave)
    tarefa.fim(erro)
  }
}

// Depois da direção: o que o acervo não tem é procurado na internet (uma vez por trecho; o botão repete quando o Felipe quiser).
// Falha aqui nunca trava o vídeo: o trecho fica sem imagem.
async function completarNaInternet(id, formato, video, capitulos, pasta, avisar) {
  const pendentes = capitulos.flatMap((c) => c.takes.filter((t) => t.situacao === 'nao_encontrado' && !t.manual && !t.buscou).map((t) => ({ n: c.n, t })))
  const total = pendentes.length
  if (!total) return
  // Uma pesquisa por personagem (até 6 trechos cada): as mesmas páginas servem a todos, em vez de pesquisar de novo a cada trecho.
  const porPersonagem = new Map()
  for (const p of pendentes) {
    const chave = p.t.personagem ? sem(p.t.personagem) : `${p.n}/${p.t.id}`
    porPersonagem.set(chave, [...(porPersonagem.get(chave) ?? []), p])
  }
  const fila = [...porPersonagem.values()].flatMap((g) => Array.from({ length: Math.ceil(g.length / 6) }, (_, k) => g.slice(k * 6, k * 6 + 6)))
  const canal = await ler(id, pasta)
  let feitos = 0
  let falhas = 0
  const trabalhador = async () => {
    for (let grupo = fila.shift(); grupo && falhas < 2; grupo = fila.shift()) {
      avisar(`Procurando na internet o que o acervo não tem (${feitos}/${total})`, Math.round((feitos / total) * 100))
      let lote = null
      if (grupo.length > 1) {
        const prompt = promptDaBuscaEmLote({ assunto: canal.roteiro?.assunto, trechos: grupo.map((p) => p.t) })
        lote = await perguntarEmLote(prompt).then((r) => lerAchadosEmLote(r, grupo.length)).catch(() => null) // lote que falha cai na busca um a um
      }
      for (const [i, p] of grupo.entries()) {
        let primeira = lote?.[i]?.length ? JSON.stringify(lote[i]) : null
        // A primeira rodada usa o que o lote achou; se os sites recusarem, a segunda pesquisa só este trecho.
        const perguntar = (prompt) => { const r = primeira; primeira = null; return r ?? perguntarAoSonnet(prompt) }
        await buscarNaInternet(id, formato, video, p.n, p.t.id, pasta, { perguntar }).catch(async (e) => {
          falhas++
          await registrarAtividade(id, formato, video, e.message, 'erro', pasta)
        })
        feitos++
        avisar(`Procurando na internet o que o acervo não tem (${feitos}/${total})`, Math.round((feitos / total) * 100))
      }
    }
  }
  await Promise.all([trabalhador(), trabalhador(), trabalhador()])
}

// O Felipe confirma que a imagem escolhida serve (trecho "Confirme"): um trecho, um capítulo ou todos. Não muda o vídeo, só a situação do trecho;
// a confirmação conta como escolha dele (nunca é refeita sozinha).
export async function confirmarTrechos(id, formato, video, { capitulo = null, trecho = null } = {}, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  let n = 0
  const confirmados = []
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    for (const c of dados?.capitulos ?? []) {
      if (capitulo !== null && c.n !== capitulo) continue
      for (const t of c.takes) {
        if (t.situacao !== 'nao_validado' || !t.item || (trecho && t.id !== trecho)) continue
        Object.assign(t, { situacao: 'validado', manual: true, nota: 1, motivo: 'Confirmada por você.' })
        confirmados.push(t.item)
        n++
      }
    }
    if (n) await gravarJson(join(dir, 'direcao.json'), dados)
  })
  if (!n) throw new ErroDeCanal('Não há trecho para confirmar.')
  await aprovarItens(id, confirmados, pasta)
  await registrarAtividade(id, formato, video, `Direção: ${n} ${n === 1 ? 'trecho confirmado' : 'trechos confirmados'} por você`, 'info', pasta)
  return n
}

// Devolve um trecho ao estado que ele tinha (desfazer uma troca de imagem feita depois do último render).
export async function restaurarTrecho(id, formato, video, capitulo, trechoId, estado, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  await comTranca(dir, async () => {
    const dados = await lerJson(join(dir, 'direcao.json'), null)
    const t = dados?.capitulos.find((c) => c.n === capitulo)?.takes.find((x) => x.id === trechoId)
    if (!t) throw new ErroDeCanal('Esse trecho não existe.')
    Object.assign(t, { item: estado.item ?? null, manual: !!estado.manual, situacao: estado.situacao, nota: estado.nota ?? 0, motivo: estado.motivo ?? '' })
    delete t.anterior
    delete t.fonte
    // Imagem recusada da internet já foi apagada: não há para onde voltar.
    if (t.item && !(await itensDoAcervo(id, [t.item], pasta)).length) Object.assign(t, { item: null, manual: false, situacao: 'nao_encontrado', nota: 0, motivo: 'A imagem anterior tinha sido recusada e foi apagada.' })
    if (t.recusadas) t.recusadas = t.recusadas.filter((x) => x !== t.item) // desfazer um descarte libera a imagem
    await gravarJson(join(dir, 'direcao.json'), dados)
  })
}

// A direção não é mais um passo da esteira nem espera o Felipe: ela roda como parte da montagem do vídeo (passo Rascunho).
// Garante a direção pronta (gera se faltar e espera terminar). Usada pelo Rascunho antes de montar.
export async function garantirDirecao(id, formato, video, pasta = PASTA_CANAIS) {
  const chave = `${id}/${video}`
  let estado = await verDirecao(id, formato, video, pasta)
  if (estado.pronta) return estado
  if (!rodandoAgora.has(chave)) await gerarDirecao(id, formato, video, {}, pasta)
  while (rodandoAgora.has(chave)) await new Promise((r) => setTimeout(r, 1500))
  estado = await verDirecao(id, formato, video, pasta)
  if (!estado.pronta) throw new ErroDeCanal(`A direção falhou: ${estado.erro || 'sem detalhe'}`)
  return estado
}

// Ao ligar: uma direção que estava sendo feita recomeça (o alinhamento já feito fica guardado).
export async function retomarDirecoes(pasta = PASTA_CANAIS) {
  for (const canal of await listar(pasta)) {
    if (canal.erro) continue
    const raiz = join(pasta, canal.id, 'dados', 'videos')
    for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
      if (!e.isDirectory()) continue
      const estado = await lerJson(join(raiz, e.name, 'direcao', 'estado.json'), null)
      const video = await lerJson(join(raiz, e.name, 'video.json'), {})
      if (video.formato && ['alinhando', 'dirigindo', 'buscando'].includes(estado?.etapa)) {
        gerarDirecao(canal.id, video.formato, e.name, {}, pasta).catch((x) => console.error(`direção ${canal.id}/${e.name}: ${x.message}`))
      }
    }
  }
}
