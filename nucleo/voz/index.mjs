// Passo 2 da esteira: voz guia. Uma voz só por vídeo, um áudio por capítulo (seção) do roteiro.
// Núcleo sem assunto e sem motor fixo: a voz comum fica em voz.toml na raiz; o canal troca o que quiser em [voz] no canal.toml.
// O motor fica em motores/<nome>.mjs.
// Incremental: o resultado de cada capítulo é guardado pelo texto + motor + modelo + voz; só o que mudou é refeito.
// Guardado em dados/videos/<video>/voz/: voz.json e um .flac por texto narrado (voz-<hash>.flac): o nome segue o texto, não a posição,
// então trocar capítulos de ordem não troca os áudios. (Os cap-NN.flac de antes continuam valendo pelo voz.json.)
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'smol-toml'
import { criarTranca, gravarJson, lerJson, sha } from '@studio/base'
import { ErroDeCanal, ler, listar, PASTA_CANAIS, pastaDoVideo, pastasDeVideos } from '@studio/canais'
import { acompanhar, comTarefa } from '@studio/fila'
import { antesDeSair, aoEntrarNoPasso, avancarVideo, limparRodando, marcarRodando, moverVideo, passosDe, registrarAtividade, verVideo } from '@studio/videos'
import { enfileirar } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { arquivoDaEscuta, faltamNaFaixa, garantirEscuta, garantirFaixa, gravarCapitulos, lerFaixa, marcarAplicado, mudarFaixa, nivelDaFaixa, pedacosDoCapitulo, porAplicar, usadosDe } from './faixa.mjs'
import { gravadaDaSecao } from './gravacao.mjs'
import { automatico, desfazer, editar, hashDosPedacos } from './mudancas.mjs'
import { duracaoDe } from './pedacos.mjs'
import { secoesDoVideo } from './secoes.mjs'
import { conferirCorte } from './tomadas.mjs'
import { transcrever } from './whisper.mjs'

export { aprovarGravacao, caminhoDaEscuta, capitulosEmCorrecao, capitulosTravados, marcarCorrecao, travarRenderizados, descartarEnvio, desfazerGravacao, editarGravacao, gravacaoAprovada, prepararDeNovo, prepararGravadas, receberGravacao, retomarGravacoes, usarGravadas, verGravacao, verGravacaoDoCapitulo, voltarAoAutomatico } from './gravacao.mjs'

const dirVideo = pastaDoVideo
const dirDe = (id, video, pasta) => join(dirVideo(id, video, pasta), 'voz')
const CONCORRENCIA = 5 // o grátis deixa cada pedido lento, mas anda 5 ao mesmo tempo (medido em 30/12/2026)
const TAMANHO_MAXIMO = 1800 // caracteres por pedido; parágrafos inteiros, nunca cortados no meio

const VOZ_COMUM = fileURLToPath(new URL('../../voz.toml', import.meta.url))
const comTranca = criarTranca()
const rodandoAgora = new Map() // card -> trabalho em andamento (aceita mais capítulos enquanto roda)

// O Fish às vezes entrega o áudio pela metade sem erro nenhum. A fala normal fica perto de 15 caracteres por segundo
// (medido em 31/12/2026); muito acima disso, falta texto no áudio.
const LETRAS_POR_SEGUNDO = 18
const TEXTO_MINIMO_PARA_MEDIR = 200 // pedido curto varia demais de ritmo
const TENTATIVAS_DE_AUDIO_INTEIRO = 3

const segundosDoArquivo = async (arquivo) => Number(await rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo]))

