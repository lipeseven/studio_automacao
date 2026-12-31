// Montagem própria: o formato que declara [montagem.<formato>] modulo no canal.toml monta o vídeo do jeito dele, sem peças nem
// linha do tempo. O núcleo não sabe o que há dentro: chama o Diretor, a fila e o que o módulo do canal entregar.
//
// Contrato do módulo:
//   (dir: a pasta do card; tudo o que o módulo gerar fica dentro dela e some junto com ela)
//   preparar({ video, dir, titulo, paragrafos, audios, briefing, passo }) -> { codigo, carimbo, duracao }
//       codigo: pasta (absoluta) em que o Diretor pode escrever; carimbo: muda quando a voz ou o texto mudam.
//   contexto() -> regras e estilo, texto inteiro
//   instrucoes({ video, dir, motivo, ajustes, erro, folhas }) -> pedido ao Diretor (motivo: primeira, voz, ajuste ou revisao)
//   conferir({ video, dir, passo }) -> { marcas, erros, folhas }
//   renderizar({ video, dir, marcas, tudo, passo }) -> caminho do .mp4 final
// Opcionais:
//   aoPublicar({ video, dir, passo })  a publicação chama antes de apagar a pasta do card, para o canal guardar o que reaproveita.
//       Se lançar erro, nada é apagado e "Continuar de onde parou" chama de novo: precisa poder rodar mais de uma vez.
//       passo(mensagem) conta o andamento (Fila e card).
//   avisos({ titulo, briefing }) -> string[]  o que o canal não tem para este vídeo (lista vazia = tudo certo). Chamado quando o
//       roteiro entra, ao abrir o vídeo e antes do Rascunho; sem Claude e sem travar nada. briefing = roteiro/briefing.md ou vazio.
//   CONFERIR_AVISOS = 'rótulo' e conferirAvisos({ titulo, briefing }) -> { ok, texto }  (os dois juntos) botão no aviso, na tela do
//       vídeo: confere na hora se o que faltava já chegou e diz o que ainda falta (até 400 caracteres). Rápido e sem Claude.
//       Quando o que chegou ainda precisa de preparo, devolve também preparar: { chave, nome } e o núcleo começa prepararAviso.
//   prepararAviso({ chave, passo, pesado, pedir }) -> { texto }  roda em segundo plano, um por chave (nucleo/edicao/preparo.mjs), e lança
//       erro com o motivo. passo(texto, pct) conta o andamento (tela do vídeo e Fila); pesado(nome, async (passo) => ...) põe trabalho
//       pesado na fila única; pedir(pedido, opcoes) é o pedirAoClaude com a espera da cota. Precisa poder rodar de novo: a Oficina o
//       chama outra vez se fechar no meio. Quem lê arquivos do acervo trabalha numa cópia: os originais nunca são alterados.
//   DIRECAO = 'arquivo.md'  documento de direção de arte, relativo à pasta do módulo. Depois que o Felipe decide as regras do vídeo
//       publicado, o Opus propõe o texto novo e só o aprovado é gravado (nucleo/publicacao/documento.mjs).
import { mkdir, readFile, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gravarJson, lerJson } from '@studio/base'
import { ErroDeCanal, ler, listar, PASTA_CANAIS, pastaDoVideo } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, enfileirar } from '@studio/fila'
import { esperarMemoria } from '@studio/maquina'
import { secoesDoRoteiro } from '@studio/roteiro'
import { caminhoDoAudio } from '@studio/voz'
import { comecarPreparo, preparosParados } from './preparo.mjs'
import { normalizarVideo, textoDoVolume } from './volume.mjs'
import { avaliarAvisos, avancarVideo, limparRodando, marcarRodando, quemAvisa, registrarAtividade, verVideo } from '@studio/videos'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const dirVideo = pastaDoVideo

export async function montagemPropria(id, formato, pasta) {
  const modulo = (await ler(id, pasta)).montagem?.[formato]?.modulo
  return modulo ? import(pathToFileURL(join(pasta, id, modulo)).href) : null
}

