// Passo 2 da esteira: voz guia. Uma voz só por vídeo, um áudio por capítulo (seção) do roteiro.
// Núcleo sem assunto e sem motor fixo: a voz comum fica em voz.toml na raiz; o canal troca o que quiser em [voz] no canal.toml.
// O motor fica em motores/<nome>.mjs.
// Incremental: o resultado de cada capítulo é guardado pelo texto + motor + modelo + voz; só o que mudou é refeito.
// Guardado em dados/videos/<video>/voz/: voz.json e um .flac por texto narrado (voz-<hash>.flac): o nome segue o texto, não a posição,
// então trocar capítulos de ordem não troca os áudios. (Os cap-NN.flac de antes continuam valendo pelo voz.json.)
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'smol-toml'
import { criarTranca, gravarJson, lerJson, sha } from '@studio/base'
import { ErroDeCanal, ler, listar, PASTA_CANAIS, pastaDoVideo, pastasDeVideos } from '@studio/canais'
import { acompanhar } from '@studio/fila'
import { antesDeSair, aoEntrarNoPasso, avancarVideo, limparRodando, marcarRodando, moverVideo, passosDe, registrarAtividade, verVideo } from '@studio/videos'
import { enfileirar } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { manter, naoGravadas, pedacos } from './cortar.mjs'
import { gravadaDaSecao } from './gravacao.mjs'
import { secoesDoVideo } from './secoes.mjs'
import { transcrever } from './whisper.mjs'

export { aprovarGravacao, caminhoDaEscuta, capitulosEmCorrecao, capitulosTravados, marcarCorrecao, travarRenderizados, descartarEnvio, desfazerGravacao, editarGravacao, gravacaoAprovada, prepararDeNovo, prepararGravadas, receberGravacao, retomarGravacoes, usarGravadas, verGravacao, verGravacaoDoCapitulo, voltarAoAutomatico } from './gravacao.mjs'

const dirVideo = pastaDoVideo
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'voz')
const CONCORRENCIA = 5 // o grátis deixa cada pedido lento, mas anda 5 ao mesmo tempo (medido em 30/12/2026)
const TAMANHO_MAXIMO = 1800 // caracteres por pedido; parágrafos inteiros, nunca cortados no meio

const VOZ_COMUM = fileURLToPath(new URL('../../voz.toml', import.meta.url))
const comTranca = criarTranca()
const rodandoAgora = new Set()

function rodar(comando, args) {
  return new Promise((ok, falha) => {
    const p = spawn(comando, args, { windowsHide: true })
    let saida = ''
    let erro = ''
    p.stdout.on('data', (d) => (saida += d))
    p.stderr.on('data', (d) => (erro += d))
    p.on('error', falha)
    p.on('close', (c) => (c === 0 ? ok(saida) : falha(new Error(erro.trim().split('\n').slice(-2).join(' ') || `${comando} saiu com ${c}`))))
  })
}

async function configDoCanal(id, pasta) {
  const canal = await ler(id, pasta)
  const comum = await readFile(VOZ_COMUM, 'utf8').then(parse).catch(() => ({}))
  const voz = { ...comum, ...canal.voz }
  if (!voz.motor || !voz.voz) throw new ErroDeCanal('A voz não está configurada (voz.toml na raiz, ou [voz] no canal.toml: motor, modelo e voz).')
  return { motor: String(voz.motor), modelo: String(voz.modelo ?? ''), voz: String(voz.voz) }
}

async function motorDe(nome) {
  try {
    return await import(`./motores/${nome.replace(/[^a-z0-9-]/g, '')}.mjs`)
  } catch {
    throw new ErroDeCanal(`Não existe o motor de voz "${nome}".`)
  }
}

// Agrupa parágrafos em pedidos de até TAMANHO_MAXIMO caracteres.
function pedidos(paragrafos) {
  const grupos = []
  for (const p of paragrafos) {
    const ultimo = grupos.at(-1)
    if (ultimo && ultimo.texto.length + p.length + 2 <= TAMANHO_MAXIMO) ultimo.texto += `\n\n${p}`
    else grupos.push({ texto: p })
  }
  return grupos.map((g) => g.texto)
}

const nomeDoArquivo = (hash) => `voz-${hash}.flac`
const hashDaSecao = (config, s) => sha(`${config.motor}|${config.modelo}|${config.voz}|${s.paragrafos.join('\n\n')}`)