async function sintetizarInteiro({ wav, texto, config, motor, chave }) {
  for (let tentativa = 1; ; tentativa++) {
    await writeFile(wav, await motor.sintetizar({ texto, config, chave }))
    if (texto.length < TEXTO_MINIMO_PARA_MEDIR || texto.length / (await segundosDoArquivo(wav)) <= LETRAS_POR_SEGUNDO) return
    if (tentativa === TENTATIVAS_DE_AUDIO_INTEIRO) throw Object.assign(new Error(`O áudio veio cortado ${tentativa} vezes seguidas. Tente refazer o capítulo daqui a pouco.`), { soDoCapitulo: true })
  }
}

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
      temporarios.push(wav)
      await sintetizarInteiro({ wav, texto: partes[i], config, motor, chave })
    }
    const destino = join(dir, nomeDoArquivo(hash))
    const entradas = temporarios.flatMap((t) => ['-i', t])
    const filtro = temporarios.map((_, i) => `[${i}:a]${i < temporarios.length - 1 ? 'apad=pad_dur=0.45' : 'anull'}[a${i}]`).join(';') + `;${temporarios.map((_, i) => `[a${i}]`).join('')}concat=n=${temporarios.length}:v=0:a=1[fim]`
    await rodar('ffmpeg', ['-v', 'error', '-y', ...entradas, '-filter_complex', filtro, '-map', '[fim]', '-c:a', 'flac', destino])
    const duracao = await segundosDoArquivo(destino)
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
  // Lido antes do arquivo: se já não está rodando aqui, o que se lê abaixo é o resultado final.
  const gerando = rodandoAgora.has(`${id}/${video}`)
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
    const rodando = gerando && dados.fazendo?.includes(s.n)
    return {
      n: s.n, titulo: s.titulo, palavras: s.paragrafos.join(' ').split(/\s+/).length,
      estado: guardado ? 'pronto' : rodando ? 'gerando' : falhou ? 'erro' : 'pendente',
      refazendo: !!rodando, // na fila ou sendo gerado, mesmo que o áudio antigo ainda toque
      duracao: guardado?.duracao ?? null, arquivo: guardado?.arquivo ?? null, versao: guardado?.em ?? null, erro: rodando ? '' : falhou ?? '', // refazer que falhou mantém o áudio antigo, com o aviso
    }
  })
  const prontos = capitulos.filter((c) => c.estado === 'pronto').length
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
  const dir = dirDe(id, video, pasta)
  const emCurso = rodandoAgora.get(chaveRodando)
  if (emCurso) {
    const secao = secoes.find((s) => s.n === refazer)
    if (!secao) return verVoz(id, formato, video, pasta)
    if (emCurso.aberto) {
      await emCurso.acrescentar(secao)
      return verVoz(id, formato, video, pasta)
    }
    await emCurso.fim // já estava fechando: começa outro logo depois
    return gerarVoz(id, formato, video, { refazer }, pasta)
  }
  const trabalho = { aberto: false, fim: null, acrescentar: null }
  rodandoAgora.set(chaveRodando, trabalho)
  await mkdir(dir, { recursive: true })
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const valido = (s) => {
    const hash = hashDaSecao(config, s)
    return !tudo && s.n !== refazer && dados.capitulos.some((c) => c.hash === hash && existsSync(join(dir, c.arquivo ?? '-')))
  }
  const fazer = secoes.filter((s) => !valido(s))
  await gravarJson(join(dir, 'voz.json'), { ...dados, voz: config, erros: {}, fazendo: fazer.map((s) => s.n) })
  trabalho.fim = produzir({ id, formato, video, pasta, dir, config, motor, secoes, fazer, chaveRodando, trabalho })
  trabalho.fim.catch((e) => console.error(`voz ${id}/${video}: ${e.message}`))
  return verVoz(id, formato, video, pasta)
}