quemAvisa(async (id, formato, pasta, dados) => {
  const mod = await montagemPropria(id, formato, pasta)
  return mod?.avisos ? await mod.avisos(dados) : null
})

// Rótulo do botão que confere os avisos; vazio = o canal não tem. Módulo com defeito não derruba a tela do vídeo.
export async function rotuloDaConferencia(id, formato, pasta = PASTA_CANAIS) {
  const mod = await montagemPropria(id, formato, pasta).catch(() => null)
  return typeof mod?.conferirAvisos === 'function' ? String(mod.CONFERIR_AVISOS ?? '') : ''
}

// O clique no botão: pergunta ao canal, anota na Atividade, começa o preparo que ele pedir e reavalia os avisos (o resolvido some do card).
export async function conferirAvisosDoCanal(id, formato, video, pasta = PASTA_CANAIS, meios = {}) {
  const { titulo } = await verVideo(id, formato, video, pasta)
  const rotulo = await rotuloDaConferencia(id, formato, pasta)
  if (!rotulo) throw new ErroDeCanal('Este canal não tem o que conferir.')
  const briefing = await readFile(join(dirVideo(id, video, pasta), 'roteiro/briefing.md'), 'utf8').catch(() => '')
  const mod = await montagemPropria(id, formato, pasta)
  const r = await mod.conferirAvisos({ titulo, briefing })
  const resposta = { ok: r.ok === true, texto: String(r.texto ?? '').trim().slice(0, 400) }
  if (r.preparar && typeof mod.prepararAviso === 'function') {
    const { situacao } = await comecarPreparo({ id, formato, videos: [video], pasta, mod, ...r.preparar, meios })
    resposta.preparando = true
    if (situacao !== 'comecou') resposta.texto = `${r.preparar.nome}: já está em andamento${situacao === 'andando' ? '. Acompanhe aqui ou na Fila.' : ' em outra janela da Oficina.'}`
  }
  await registrarAtividade(id, formato, video, `${rotulo}: ${resposta.texto}`, resposta.ok ? 'ok' : resposta.preparando ? 'info' : 'aviso', pasta)
  await avaliarAvisos(id, formato, video, pasta)
  return resposta
}

// Ao ligar a Oficina: o preparo que estava rodando quando ela fechou continua de onde parou.
export async function retomarPreparos(pasta = PASTA_CANAIS, meios = {}) {
  for (const canal of await listar(pasta)) {
    for (const formato of canal.erro ? [] : canal.formatos) {
      const parados = await preparosParados(canal.id, formato, pasta)
      const mod = parados.length ? await montagemPropria(canal.id, formato, pasta) : null
      if (typeof mod?.prepararAviso !== 'function') continue
      for (const { chave, nome, videos } of parados) await comecarPreparo({ id: canal.id, formato, videos, pasta, mod, chave, nome, meios })
    }
  }
}

export async function verPropria(id, formato, video, pasta, gerando) {
  const v = await verVideo(id, formato, video, pasta)
  const dir = join(dirVideo(id, video, pasta), 'edicao')
  const estado = await lerJson(join(dir, 'estado.json'), { etapa: 'vazio' })
  const meta = await lerJson(join(dir, 'propria.json'), {})
  const feito = await stat(join(dir, 'rascunho.mp4')).catch(() => null)
  const pronta = !gerando && !!feito && estado.etapa === 'pronta'
  return {
    propria: true,
    etapa: gerando ? estado.etapa : estado.etapa === 'erro' ? 'erro' : pronta ? 'pronta' : 'vazio',
    gerando, mensagem: estado.mensagem ?? '', erro: gerando ? '' : estado.erro ?? '', feitos: estado.pct ?? 0, total: 100,
    pronta, aprovada: v.atual > v.passos.findIndex((p) => p.id === 'rascunho'),
    numero: (await lerJson(join(dir, 'versao.json'), { n: 0 })).n, versao: feito ? Math.round(feito.mtimeMs) : 0, segundos: Math.round(meta.duracao ?? 0),
    ajustes: await lerJson(join(dir, 'ajustes.json'), []),
    identidade: null, capitulos: [], pecasNovas: [], editados: [], alteracoes: [], som: { ligado: false, sons: [] },
  }
}

