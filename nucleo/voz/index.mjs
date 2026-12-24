// Passo 2 da esteira: voz guia. Uma voz só por vídeo, um áudio por capítulo (seção) do roteiro.
// Núcleo sem assunto e sem motor fixo: a voz comum fica em voz.toml na raiz; o canal troca o que quiser em [voz] no canal.toml.
// O motor fica em motores/<nome>.mjs.
// Incremental: o resultado de cada capítulo é guardado pelo texto + motor + modelo + voz; só o que mudou é refeito.
// Guardado em dados/videos/<video>/voz/: voz.json e um .flac por texto narrado (voz-<hash>.flac): o nome segue o texto, não a posição,
// então trocar capítulos de ordem não troca os áudios. (Os cap-NN.flac de antes continuam valendo pelo voz.json.)
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'smol-toml'
import { criarTranca, gravarJson, lerJson, sha } from '@studio/base'
import { ErroDeCanal, ler, listar, PASTA_CANAIS } from '@studio/canais'
import { acompanhar } from '@studio/fila'
import { secoesDoRoteiro } from '@studio/roteiro'
import { aoEntrarNoPasso, avancarVideo, limparRodando, marcarRodando, PASSOS, registrarAtividade, verVideo } from '@studio/videos'

const dirVideo = (id, video, pasta) => join(pasta, id, 'dados', 'videos', video)
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'voz')
const CONCORRENCIA = 2 // o plano gratuito tem limite de uso: poucos pedidos ao mesmo tempo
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

async function secoesDoVideo(id, video, pasta) {
  const texto = await readFile(join(dirVideo(id, video, pasta), 'roteiro', 'roteiro.md'), 'utf8').catch(() => '')
  return secoesDoRoteiro(texto).map((s, n) => ({ n, titulo: s.titulo ?? 'Roteiro', paragrafos: s.titulo ? [`${s.titulo}.`, ...s.paragrafos] : s.paragrafos })).filter((s) => s.paragrafos.length)
}

// Estado para a tela: capítulos do roteiro de agora, cada um com o que já existe e se ainda vale.
export async function verVoz(id, formato, video, pasta = PASTA_CANAIS) {
  await verVideo(id, formato, video, pasta)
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
          d.capitulos = [...d.capitulos.filter((c) => c.hash !== hash), { n: s.n, hash, ...r, em: Date.now() }]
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
  if (estado?.pronta) await avancarVideo(id, formato, video, 'voz-guia', pasta)
}

// O áudio que vale para cada capítulo do roteiro de agora, achado pelo texto (nunca pela posição). Map n -> { hash, arquivo }.
export async function vozesDoVideo(id, video, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const config = await configDoCanal(id, pasta).catch(() => null)
  const vozes = new Map()
  if (!config) return vozes
  for (const s of await secoesDoVideo(id, video, pasta)) {
    const hash = hashDaSecao(config, s)
    const achado = dados.capitulos.find((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
    if (achado) vozes.set(s.n, { hash, arquivo: join(dir, achado.arquivo) })
  }
  return vozes
}

export const caminhoDoAudio = async (id, video, n, pasta = PASTA_CANAIS) => (await vozesDoVideo(id, video, pasta)).get(n)?.arquivo ?? null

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
    const raiz = join(pasta, canal.id, 'dados', 'videos')
    for (const e of await readdir(raiz, { withFileTypes: true }).catch(() => [])) {
      if (!e.isDirectory()) continue
      const video = await lerJson(join(raiz, e.name, 'video.json'), {})
      const dados = await lerJson(join(raiz, e.name, 'voz', 'voz.json'), null)
      if (video.formato && PASSOS[video.atual]?.id === 'voz-guia' && (dados?.fazendo?.length || (!dados && !video.travado))) {
        gerarVoz(canal.id, video.formato, e.name, {}, pasta).catch((x) => console.error(`voz ${canal.id}/${e.name}: ${x.message}`))
      }
    }
  }
}