async function produzir({ id, formato, video, pasta, dir, config, motor, secoes, fazer, chaveRodando, trabalho }) {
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
        // Falha do serviço (chave, limite) vale para todos: para o resto. Áudio cortado é só daquele capítulo.
        if (!e.soDoCapitulo) fila.length = 0
      }
    }
  }
  const ativos = new Set()
  const chamar = () => {
    const p = trabalhador().finally(() => ativos.delete(p))
    ativos.add(p)
  }
  // Pedido de mais um capítulo com a voz rodando entra na mesma fila.
  trabalho.acrescentar = async (s) => {
    if (fazer.some((x) => x.n === s.n) && (fila.some((x) => x.n === s.n) || (await lerJson(join(dir, 'voz.json'), {})).fazendo?.includes(s.n))) return
    delete erros[s.n]
    fazer.push(s)
    fila.push(s)
    const marcado = comTranca(dir, async () => {
      const d = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
      d.fazendo = [...new Set([...(d.fazendo ?? []), s.n])]
      await gravarJson(join(dir, 'voz.json'), d)
    })
    if (ativos.size < CONCORRENCIA) chamar()
    await marcado
    atualizar(texto())
  }
  try {
    for (let i = 0; i < Math.min(CONCORRENCIA, fazer.length); i++) chamar()
    trabalho.aberto = true
    while (ativos.size) await Promise.all(ativos)
  } finally {
    trabalho.aberto = false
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
        // E o card que nunca saiu do Roteiro com o áudio já recebido (esperava a capa, que o vertical não tem mais) segue daqui.
        // Áudio recusado espera outro envio; card que voltou ao Roteiro pela mão do Felipe fica onde ele pôs.
        const v = dados?.enviado && !dados.erro && !dados.cortando ? await verVideo(canal.id, video.formato, e.name, pasta).catch(() => null) : null
        if ((dados?.cortando && !video.travado) || (v?.atual === 0 && v.alcancado === 0)) avancarVideo(canal.id, video.formato, e.name, 'roteiro', pasta).catch((x) => console.error(`áudio ${canal.id}/${e.name}: ${x.message}`))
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
const aplicando = new Map() // `${id}/${video}` -> o que está sendo feito com o ajuste do corte

// `mudanca`: os campos que mudam, ou uma função que os devolve a partir do que está gravado (null = nada muda).
const mudarVoz = (dir, mudanca) => comTranca(dir, async () => {
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const novo = typeof mudanca === 'function' ? mudanca(dados) : mudanca
  if (novo) await gravarJson(join(dir, 'voz.json'), { ...dados, ...novo })
  return novo
})

const um = (x) => Math.round(x * 10) / 10
const resultadoDe = (faixa) => { const usados = usadosDe(faixa); return Object.fromEntries(faixa.arquivos.map((a, i) => [a.hash, { duracao: um(a.duracao), usado: um(usados[i]) }])) }

// O que o corte usa de fora; os testes trocam por versões sem Whisper e sem a fila do PC.
export const ferramentasDoCorte = { transcrever, enfileirar, esperarMemoria }

// ---- os arquivos enviados
// `enviado` é o que vale para o vídeo: um arquivo ({ arquivo, nome, hash, em }) ou vários que se completam ({ arquivos, hash, nome, em }).
// `lista` é a lista sendo montada na tela (envio em lote, arquivo tirado, ordem trocada): só vira `enviado` quando o corte é pedido, então o
// card nunca anda com um lote pela metade. Os originais ficam na pasta, mesmo tirados da lista.
const arquivosDe = (enviado) => (!enviado ? [] : enviado.arquivos ?? [enviado])
const juntar = (lista) => (lista.length < 2 ? lista[0] ?? null : { arquivos: lista, hash: sha(lista.map((a) => a.hash).join('+')), nome: `${lista.length} áudios`, em: lista.map((a) => a.em).sort().at(-1) })
const mesmaLista = (a, b) => juntar(a)?.hash === juntar(b)?.hash
const listaDe = (dados) => dados.lista ?? arquivosDe(dados.enviado)
// Repetida em dois arquivos, vale a última tomada: a ordem é a da gravação (data do arquivo), não a da escolha na tela.
const quando = (a) => Date.parse(a.gravado ?? a.em) || 0
const comLista = (dados, lista) => ({ lista: mesmaLista(lista, arquivosDe(dados.enviado)) ? null : lista })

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
  // O ajuste do corte à mão: `pendente` = há corte feito que ainda não está no vídeo.
  const faixa = dados.enviado ? await lerFaixa(dir) : null
  return {
    ajuste: { revisao: faixa?.revisao ?? 0, pendente: !gerando && !!faixa && prontos === caps.length && porAplicar(faixa, caps).length > 0, aplicando: aplicando.get(`${id}/${video}`) ?? '' },
    enviada: true, arquivo: dados.enviado ? { nome: dados.enviado.nome, em: dados.enviado.em } : null,
    arquivos: listaDe(dados).map((a) => ({ id: a.hash, nome: a.nome, em: a.em, gravado: a.gravado ?? null, novo: !arquivosDe(dados.enviado).some((x) => x.hash === a.hash), ...dados.resultado?.[a.hash] })),
    pendente: !!dados.lista, depois: gerando && !!dados.cortarDepois, gerando, etapa: gerando ? (dados.etapa ?? 'Preparando') : '',
    capitulos, prontos, total: capitulos.length, pronta: capitulos.length > 0 && prontos === capitulos.length,
    duracao: Math.round(capitulos.reduce((t, c) => t + (c.duracao ?? 0), 0)), original: dados.duracaoOriginal ?? null,
    erro: gerando ? '' : (dados.erro ?? ''), avisos: dados.avisos ?? [],
  }
}

async function podeMexerNoAudio(id, formato, video, pasta) {
  const v = await verVideo(id, formato, video, pasta)
  if (formato !== 'vertical') throw new ErroDeCanal('O envio de áudio pronto é só do formato vertical.')
  const roteiro = await lerJson(join(dirVideo(id, video, pasta), 'roteiro', 'estado.json'), {})
  if (roteiro.etapa !== 'aprovado') throw new ErroDeCanal('Aprove o roteiro antes de enviar o áudio.')
  // Cortando um áudio, os outros já podem chegar: entram no corte seguinte.
  if (!cortando.has(`${id}/${video}`) && v.passos[v.atual]?.estado === 'rodando') throw new ErroDeCanal('Esse vídeo tem trabalho rodando agora. Espere terminar.')
  return v
}