// O pedido de ajuste é gravado antes de começar: se a Oficina fechar no meio, ele continua pendente.
export async function guardarAjuste(id, video, pasta, texto) {
  const dir = join(dirVideo(id, video, pasta), 'edicao')
  await mkdir(dir, { recursive: true })
  const lista = await lerJson(join(dir, 'ajustes.json'), [])
  await gravarJson(join(dir, 'ajustes.json'), [...lista, { texto: String(texto).trim().slice(0, 1500), quando: new Date().toISOString(), feito: false }])
}

export async function produzirPropria({ id, formato, video, pasta, mod, tudo = false, semClaude = false, meios = {} }) {
  const base = dirVideo(id, video, pasta)
  const dir = join(base, 'edicao')
  await mkdir(dir, { recursive: true })
  const tarefa = acompanhar({ nome: `Montagem do vídeo: ${video}`, canal: id, tipo: 'rascunho' })
  let marca = ''
  let erroFinal = ''
  const passo = async (etapa, mensagem, pct) => {
    if (marca) limparRodando(id, video, marca)
    marca = mensagem
    marcarRodando(id, video, 'rascunho', mensagem)
    tarefa.etapa(mensagem, pct)
    await gravarJson(join(dir, 'estado.json'), { etapa, mensagem, pct: pct ?? 0, erro: '' })
  }
  // Trabalho pesado entra na fila única, um por vez.
  const pesado = (nome, etapa, fazer) => enfileirar(async (fila) => {
    await esperarMemoria((texto) => fila.etapa(texto, null))
    return fazer(async (mensagem, pct) => { fila.etapa(mensagem, pct); await passo(etapa, mensagem, pct) })
  }, { nome: `${nome}: ${video}`, canal: id, tipo: 'render' })
  try {
    const { titulo } = await verVideo(id, formato, video, pasta)
    await passo('preparando', 'Preparando a voz e os tempos das palavras')
    const secoes = secoesDoRoteiro(await readFile(join(base, 'roteiro', 'roteiro.md'), 'utf8'))
    const paragrafos = secoes.flatMap((s) => (s.titulo ? [`${s.titulo}.`, ...s.paragrafos] : s.paragrafos))
    const audios = []
    for (const [n] of secoes.entries()) {
      const arquivo = await (meios.audio ?? caminhoDoAudio)(id, video, n, pasta)
      if (arquivo) audios.push(arquivo)
    }
    if (!audios.length) throw new Error('O áudio deste vídeo ainda não foi cortado pelo roteiro.')
    const briefing = await readFile(join(base, 'roteiro', 'briefing.md'), 'utf8').catch(() => '')
    const info = await pesado('Preparar a voz', 'preparando', (andar) => mod.preparar({ video, dir: base, titulo, paragrafos, audios, briefing, passo: andar }))

    const meta = await lerJson(join(dir, 'propria.json'), {})
    const ajustes = await lerJson(join(dir, 'ajustes.json'), [])
    const pendentes = ajustes.filter((a) => !a.feito)
    const motivo = !meta.carimbo ? 'primeira' : meta.carimbo !== info.carimbo ? 'voz' : pendentes.length ? 'ajuste' : null
    if (semClaude && !meta.carimbo) throw new Error('Este vídeo ainda não foi escrito pelo Diretor: o primeiro rascunho precisa do Claude.')

    let conferido = null
    const conferir = () => pesado('Conferir o vídeo', 'conferindo', (andar) => mod.conferir({ video, dir: base, passo: andar }))
    if (motivo && !semClaude) {
      const escrever = [relative(RAIZ, info.codigo).replace(/\\/g, '/')]
      const contexto = await mod.contexto()
      const dirigir = async (m, extra, mensagem) => {
        await passo('capitulos', mensagem)
        const pedido = mod.instrucoes({ video, dir: base, motivo: m, ajustes: pendentes.map((a) => a.texto), ...extra })
        await (meios.pedir ?? pedirAoClaude)(pedido, {
          tarefa: 'montagem-propria', ferramentas: ['Read', 'Glob', 'Grep', 'Write', 'Edit'], escrever, minutos: 90, contexto,
          aoEsperar: (volta) => passo('capitulos', `Cota do Claude esgotada: retomo sozinho às ${volta}`),
        })
        conferido = await conferir()
      }
      // Até 3 tentativas: o que a conferência achar volta ao Diretor.
      const ateDarCerto = async (m, extra, mensagem) => {
        let erro = ''
        for (let t = 0; t < 3; t++) {
          await dirigir(m, { ...extra, erro }, t ? `O Diretor está corrigindo o que a conferência achou (tentativa ${t + 1} de 3)` : mensagem)
          if (!conferido.erros.length) return
          erro = conferido.erros.slice(0, 40).join('\n')
        }
        throw new Error(`O vídeo não passou na conferência depois de 3 tentativas: ${conferido.erros[0]}`)
      }
      await ateDarCerto(motivo, {}, motivo === 'ajuste' ? 'O Diretor está fazendo o ajuste pedido' : motivo === 'voz' ? 'O Diretor está acertando o vídeo à voz nova' : 'O Diretor está escrevendo o vídeo (pode passar de meia hora)')
      // Primeira montagem: o Diretor ainda olha os quadros e corrige o que só se vê.
      if (motivo === 'primeira') await ateDarCerto('revisao', { folhas: conferido.folhas }, 'O Diretor está revendo os quadros do vídeo')
    } else {
      conferido = await conferir()
      if (conferido.erros.length) throw new Error(`O vídeo não passou na conferência: ${conferido.erros[0]}`)
    }
    await gravarJson(join(dir, 'propria.json'), { ...meta, carimbo: semClaude ? meta.carimbo : info.carimbo, duracao: info.duracao })
    // Sem o Claude o pedido segue pendente.
    if (!semClaude) await gravarJson(join(dir, 'ajustes.json'), ajustes.map((a) => ({ ...a, feito: true })))

    const final = await pesado('Render', 'renderizando', (andar) => mod.renderizar({ video, dir: base, marcas: conferido.marcas, tudo, passo: andar }))
    if (!existsSync(final)) throw new Error('O render terminou sem o arquivo final.')
    // O som deste formato é do módulo do canal; o volume final é o de todos.
    const volume = await pesado('Volume final', 'renderizando', (andar) => (meios.volume ?? normalizarVideo)(final, dir, (texto) => andar(texto, 97)))
    const { n } = await lerJson(join(dir, 'versao.json'), { n: 0 })
    await gravarJson(join(dir, 'versao.json'), { n: n + 1 })
    await gravarJson(join(dir, 'estado.json'), { etapa: 'pronta', mensagem: '', pct: 100, erro: '' })
    await registrarAtividade(id, formato, video, `Rascunho v${n + 1} pronto${textoDoVolume(volume)}`, 'ok', pasta)
  } catch (e) {
    erroFinal = e.message
    await gravarJson(join(dir, 'estado.json'), { etapa: 'erro', mensagem: '', erro: e.message })
    await registrarAtividade(id, formato, video, `Rascunho: ${e.message}`, 'erro', pasta)
  } finally {
    if (marca) limparRodando(id, video, marca)
    tarefa.fim(erroFinal || undefined)
  }
}

export async function aprovarPropria(id, formato, video, pasta) {
  await registrarAtividade(id, formato, video, 'Rascunho aprovado', 'ok', pasta)
  await avancarVideo(id, formato, video, 'rascunho', pasta)
}