// Gera o áudio de um capítulo: um pedido por grupo de parágrafos, uma pausa curta entre eles, tudo em um .flac.
async function gerarCapitulo({ dir, n, hash, texto, config, motor, chave }) {
  const partes = pedidos(texto)
  const temporarios = []
  try {
    for (let i = 0; i < partes.length; i++) {
      const wav = join(dir, `.tmp-${n}-${i}.wav`)
      await writeFile(wav, await motor.sintetizar({ texto: partes[i], config, chave }))
      temporarios.push(wav)
    }
    const destino = join(dir, nomeDoArquivo(hash))
    const entradas = temporarios.flatMap((t) => ['-i', t])
    const filtro = temporarios.map((_, i) => `[${i}:a]${i < temporarios.length - 1 ? 'apad=pad_dur=0.45' : 'anull'}[a${i}]`).join(';') + `;${temporarios.map((_, i) => `[a${i}]`).join('')}concat=n=${temporarios.length}:v=0:a=1[fim]`
    await rodar('ffmpeg', ['-v', 'error', '-y', ...entradas, '-filter_complex', filtro, '-map', '[fim]', '-c:a', 'flac', destino])
    const duracao = Number(await rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', destino]))
    return { arquivo: nomeDoArquivo(hash), duracao: Math.round(duracao * 10) / 10 }
  } finally {
    await Promise.all(temporarios.map((t) => rm(t, { force: true })))
  }
}

const temChave = (motor) => !motor.precisaDeChave || !!process.env[motor.precisaDeChave]

// Estado para a tela: capítulos do roteiro de agora, cada um com o que já existe e se ainda vale.
export async function verVoz(id, formato, video, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
  if (formato === 'vertical') return verEnviado(id, video, pasta)
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  let config = null
  let aviso = ''
  try {
    config = await configDoCanal(id, pasta)
  } catch (e) {
    aviso = e.message
  }
  const motor = config ? await motorDe(config.motor).catch(() => null) : null
  if (config && motor && !temChave(motor)) aviso = `Falta a chave ${motor.precisaDeChave} no arquivo .env da Oficina.`
  const secoes = await secoesDoVideo(id, video, pasta)
  const capitulos = secoes.map((s) => {
    const hash = config ? hashDaSecao(config, s) : ''
    const guardado = dados.capitulos.find((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
    const falhou = dados.erros?.[s.n]
    const rodando = rodandoAgora.has(`${id}/${video}`) && dados.fazendo?.includes(s.n)
    return {
      n: s.n, titulo: s.titulo, palavras: s.paragrafos.join(' ').split(/\s+/).length,
      estado: guardado ? 'pronto' : rodando ? 'gerando' : falhou ? 'erro' : 'pendente',
      duracao: guardado?.duracao ?? null, arquivo: guardado?.arquivo ?? null, versao: guardado?.em ?? null, erro: guardado ? '' : falhou ?? '',
    }
  })
  const prontos = capitulos.filter((c) => c.estado === 'pronto').length
  const gerando = rodandoAgora.has(`${id}/${video}`)
  return {
    configurada: !!config, aviso, voz: config ? { motor: config.motor, modelo: config.modelo, id: config.voz } : null,
    gerando, capitulos, prontos, total: capitulos.length, pronta: capitulos.length > 0 && prontos === capitulos.length,
    duracao: Math.round(capitulos.reduce((s, c) => s + (c.duracao ?? 0), 0)),
    erro: !gerando && capitulos.some((c) => c.estado === 'erro') ? capitulos.find((c) => c.estado === 'erro').erro : '',
  }
}

// Gera o que falta (ou refaz o capítulo `refazer`, ou tudo com `tudo`). Roda em segundo plano; a tela acompanha por verVoz.
export async function gerarVoz(id, formato, video, { refazer = null, tudo = false } = {}, pasta = PASTA_CANAIS) {
  if (formato === 'vertical') throw new ErroDeCanal('No vertical a Oficina não gera voz: envie o áudio pronto.')
  const config = await configDoCanal(id, pasta)
  const motor = await motorDe(config.motor)
  if (!temChave(motor)) throw new ErroDeCanal(`Falta a chave ${motor.precisaDeChave} no arquivo .env da Oficina.`)
  const secoes = await secoesDoVideo(id, video, pasta)
  if (!secoes.length) throw new ErroDeCanal('O roteiro está vazio: não há o que narrar.')
  const chaveRodando = `${id}/${video}`
  if (rodandoAgora.has(chaveRodando)) return verVoz(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  rodandoAgora.add(chaveRodando)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const valido = (s) => {
    const hash = hashDaSecao(config, s)
    return !tudo && s.n !== refazer && dados.capitulos.some((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
  }
  const fazer = secoes.filter((s) => !valido(s))
  await gravarJson(join(dir, 'voz.json'), { ...dados, voz: config, erros: {}, fazendo: fazer.map((s) => s.n) })
  void produzir({ id, formato, video, pasta, dir, config, motor, secoes, fazer, chaveRodando })
  return verVoz(id, formato, video, pasta)
}

async function produzir({ id, formato, video, pasta, dir, config, motor, secoes, fazer, chaveRodando }) {
  const chave = motor.precisaDeChave ? process.env[motor.precisaDeChave] : undefined
  let feitos = 0
  const texto = () => `Gerando a voz guia: ${feitos}/${fazer.length} capítulos`
  let marca = texto()
  const tarefa = acompanhar({ nome: `Voz guia: ${video}`, canal: id, tipo: 'voz' })
  tarefa.etapa(marca, 0)
  marcarRodando(id, video, 'voz-guia', marca)
  const atualizar = (novo) => { limparRodando(id, video, marca); marca = novo; marcarRodando(id, video, 'voz-guia', marca) }
  const erros = {}
  const fila = [...fazer]
  const trabalhador = async () => {
    for (let s = fila.shift(); s; s = fila.shift()) {
      try {
        const hash = hashDaSecao(config, s)
        const r = await gerarCapitulo({ dir, n: s.n, hash, texto: s.paragrafos, config, motor, chave })
        await comTranca(dir, async () => {
          const d = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
          // Mesmo texto, áudio novo: a marca `tomada` muda a identidade, para o alinhamento e a montagem não usarem o que ouviram antes.
          const refeita = d.capitulos.some((c) => c.hash === hash)
          d.capitulos = [...d.capitulos.filter((c) => c.hash !== hash), { n: s.n, hash, ...r, em: Date.now(), ...(refeita && { tomada: Date.now().toString(36) }) }]
          d.fazendo = (d.fazendo ?? []).filter((n) => n !== s.n)
          await gravarJson(join(dir, 'voz.json'), d)
        })
        feitos++
        atualizar(texto())
        tarefa.etapa(texto(), Math.round((feitos / fazer.length) * 100))
      } catch (e) {
        erros[s.n] = e.message
        fila.length = 0 // uma falha para o resto: o motivo vale para todos (chave, limite) e nada fica pela metade sem aviso
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(CONCORRENCIA, fazer.length) }, trabalhador))
  } finally {
    await comTranca(dir, async () => {
      const d = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
      d.fazendo = []
      d.erros = erros
      await gravarJson(join(dir, 'voz.json'), d)
    })
    limparRodando(id, video, marca)
    tarefa.fim(Object.values(erros)[0])
    rodandoAgora.delete(chaveRodando)
  }
  const motivo = Object.values(erros)[0]
  if (motivo) {
    await registrarAtividade(id, formato, video, `Voz guia falhou: ${motivo}`, 'erro', pasta)
    return
  }
  if (fazer.length) await registrarAtividade(id, formato, video, `Voz guia pronta: ${secoes.length} ${secoes.length === 1 ? 'capítulo' : 'capítulos'}, uma voz só`, 'ok', pasta)
  const estado = await verVoz(id, formato, video, pasta).catch(() => null)
  if (!estado?.pronta) return
  const v = await verVideo(id, formato, video, pasta)
  if (v.passos[v.atual]?.id === 'voz-guia') await avancarVideo(id, formato, video, 'voz-guia', pasta)
  // Voz refeita com o vídeo já adiante: quem tem a montagem (a edição) a atualiza.
  else if (fazer.length) for (const ouvir of aoRefazer) await ouvir(id, formato, video, pasta)
}

const aoRefazer = []
export const aoRefazerVoz = (ouvir) => aoRefazer.push(ouvir)

// O áudio que vale para cada capítulo do roteiro de agora, achado pelo texto (nunca pela posição). Map n -> { hash, arquivo }.
// No horizontal, a voz gravada pelo Felipe (já aprovada e ressincronizada) toma o lugar da voz guia; `guia` pede só a guia.
export async function vozesDoVideo(id, video, pasta = PASTA_CANAIS, { guia = false } = {}) {
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const config = await configDoCanal(id, pasta).catch(() => null)
  const vozes = new Map()
  const vertical = (await lerJson(join(dirVideo(id, video, pasta), 'video.json'), {})).formato === 'vertical'
  for (const s of await secoesDoVideo(id, video, pasta)) {
    const gravada = !vertical && !guia && gravadaDaSecao(dados, dir, s)
    if (gravada) { vozes.set(s.n, gravada); continue }
    if (!vertical && !config) continue
    const hash = vertical ? hashDoEnviado(dados.enviado, s) : hashDaSecao(config, s)
    const achado = dados.capitulos.find((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
    if (achado) vozes.set(s.n, { hash: achado.tomada ? `${hash}-${achado.tomada}` : hash, arquivo: join(dir, achado.arquivo) })
  }
  return vozes
}

export const caminhoDoAudio = async (id, video, n, pasta = PASTA_CANAIS, opcoes) => (await vozesDoVideo(id, video, pasta, opcoes)).get(n)?.arquivo ?? null

// O vídeo chegou no passo Voz guia: começa sozinho se a voz do canal estiver pronta para uso.
aoEntrarNoPasso('voz-guia', async (id, formato, video, pasta) => {
  const estado = await verVoz(id, formato, video, pasta)
  if (estado.configurada && !estado.aviso && !estado.pronta && !estado.gerando) await gerarVoz(id, formato, video, {}, pasta)
  else if (estado.pronta) await avancarVideo(id, formato, video, 'voz-guia', pasta)
})

// Ao ligar: o que estava sendo gerado quando a Oficina fechou continua de onde parou.
export async function retomarVozes(pasta = PASTA_CANAIS) {
  for (const canal of await listar(pasta)) {
    if (canal.erro) continue
    for (const e of await pastasDeVideos(canal.id, pasta)) {
      const video = await lerJson(join(e.dir, 'video.json'), {})
      const dados = await lerJson(join(e.dir, 'voz', 'voz.json'), null)
      // Áudio enviado cujo corte ficou pela metade quando a Oficina fechou: o porteiro do Roteiro recomeça.
      if (video.formato === 'vertical') {
        if (dados?.cortando && !video.travado) avancarVideo(canal.id, video.formato, e.name, 'roteiro', pasta).catch((x) => console.error(`áudio ${canal.id}/${e.name}: ${x.message}`))
      } else if (video.formato && passosDe(video.formato)[video.atual]?.id === 'voz-guia' && (dados?.fazendo?.length || (!dados && !video.travado))) {
        gerarVoz(canal.id, video.formato, e.name, {}, pasta).catch((x) => console.error(`voz ${canal.id}/${e.name}: ${x.message}`))
      }
    }
  }
}

// ---------------------------------------------------------------- vertical: o áudio pronto, enviado pelo Felipe
const FORMATOS_DE_AUDIO = /\.(mp3|wav|flac|ogg|opus|m4a|aac|mp4|webm)$/i
const hashDoEnviado = (enviado, s) => (enviado ? sha(`enviada|${enviado.hash}|${s.paragrafos.join('\n\n')}`) : '')
const cortando = new Map()

const mudarVoz = (dir, mudanca) => comTranca(dir, async () => gravarJson(join(dir, 'voz.json'), { ...(await lerJson(join(dir, 'voz.json'), { capitulos: [] })), ...mudanca }))

async function capitulosEnviados(dir, id, video, pasta, dados) {
  return (await secoesDoVideo(id, video, pasta)).map((s) => {
    const hash = hashDoEnviado(dados.enviado, s)
    const guardado = dados.capitulos.find((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
    return { ...s, hash, guardado }
  })
}

async function verEnviado(id, video, pasta) {
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  const gerando = cortando.has(`${id}/${video}`)
  const capitulos = caps.map(({ n, titulo, guardado }) => ({ n, titulo, estado: guardado ? 'pronto' : gerando ? 'gerando' : 'pendente', duracao: guardado?.duracao ?? null, versao: guardado?.em ?? null }))
  const prontos = capitulos.filter((c) => c.estado === 'pronto').length
  return {
    enviada: true, arquivo: dados.enviado ? { nome: dados.enviado.nome, em: dados.enviado.em } : null, gerando, etapa: gerando ? (dados.etapa ?? 'Preparando') : '',
    capitulos, prontos, total: capitulos.length, pronta: capitulos.length > 0 && prontos === capitulos.length,
    duracao: Math.round(capitulos.reduce((t, c) => t + (c.duracao ?? 0), 0)), original: dados.duracaoOriginal ?? null,
    erro: gerando ? '' : (dados.erro ?? ''), avisos: dados.avisos ?? [],
  }
}

// Guarda o áudio como veio (nunca é alterado nem apagado) e, com roteiro e capa aprovados, o card segue sozinho.
export async function receberAudio(id, formato, video, nome, conteudo, pasta = PASTA_CANAIS) {
  const v = await verVideo(id, formato, video, pasta)
  if (formato !== 'vertical') throw new ErroDeCanal('O envio de áudio pronto é só do formato vertical.')
  const ext = String(nome ?? '').match(FORMATOS_DE_AUDIO)?.[0].toLowerCase()
  if (!ext) throw new ErroDeCanal('Envie um áudio: mp3, wav, flac, ogg, opus, m4a ou aac.')
  if (!conteudo?.length) throw new ErroDeCanal('O arquivo chegou vazio.')
  const roteiro = await lerJson(join(dirVideo(id, video, pasta), 'roteiro', 'estado.json'), {})
  if (roteiro.etapa !== 'aprovado') throw new ErroDeCanal('Aprove o roteiro antes de enviar o áudio.')
  if (cortando.has(`${id}/${video}`)) throw new ErroDeCanal('O áudio anterior ainda está sendo cortado. Espere terminar.')
  if (v.passos[v.atual]?.estado === 'rodando') throw new ErroDeCanal('Esse vídeo tem trabalho rodando agora. Espere terminar.')
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  const hash = sha(conteudo)
  const arquivo = `original-${hash.slice(0, 8)}${ext}`
  await writeFile(join(dir, arquivo), conteudo)
  await mudarVoz(dir, { enviado: { arquivo, nome: String(nome).slice(-120), hash, em: new Date().toISOString() }, erro: '', avisos: [] })
  await registrarAtividade(id, formato, video, `Áudio enviado: ${String(nome).slice(-120)}`, 'ok', pasta)
  if (v.atual === null) return verVoz(id, formato, video, pasta)
  if (v.atual > 0) await moverVideo(id, formato, video, 'roteiro', pasta) // áudio novo: refaz o que mudar
  await avancarVideo(id, formato, video, 'roteiro', pasta)
  return verVoz(id, formato, video, pasta)
}

// Corta o original pelo roteiro: um .flac por capítulo, como a voz guia, para a Direção e o render seguirem iguais.
async function cortarEnviado(id, formato, video, pasta) {
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  let marca = 'Cortando o áudio pelo roteiro'
  marcarRodando(id, video, 'roteiro', marca)
  const andar = async (texto) => { limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, 'roteiro', texto); await mudarVoz(dir, { etapa: texto }) }
  try {
    await mudarVoz(dir, { cortando: true, erro: '', avisos: [] })
    return await enfileirar(async (fila) => {
      const passo = async (texto, pct) => { fila.etapa(texto, pct); await andar(texto) }
      await esperarMemoria((texto) => fila.etapa(texto, null))
      await passo('Ouvindo o áudio enviado', 10)
      const original = join(dir, dados.enviado.arquivo)
      const saida = join(dir, '.ouvido-enviado.json')
      await transcrever([{ audio: original, saida }])
      const ouvido = await lerJson(saida, null)
      await rm(saida, { force: true })
      if (!ouvido?.palavras?.length) throw new Error('Não ouvi nenhuma fala nesse áudio.')
      const roteiro = caps.flatMap((c) => c.paragrafos.join(' ').split(/\s+/).filter(Boolean))
      const { ficam, ouvida } = manter(roteiro, ouvido.palavras)
      // O título do capítulo pode não ter sido falado: não é frase para regravar.
      const titulos = new Set(caps.map((c) => `${c.titulo}.`))
      const faltam = naoGravadas(roteiro, ouvida).filter((f) => !titulos.has(f))
      if (faltam.length) throw new Error(`Faltou gravar: "${faltam.slice(0, 3).join('" / "').slice(0, 300)}". Envie o áudio de novo com ${faltam.length === 1 ? 'essa frase' : `essas ${faltam.length} frases`}.`)
      await passo('Cortando o que não está no roteiro', 60)
      const feitos = []
      let k = 0
      for (const c of caps) {
        const quantas = c.paragrafos.join(' ').split(/\s+/).filter(Boolean).length
        const partes = pedacos(ficam.slice(k, (k += quantas)).flat(), ouvido.palavras, ouvido.duracao)
        const destino = join(dir, nomeDoArquivo(c.hash))
        const filtro = partes.map((p, i) => `[0:a]atrim=${p.de.toFixed(3)}:${p.ate.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, p.ate - p.de - 0.01).toFixed(3)}:d=0.01[a${i}]`).join(';') + `;${partes.map((_, i) => `[a${i}]`).join('')}concat=n=${partes.length}:v=0:a=1[fim]`
        const roteiroDoFiltro = join(dir, '.corte.txt')
        await writeFile(roteiroDoFiltro, filtro) // muitos cortes não cabem na linha de comando
        await rodar('ffmpeg', ['-v', 'error', '-y', '-i', original, '-/filter_complex', roteiroDoFiltro, '-map', '[fim]', '-c:a', 'flac', destino])
        await rm(roteiroDoFiltro, { force: true })
        const duracao = Number(await rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', destino]))
        feitos.push({ n: c.n, hash: c.hash, arquivo: nomeDoArquivo(c.hash), duracao: Math.round(duracao * 10) / 10, em: Date.now() })
      }
      // Confere o que sobrou: transcreve o áudio já cortado.
      await passo('Conferindo o áudio cortado', 80)
      const conferencias = feitos.map((f, i) => ({ audio: join(dir, f.arquivo), saida: join(dir, `.conferido-${i}.json`) }))
      await transcrever(conferencias)
      const avisos = []
      for (const [i, c] of caps.entries()) {
        const palavras = (await lerJson(conferencias[i].saida, { palavras: [] })).palavras
        await rm(conferencias[i].saida, { force: true })
        const sobra = palavras.length - c.paragrafos.join(' ').split(/\s+/).filter(Boolean).length
        if (sobra > Math.max(3, palavras.length * 0.05)) avisos.push(`"${c.titulo}": o áudio cortado ainda tem cerca de ${sobra} palavras a mais que o roteiro. Ouça antes de aprovar.`)
      }
      await mudarVoz(dir, { capitulos: feitos, duracaoOriginal: Math.round(ouvido.duracao), avisos })
      for (const a of avisos) await registrarAtividade(id, formato, video, a, 'aviso', pasta)
      const total = feitos.reduce((t, f) => t + f.duracao, 0)
      await registrarAtividade(id, formato, video, `Áudio cortado pelo roteiro: ${Math.round(ouvido.duracao)} s viraram ${Math.round(total)} s (o original fica guardado)`, 'ok', pasta)
    }, { nome: `Cortar áudio: ${video}`, canal: id, tipo: 'voz' })
  } finally {
    await mudarVoz(dir, { cortando: false, etapa: '' })
    limparRodando(id, video, marca)
  }
}

// No vertical o Roteiro só termina com texto, capa e áudio. Com os dois primeiros e o áudio por cortar, corta e então avança.
antesDeSair('roteiro', async (id, formato, video, pasta) => {
  if (formato !== 'vertical') return true
  const roteiro = await lerJson(join(dirVideo(id, video, pasta), 'roteiro', 'estado.json'), {})
  if (roteiro.etapa !== 'aprovado' || roteiro.capa !== 'aprovada') return false
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  if (!dados.enviado) return false
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  if (caps.length && caps.every((c) => c.guardado)) return true
  const chave = `${id}/${video}`
  if (caps.length && !cortando.has(chave)) {
    const trabalho = cortarEnviado(id, formato, video, pasta).then(
      () => { cortando.delete(chave); return avancarVideo(id, formato, video, 'roteiro', pasta) },
      async (e) => {
        cortando.delete(chave)
        await mudarVoz(dir, { erro: e.message })
        await registrarAtividade(id, formato, video, `Áudio: ${e.message}`, 'erro', pasta)
      },
    ).catch((e) => console.error(`áudio ${chave}: ${e.message}`))
    cortando.set(chave, trabalho)
  }
  return false
})
export const esperarCorte = (id, video) => cortando.get(`${id}/${video}`)