// Guarda o áudio como veio (nunca é alterado nem apagado) e o põe na lista. `aguardar`: faz parte de um lote, o corte é pedido depois do último
// (cortarAudios); sem isso, corta já. `substituir`: a lista recomeça com este. `gravado`: a data do arquivo, em ms.
export async function receberAudio(id, formato, video, nome, conteudo, pasta = PASTA_CANAIS, { aguardar = false, substituir = false, gravado } = {}) {
  await podeMexerNoAudio(id, formato, video, pasta)
  nome = String(nome ?? '').slice(-120)
  const ext = nome.match(FORMATOS_DE_AUDIO)?.[0].toLowerCase()
  if (!ext) throw new ErroDeCanal('Envie um áudio: mp3, wav, flac, ogg, opus, m4a ou aac.')
  if (!conteudo?.length) throw new ErroDeCanal('O arquivo chegou vazio.')
  const dir = dirDe(id, video, pasta)
  await mkdir(dir, { recursive: true })
  const hash = sha(conteudo)
  const arquivo = `original-${hash.slice(0, 8)}${ext}`
  if (!existsSync(join(dir, arquivo))) {
    await writeFile(join(dir, `.${arquivo}`), conteudo)
    await rename(join(dir, `.${arquivo}`), join(dir, arquivo))
  }
  const data = Number(gravado)
  const novo = { arquivo, nome, hash, em: new Date().toISOString(), ...(data > 0 && data <= Date.now() && { gravado: new Date(data).toISOString() }) }
  let repetido = false
  await mudarVoz(dir, (dados) => {
    const antes = substituir ? [] : listaDe(dados)
    repetido = antes.some((a) => a.hash === hash)
    if (repetido) return null
    const ordemManual = !substituir && !!dados.ordemManual
    const lista = [...antes, novo]
    if (!ordemManual) lista.sort((a, b) => quando(a) - quando(b))
    return { ...comLista(dados, lista), ordemManual }
  })
  await registrarAtividade(id, formato, video, repetido ? `Áudio repetido, já estava na lista: ${nome}` : `Áudio enviado: ${nome}`, repetido ? 'aviso' : 'ok', pasta)
  return { ...(await (aguardar ? verVoz : cortarAudios)(id, formato, video, pasta)), repetido }
}

// A lista da tela vira o áudio do vídeo.
const valerLista = async (dir, seAguardava = false) => !!(await mudarVoz(dir, (d) => (d.lista?.length && (!seAguardava || d.cortarDepois) ? { enviado: juntar(d.lista), lista: null, cortarDepois: false, resultado: null, erro: '', avisos: [] } : null)))

// Corta com os arquivos da lista e, com o roteiro aprovado, o card segue sozinho. Com um corte em andamento, este começa quando ele terminar.
export async function cortarAudios(id, formato, video, pasta = PASTA_CANAIS) {
  const v = await podeMexerNoAudio(id, formato, video, pasta)
  const dir = dirDe(id, video, pasta)
  const chave = `${id}/${video}`
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  if (!listaDe(dados).length) throw new ErroDeCanal('Não há áudio na lista. Envie pelo menos um.')
  if (cortando.has(chave)) {
    if (!dados.lista) return verVoz(id, formato, video, pasta)
    await mudarVoz(dir, { cortarDepois: true })
    if (cortando.has(chave)) return verVoz(id, formato, video, pasta)
  }
  const mudou = await valerLista(dir)
  if (!mudou) {
    if (v.atual > 0) return verVoz(id, formato, video, pasta) // a mesma lista de antes: o vídeo já está com ela
    await mudarVoz(dir, { erro: '' })
  }
  if (v.atual === null) return verVoz(id, formato, video, pasta)
  if (v.atual > 0) await moverVideo(id, formato, video, 'roteiro', pasta) // áudio novo: refaz o que mudar
  await avancarVideo(id, formato, video, 'roteiro', pasta)
  return verVoz(id, formato, video, pasta)
}

// Mexer na lista não corta nada: o vídeo segue com o que tinha até o corte ser pedido.
export async function mudarAudios(id, formato, video, { tirar, ordem, desfazer } = {}, pasta = PASTA_CANAIS) {
  await podeMexerNoAudio(id, formato, video, pasta)
  let tirado = null
  await mudarVoz(dirDe(id, video, pasta), (dados) => {
    const lista = listaDe(dados)
    if (desfazer === true) return { lista: null, cortarDepois: false, ordemManual: false }
    if (Array.isArray(ordem)) {
      const nova = ordem.map((h) => lista.find((a) => a.hash === h))
      if (nova.some((a) => !a) || new Set(ordem).size !== lista.length) throw new ErroDeCanal('A lista de áudios mudou. Tente de novo.')
      return { ...comLista(dados, nova), ordemManual: true }
    }
    tirado = lista.find((a) => a.hash === tirar)
    if (!tirado) throw new ErroDeCanal('Esse áudio não está mais na lista.')
    return comLista(dados, lista.filter((a) => a !== tirado))
  })
  if (tirado) await registrarAtividade(id, formato, video, `Áudio tirado da lista: ${tirado.nome} (o original fica guardado)`, 'aviso', pasta)
  return verVoz(id, formato, video, pasta)
}

// O que o Whisper ouviu em cada original fica guardado: acrescentar um complemento só ouve o complemento.
async function ouvirOriginais(dir, arquivos) {
  const saidaDe = (a) => join(dir, `ouvido-${a.hash.slice(0, 8)}.json`)
  const novos = arquivos.filter((a) => !existsSync(saidaDe(a))).map((a) => ({ audio: join(dir, a.arquivo), saida: join(dir, `.ouvido-${a.hash.slice(0, 8)}.json`), destino: saidaDe(a) }))
  if (novos.length) {
    await ferramentasDoCorte.transcrever(novos.map(({ audio, saida }) => ({ audio, saida })))
    for (const n of novos) if (await lerJson(n.saida, null)) await rename(n.saida, n.destino)
  }
  return Promise.all(arquivos.map(async (a) => ({ palavras: [], duracao: 0, ...(await lerJson(saidaDe(a), {})) })))
}

// O que a segunda escuta achou no áudio já cortado de um capítulo: fala a mais ou a menos que o roteiro.
function avisosDoCorte(faixa, { n, titulo }, palavras) {
  const doCap = new Set(pedacosDoCapitulo(faixa, n).map((p) => p.frase))
  const { sobras, faltas } = conferirCorte(faixa.frases.filter((f) => doCap.has(f.n)).flatMap((f) => f.texto.split(' ')), palavras)
  const lista = (x) => `"${x.slice(0, 3).map((y) => y.texto).join('" / "').slice(0, 240)}"`
  return [
    ...(sobras.length ? [`"${titulo}": o áudio cortado ainda tem fala fora do roteiro: ${lista(sobras)}. Ouça e, se for o caso, tire em "Ajustar o corte".`] : []),
    ...(faltas.length ? [`"${titulo}": não ouvi no áudio cortado: ${lista(faltas)}. Ouça e acerte em "Ajustar o corte" ou, se faltar mesmo, acrescente um áudio com a frase inteira.`] : []),
  ]
}

// Corta os originais pelo roteiro: um .flac por capítulo, como a voz guia, para a Direção e o render seguirem iguais.
async function cortarEnviado(id, formato, video, pasta) {
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  const arquivos = arquivosDe(dados.enviado)
  const varios = arquivos.length > 1
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  let marca = 'Cortando o áudio pelo roteiro'
  marcarRodando(id, video, 'roteiro', marca)
  const andar = async (texto) => { limparRodando(id, video, marca); marca = texto; marcarRodando(id, video, 'roteiro', texto); await mudarVoz(dir, { etapa: texto }) }
  try {
    await mudarVoz(dir, { cortando: true, erro: '', avisos: [] })
    return await ferramentasDoCorte.enfileirar(async (fila) => {
      const passo = async (texto, pct) => { fila.etapa(texto, pct); await andar(texto) }
      await ferramentasDoCorte.esperarMemoria((texto) => fila.etapa(texto, null))
      await passo(varios ? `Ouvindo os ${arquivos.length} áudios enviados` : 'Ouvindo o áudio enviado', 10)
      const faixa = await garantirFaixa(dir, dados.enviado, caps, arquivos, async () => {
        const ouvidos = await ouvirOriginais(dir, arquivos)
        await passo(varios ? 'Juntando os áudios pelo roteiro' : 'Comparando com o roteiro', 50)
        return ouvidos
      })
      const faltam = faltamNaFaixa(faixa)
      await mudarVoz(dir, { resultado: resultadoDe(faixa) })
      if (faltam.length) throw new Error(`Faltou gravar: "${faltam.slice(0, 3).join('" / "').slice(0, 300)}". Acrescente um áudio só com ${faltam.length === 1 ? 'essa frase' : `essas ${faltam.length} frases`}: o que já chegou continua valendo. Se ela foi gravada, devolva em "Ajustar o corte".`)
      await passo('Cortando o que não está no roteiro', 60)
      const cortes = await gravarCapitulos(dir, faixa, caps.map((c) => c.n), (n) => join(dir, nomeDoArquivo(caps.find((c) => c.n === n).hash)))
      // Com ajuste à mão herdado, a voz não é a do corte automático deste texto: a marca `tomada` muda a identidade dela.
      const aMao = (c, i) => cortes[i].corte !== hashDosPedacos(pedacosDoCapitulo(faixa, c.n, faixa.automatico))
      const feitos = caps.map((c, i) => ({ n: c.n, hash: c.hash, arquivo: nomeDoArquivo(c.hash), duracao: um(cortes[i].duracao), em: Date.now(), ...(aMao(c, i) && { tomada: cortes[i].corte }) }))
      // Confere o que sobrou: transcreve o áudio já cortado.
      await passo('Conferindo o áudio cortado', 80)
      const conferencias = feitos.map((f, i) => ({ audio: join(dir, f.arquivo), saida: join(dir, `.conferido-${i}.json`) }))
      await ferramentasDoCorte.transcrever(conferencias)
      const avisos = []
      for (const i of caps.keys()) {
        avisos.push(...avisosDoCorte(faixa, caps[i], (await lerJson(conferencias[i].saida, { palavras: [] })).palavras))
        await rm(conferencias[i].saida, { force: true })
      }
      const original = Math.round(faixa.arquivos.reduce((t, a) => t + a.duracao, 0))
      await mudarVoz(dir, { capitulos: feitos, duracaoOriginal: original, avisos })
      await marcarAplicado(dir, faixa.base, cortes)
      for (const a of avisos) await registrarAtividade(id, formato, video, a, 'aviso', pasta)
      const total = Math.round(feitos.reduce((t, f) => t + f.duracao, 0))
      await registrarAtividade(id, formato, video, varios ? `${arquivos.length} áudios juntados e cortados pelo roteiro: ${original} s viraram ${total} s (os originais ficam guardados)` : `Áudio cortado pelo roteiro: ${original} s viraram ${total} s (o original fica guardado)`, 'ok', pasta)
    }, { nome: `Cortar áudio: ${video}`, canal: id, tipo: 'voz' })
  } finally {
    await mudarVoz(dir, { cortando: false, etapa: '' })
    limparRodando(id, video, marca)
  }
}

// No vertical o Roteiro só termina com texto e áudio. Com o texto aprovado e o áudio por cortar, corta e então avança.
antesDeSair('roteiro', async (id, formato, video, pasta) => {
  if (formato !== 'vertical') return true
  const roteiro = await lerJson(join(dirVideo(id, video, pasta), 'roteiro', 'estado.json'), {})
  if (roteiro.etapa !== 'aprovado') return false
  const dir = dirDe(id, video, pasta)
  const chave = `${id}/${video}`
  if (!cortando.has(chave)) await valerLista(dir, true) // chegou mais áudio durante o corte anterior: agora valem todos juntos
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  if (!dados.enviado) return false
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  if (caps.length && caps.every((c) => c.guardado)) return true
  if (caps.length && !cortando.has(chave)) {
    const trabalho = cortarEnviado(id, formato, video, pasta).then(
      () => { cortando.delete(chave); return avancarVideo(id, formato, video, 'roteiro', pasta) },
      async (e) => {
        cortando.delete(chave)
        // Faltou frase, mas o complemento já chegou: tenta com ele antes de reclamar.
        if ((await lerJson(join(dir, 'voz.json'), {})).cortarDepois) return avancarVideo(id, formato, video, 'roteiro', pasta)
        await mudarVoz(dir, { erro: e.message })
        await registrarAtividade(id, formato, video, `Áudio: ${e.message}`, 'erro', pasta)
      },
    ).catch((e) => console.error(`áudio ${chave}: ${e.message}`))
    cortando.set(chave, trabalho)
  }
  return false
})
export const esperarCorte = (id, video) => cortando.get(`${id}/${video}`)

// ---- ajuste do corte à mão (nucleo/voz/faixa.mjs), a qualquer momento depois do primeiro corte, inclusive com o card já no Rascunho.
// Mexer só guarda o corte; o vídeo segue com o áudio que tinha até "Aplicar ao vídeo". Sem Claude.
async function abrirFaixa(id, formato, video, pasta) {
  await verVideo(id, formato, video, pasta)
  if (formato !== 'vertical') throw new ErroDeCanal('No horizontal o corte é ajustado no passo Gravação.')
  const roteiro = await lerJson(join(dirVideo(id, video, pasta), 'roteiro', 'estado.json'), {})
  if (roteiro.etapa !== 'aprovado') throw new ErroDeCanal('Aprove o roteiro antes de ajustar o corte.')
  if (cortando.has(`${id}/${video}`)) throw new ErroDeCanal('O áudio está sendo cortado agora. Espere terminar para ajustar.')
  const dir = dirDe(id, video, pasta)
  const dados = await lerJson(join(dir, 'voz.json'), { capitulos: [] })
  if (!dados.enviado) throw new ErroDeCanal('Envie o áudio antes de ajustar o corte.')
  const arquivos = arquivosDe(dados.enviado)
  const caps = await capitulosEnviados(dir, id, video, pasta, dados)
  const ouvir = () => ouvirOriginais(dir, arquivos)
  // Falta ouvir algum original: é o Whisper, na fila única.
  if (arquivos.some((a) => !existsSync(join(dir, `ouvido-${a.hash.slice(0, 8)}.json`)))) await ferramentasDoCorte.enfileirar(async (fila) => { fila.etapa('Ouvindo o áudio enviado', null); await ferramentasDoCorte.esperarMemoria((texto) => fila.etapa(texto, null)); await ouvir() }, { nome: `Ouvir o áudio: ${video}`, canal: id, tipo: 'voz' })
  return { dir, dados, caps, faixa: await garantirFaixa(dir, dados.enviado, caps, arquivos, ouvir) }
}

const resumoDaFaixa = async ({ dir, caps, faixa }) => ({
  pedacos: faixa.pedacos, revisao: faixa.revisao, aprovado: !porAplicar(faixa, caps).length,
  desfazer: (await lerJson(join(dir, 'faixa', 'passado.json'), [])).length, automatico: JSON.stringify(faixa.pedacos) === JSON.stringify(faixa.automatico),
})

// Tudo que a tela precisa para mostrar, tocar e mexer no corte: o mesmo que verGravacaoDoCapitulo, mais os arquivos.
export async function verAjuste(id, formato, video, pasta = PASTA_CANAIS) {
  const f = await abrirFaixa(id, formato, video, pasta)
  if (!arquivoDaEscuta(f.dir, f.faixa.base)) {
    await comTarefa({ nome: `Preparar o ajuste do corte: ${video}`, canal: id, tipo: 'voz' }, async (t) => { t.etapa('Preparando o som para ouvir na hora'); await garantirEscuta(f.dir, f.faixa) })
  }
  const { ouvidas, frases, limiar, duracao, arquivos, base } = f.faixa
  return { n: 0, titulo: 'o áudio', ouvidas, frases, limiar, duracao, inteiras: true, nivel: await nivelDaFaixa(f.dir), versao: base, arquivos: arquivos.map(({ nome, desde, duracao }) => ({ nome, desde, duracao })), conferencia: null, mudou: false, ...(await resumoDaFaixa(f)) }
}

export async function caminhoDaEscutaDoAjuste(id, video, pasta = PASTA_CANAIS) {
  const dir = dirDe(id, video, pasta)
  const faixa = await lerFaixa(dir)
  return faixa && arquivoDaEscuta(dir, faixa.base)
}

const mudarAjuste = async (id, formato, video, pasta, mudar) => {
  if (aplicando.has(`${id}/${video}`)) throw new ErroDeCanal('O corte está sendo aplicado ao vídeo. Espere terminar.')
  const { dir } = await abrirFaixa(id, formato, video, pasta)
  await mudarFaixa(dir, mudar)
  return resumoDaFaixa(await abrirFaixa(id, formato, video, pasta))
}
export const editarAjuste = (id, formato, video, corpo, pasta = PASTA_CANAIS) => mudarAjuste(id, formato, video, pasta, editar(corpo, 'O vídeo'))
export const desfazerAjuste = (id, formato, video, pasta = PASTA_CANAIS) => mudarAjuste(id, formato, video, pasta, desfazer())
export const ajusteAutomatico = (id, formato, video, pasta = PASTA_CANAIS) => mudarAjuste(id, formato, video, pasta, automatico())

// O corte ajustado vira o áudio do vídeo: só o capítulo que mudou é cortado de novo, a identidade da voz muda (`tomada`) e o card passa pelo
// Roteiro e segue sozinho, como com um áudio novo: Direção, montagem e render veem a voz diferente e refazem o que depende dela.
export async function aplicarAjuste(id, formato, video, { revisao = null, mesmoFaltando = false } = {}, pasta = PASTA_CANAIS) {
  const chave = `${id}/${video}`
  if (aplicando.has(chave)) throw new ErroDeCanal('O corte já está sendo aplicado ao vídeo. Espere terminar.')
  aplicando.set(chave, 'Aplicando o corte ao vídeo')
  let marca = ''
  try {
    const { dir, dados, caps, faixa } = await abrirFaixa(id, formato, video, pasta)
    const v = await verVideo(id, formato, video, pasta)
    const ocupado = v.passos.find((p) => p.estado === 'rodando')
    if (ocupado) throw new ErroDeCanal(`Esse vídeo tem trabalho rodando agora (${ocupado.situacao}). O ajuste fica guardado: aplique quando terminar.`)
    if (revisao !== null && revisao !== faixa.revisao) throw new ErroDeCanal('Esse áudio mudou em outra janela. Ouça de novo antes de aplicar.')
    const faltam = faltamNaFaixa(faixa)
    if (faltam.length && !mesmoFaltando) throw new ErroDeCanal(faltam.length === 1 ? 'Falta 1 frase do roteiro neste áudio.' : `Faltam ${faltam.length} frases do roteiro neste áudio.`)
    const fazer = porAplicar(faixa, caps)
    if (fazer.length) {
      marca = 'Aplicando o corte ajustado ao áudio'
      marcarRodando(id, video, v.passos[v.atual]?.id ?? 'roteiro', marca)
      const velhos = new Set()
      await comTarefa({ nome: `Aplicar o corte do áudio: ${video}`, canal: id, tipo: 'voz' }, async (t) => {
        t.etapa('Cortando o áudio pelo ajuste')
        const hashDe = (n) => caps.find((c) => c.n === n).hash
        const nome = (n, corte) => `voz-${hashDe(n)}-${corte}.flac`
        const cortes = await gravarCapitulos(dir, faixa, fazer, (n, corte) => join(dir, nome(n, corte)))
        const novos = cortes.map(({ n, corte, duracao }) => ({ n, hash: hashDe(n), arquivo: nome(n, corte), duracao: um(duracao), em: Date.now(), tomada: corte }))
        const trocou = await mudarVoz(dir, (d) => {
          if (d.enviado?.hash !== dados.enviado.hash) return null
          const ficam = d.capitulos.filter((c) => !novos.some((x) => x.hash === c.hash))
          for (const c of d.capitulos) if (!ficam.includes(c) && !novos.some((x) => x.arquivo === c.arquivo)) velhos.add(c.arquivo)
          // Os avisos eram da escuta do corte anterior.
          return { capitulos: [...ficam, ...novos].sort((a, b) => a.n - b.n), resultado: resultadoDe(faixa), duracaoOriginal: Math.round(faixa.arquivos.reduce((s, a) => s + a.duracao, 0)), erro: '', avisos: [] }
        })
        if (!trocou) throw new ErroDeCanal('Os áudios do vídeo mudaram agora mesmo. Abra o ajuste de novo.')
        await marcarAplicado(dir, faixa.base, cortes, [...new Set([...(faixa.aceitas ?? []), ...faltam])])
      })
      for (const a of velhos) await rm(join(dir, a), { force: true }).catch(() => {}) // é só o corte anterior; os originais ficam
      await registrarAtividade(id, formato, video, `Corte do áudio ajustado à mão e aplicado: ${Math.round(duracaoDe(faixa.pedacos))} s${faltam.length ? `, sem ${faltam.length === 1 ? 'uma frase' : `${faltam.length} frases`} do roteiro` : ''}`, 'ok', pasta)
      limparRodando(id, video, marca)
    }
    if (fazer.length || v.atual === 0) {
      if (v.atual > 0) await moverVideo(id, formato, video, 'roteiro', pasta)
      if (v.atual !== null) await avancarVideo(id, formato, video, 'roteiro', pasta)
    }
    return { ...(await resumoDaFaixa(await abrirFaixa(id, formato, video, pasta))), mudou: fazer.length > 0 }
  } finally {
    if (marca) limparRodando(id, video, marca)
    aplicando.delete(chave)
  }
}

