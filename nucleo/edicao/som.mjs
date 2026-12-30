// Som do vídeo: efeitos e música de fundo por cima da voz guia. O mixador roda depois da junção, sobre o vídeo inteiro, e nunca recodifica
// a imagem: mexer só em som não refaz bloco nenhum. Nada aqui cria áudio; só mistura gravações do acervo do canal.
// - Liga por canal e formato: [som] ou [som.<formato>] no canal.toml. Canal de catálogo sequencial (estilo = "catalogo") nunca tem som.
// - Os sons de um formato estão em som/catalogo.json, na pasta de estilo dele: um formato não vê os do outro. Os arquivos ficam no acervo.
// - Os sons de um capítulo estão em edicao/cap-NN/som.json, presos à cena e ao campo de tempo dela. Os segundos nunca são guardados: quando a
//   voz ou a cena mudam, o som vai junto.
// - O que está no vídeo de agora fica em edicao/renderizado/cap-NN.som.json: base do "falta renderizar", do desfazer e dos créditos.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readdir, rm } from 'node:fs/promises'
import { dirname, isAbsolute, join } from 'node:path'
import { criarTranca, gravarJson, lerJson } from '@studio/base'
import { ErroDeCanal, estiloDoVideo, FORMATOS, PASTA_CANAIS, pastaDoEstilo } from '@studio/canais'
import { ehTempo } from './ancoras.mjs'
import { gravarNoVolume } from './volume.mjs'

const nome2 = (n) => String(n + 1).padStart(2, '0')
const num = (v) => typeof v === 'number' && Number.isFinite(v)
const seg = (s) => `${s.toFixed(2)} s`

// ---------------------------------------------------------------- configuração
//   ligado = true               desliga com false; sem [som] nenhum, o formato não tem som
//   musica = true               false: só efeitos
//   efeitos_por_minuto = 13     acima disso a conferência devolve ao Diretor
//   internet = true             false: não procura no Freesound, só no acervo
export function opcoesDeSom(canal, formato) {
  const geral = Object.fromEntries(Object.entries(canal.som ?? {}).filter(([k]) => !Object.hasOwn(FORMATOS, k)))
  const junto = { ...geral, ...canal.som?.[formato] }
  const declarado = Object.keys(geral).length > 0 || !!canal.som?.[formato]
  return {
    ligado: declarado && junto.ligado !== false && estiloDoVideo(canal, formato).estilo !== 'catalogo',
    musica: junto.musica !== false,
    internet: junto.internet !== false,
    efeitosPorMinuto: num(junto.efeitos_por_minuto) && junto.efeitos_por_minuto > 0 ? junto.efeitos_por_minuto : 13,
  }
}

// ---------------------------------------------------------------- catálogo de sons do formato
// Entrada: { id, tipo: "efeito"|"musica", uso, arquivo (dentro do acervo), ataque, duracao, nome, autor, fonte, link, licenca, licencaUrl }.
// `ataque` = segundo do ponto forte dentro do arquivo: é ele que cai no instante pedido. Opcionais: `item` (id no acervo) e `aConfirmar`
// (veio da internet e o Felipe ainda não confirmou: toca no vídeo que o usa, mas não é oferecido ao Diretor).
export const arquivoDoCatalogo = (canal, formato, pasta = PASTA_CANAIS) => join(pastaDoEstilo(canal, formato, pasta), 'som', 'catalogo.json')

// Só entra em vídeo: domínio público (CC0), CC BY puro (com crédito) ou gravação do próprio Felipe. NC, ND, SA e o resto não.
export function tipoDaLicenca({ licenca = '', licencaUrl = '' } = {}) {
  const t = `${licenca} ${licencaUrl}`.toLowerCase()
  if (/\b(nc|nd|sa)\b|non-?commercial|no-?deriv|share-?alike|sampling/.test(t)) return null
  if (/\bcc0\b|publicdomain\/zero/.test(t)) return 'cc0'
  if (/\bcc[ -]by\b|licenses\/by\/|^\s*attribution\b/.test(t)) return 'cc-by'
  if (/^\s*pr[oó]pria\b/.test(t)) return 'propria'
  return null
}

function motivoDeFora(s, acervo) {
  if (!s?.id || !s.arquivo) return 'entrada incompleta no catálogo'
  if (isAbsolute(s.arquivo) || s.arquivo.split(/[\\/]/).includes('..')) return 'arquivo fora do acervo'
  const licenca = tipoDaLicenca(s)
  if (!licenca) return `licença não aceita (${s.licenca || 'sem licença'})`
  if (licenca === 'cc-by' && !(s.autor && s.link)) return 'CC BY sem autor ou link: não dá para creditar'
  if (!(s.duracao > 0) || !(s.ataque >= 0)) return 'sem duração ou ataque medidos'
  if (!existsSync(join(acervo, s.arquivo))) return 'arquivo não está no acervo'
  return ''
}

// Todos os sons do formato; `motivo` vazio = pode ir para o vídeo.
export async function listarSons(canal, formato, pasta = PASTA_CANAIS) {
  const lista = await lerJson(arquivoDoCatalogo(canal, formato, pasta), [])
  const acervo = join(pasta, canal.id, 'acervo')
  const sons = Array.isArray(lista) ? lista : []
  // Arquivo renomeado ou mudado de pasta no acervo: o índice diz onde ele está agora.
  const sumiu = (s) => !!s?.arquivo && !existsSync(join(acervo, s.arquivo))
  const itens = sons.some(sumiu) ? (await lerJson(join(acervo, '.indice.json'), {}))?.itens ?? [] : []
  const noLugar = (s) => {
    const i = sumiu(s) && itens.find((x) => x.tipo === 'audio' && (x.id === s.item || (!!s.link && x.link === s.link)))
    return i ? { ...s, arquivo: i.arquivo } : s
  }
  return sons.map(noLugar).map((s) => ({ ...s, tipo: s?.tipo ?? 'efeito', motivo: motivoDeFora(s, acervo) }))
}
export const sonsDisponiveis = async (canal, formato, pasta = PASTA_CANAIS) => new Map((await listarSons(canal, formato, pasta)).filter((s) => !s.motivo).map((s) => [s.id, s]))

// Põe (ou troca, pelo id) um som no catálogo do formato. O arquivo já precisa estar no acervo; ataque e duração são medidos se não vierem.
const trancaDoCatalogo = criarTranca()
// Lê, muda e grava o catálogo sem perder a mudança de outro pedido ao mesmo tempo.
export function mudarCatalogo(canal, formato, mudar, pasta = PASTA_CANAIS) {
  const arq = arquivoDoCatalogo(canal, formato, pasta)
  return trancaDoCatalogo(arq, async () => {
    const lista = mudar(await lerJson(arq, []))
    await mkdir(dirname(arq), { recursive: true })
    await gravarJson(arq, lista)
  })
}
export async function registrarSom(canal, formato, entrada, pasta = PASTA_CANAIS) {
  const acervo = join(pasta, canal.id, 'acervo')
  if (!/^[a-z0-9][a-z0-9-]*$/.test(entrada?.id ?? '')) throw new ErroDeCanal('O som precisa de um id em minúsculas, números e hífen.')
  const antes = motivoDeFora({ duracao: 1, ataque: 0, ...entrada }, acervo)
  if (antes) throw new ErroDeCanal(`Esse som não pode entrar: ${antes}.`)
  const medido = num(entrada.duracao) && num(entrada.ataque) ? {} : await medirSom(join(acervo, entrada.arquivo))
  const som = { tipo: 'efeito', ...medido, ...entrada }
  const motivo = motivoDeFora(som, acervo)
  if (motivo) throw new ErroDeCanal(`Esse som não pode entrar: ${motivo}.`)
  await mudarCatalogo(canal, formato, (lista) => (lista.some((s) => s.id === som.id) ? lista.map((s) => (s.id === som.id ? som : s)) : [...lista, som]), pasta)
  return som
}

// ---------------------------------------------------------------- som.json do capítulo
const CAMPOS_EFEITO = ['cena', 'em', 'desvio', 'som', 'nivel', 'de', 'dura', 'ate', 'entra', 'sai', 'ataque', 'efeito', 'motivo']
const CAMPOS_MUSICA = ['som', 'de', 'ate', 'nivel', 'pula', 'entra', 'sai', 'motivo']
const so = (o, campos) => Object.fromEntries(campos.filter((k) => o?.[k] !== undefined && o[k] !== null).map((k) => [k, o[k]]))
const PONTO = ['cena', 'em', 'desvio']
const arrumarMusica = (m) => ({ ...so(m, CAMPOS_MUSICA), de: so(m?.de, PONTO), ate: so(m?.ate, PONTO) })
export const arrumarSom = (s) => ({
  versao: 1,
  efeitos: (Array.isArray(s?.efeitos) ? s.efeitos : []).map((e) => so(e, CAMPOS_EFEITO)),
  musica: (Array.isArray(s?.musica) ? s.musica : []).map(arrumarMusica),
  ...(Array.isArray(s?.recusados) && s.recusados.length && { recusados: s.recusados }), // sons de efeito que o Felipe tirou: não voltam
})
export const arquivoDoSom = (dir, n) => join(dir, `cap-${nome2(n)}`, 'som.json')
// null = o capítulo não tem som.json (ou ele não é um JSON legível).
export async function lerSom(dir, n) {
  const s = await lerJson(arquivoDoSom(dir, n), null)
  return s && typeof s === 'object' ? arrumarSom(s) : null
}
export const gravarSom = (dir, n, som) => gravarJson(arquivoDoSom(dir, n), arrumarSom(som))

// Instante (segundos do capítulo) de { cena, em, desvio }: `em` é "inicio", "fim" ou um campo de tempo da cena. Em lista de instantes
// (tempos...), "temposEntrada.0" é o primeiro.
export function instanteDoSom(linha, { cena, em = 'inicio', desvio = 0 } = {}) {
  const c = linha.cenas.find((x) => x.id === cena)
  if (!c) throw new Error(`a cena "${cena}" não existe`)
  if (!num(desvio)) throw new Error('o desvio não é um número')
  if (em === 'inicio' || em === 'fim') return c[em] + desvio
  const [campo, i] = String(em).split('.')
  const valor = c.props?.[campo]
  const t = !ehTempo(campo, valor) ? NaN : typeof valor === 'number' ? valor : i === undefined ? NaN : Number(valor.split(/\s+/).filter(Boolean)[i] ?? NaN)
  if (!Number.isFinite(t)) throw new Error(`a cena "${cena}" não tem o tempo "${em}"`)
  return c.inicio + t + desvio
}

const FOLGA_DA_CENA = 1 // o som pode começar ou cair um pouco fora da cena a que está preso (transição), nunca longe dela
function conferirPonto(linha, ponto) {
  const t = instanteDoSom(linha, ponto)
  const c = linha.cenas.find((x) => x.id === ponto.cena)
  if (t < -0.01 || t > linha.duracao + 0.01) throw new Error(`o instante ${seg(t)} cai fora do capítulo`)
  if (t < c.inicio - FOLGA_DA_CENA || t > c.fim + FOLGA_DA_CENA) throw new Error(`o instante ${seg(t)} cai longe da cena "${c.id}" (${seg(c.inicio)} a ${seg(c.fim)}); prenda à cena certa`)
  return t
}
const conferirNumeros = (o, campos) => { for (const k of campos) if (o[k] !== undefined && !(num(o[k]) && (k === 'nivel' || o[k] >= 0))) throw new Error(`"${k}" inválido`) }

// O que impede um item de tocar. Devolve o motivo ou ''. Vale para o Diretor, para a edição à mão e para o mixador.
export function erroDoItem(tipo, item, linha, sons) {
  try {
    const s = sons.get(item.som)
    if (!s) throw new Error(`o som "${item.som}" não existe ou não está disponível para este formato`)
    if (tipo === 'efeito') {
      conferirNumeros(item, ['nivel', 'de', 'dura', 'entra', 'sai', 'ataque'])
      const comeca = conferirPonto(linha, item)
      if (item.ate !== undefined && instanteDoSom(linha, { cena: item.cena, em: item.ate }) - comeca < 0.05) throw new Error('o efeito termina antes de começar')
      if (item.dura === 0) throw new Error('"dura" não pode ser zero')
      if ((item.de ?? 0) >= s.duracao) throw new Error(`"de" passa do fim do som (${seg(s.duracao)})`)
    } else {
      conferirNumeros(item, ['nivel', 'pula', 'entra', 'sai'])
      if (conferirPonto(linha, item.ate) - conferirPonto(linha, item.de) < 1) throw new Error('o trecho da música tem menos de 1 s ou termina antes de começar')
      if ((item.pula ?? 0) >= s.duracao) throw new Error(`"pula" passa do fim da música (${seg(s.duracao)})`)
    }
    return ''
  } catch (e) { return e.message }
}

const LONGO = 6 // segundos: gravação maior que isso só toca um pedaço declarado
export const limiteDeEfeitos = (duracao, opcoes) => Math.max(2, Math.ceil((opcoes.efeitosPorMinuto * duracao) / 60))

// Conferência da entrega do Diretor: além do que impede de tocar, o que estraga (alto demais, longo demais, demais).
// Devolve { erros: [texto], limpo: som.json só com o que passa }. `soTocar`: capítulo já montado, em que os níveis e a quantidade podem ser
// escolha do Felipe; só conta o que impede de tocar.
export function conferirSom(som, linha, sons, opcoes, { soTocar = false } = {}) {
  const erros = []
  const efeitos = []
  const musica = []
  for (const [i, e] of som.efeitos.entries()) {
    const erro = erroDoItem('efeito', e, linha, sons)
      || (soTocar ? '' : e.nivel > 0 ? `nível ${e.nivel} dB: efeito não passa da voz (use 0 ou menos)`
        : e.dura === undefined && e.ate === undefined && sons.get(e.som).duracao - (e.de ?? 0) > LONGO ? `"${e.som}" é uma gravação longa: diga "de" e "dura"` : '')
    if (erro) erros.push(`Efeito ${i + 1} (${e.som}, cena ${e.cena}): ${erro}.`)
    else efeitos.push(e)
  }
  let anterior = null
  const naOrdem = [...som.musica.entries()].sort(([, a], [, b]) => { try { return instanteDoSom(linha, a.de) - instanteDoSom(linha, b.de) } catch { return 0 } })
  for (const [i, m] of naOrdem) {
    let erro = opcoes.musica || soTocar ? erroDoItem('musica', m, linha, sons) : 'este formato não usa música de fundo'
    if (!erro && !soTocar) {
      const [a, b, s] = [instanteDoSom(linha, m.de), instanteDoSom(linha, m.ate), sons.get(m.som)]
      if (m.nivel > -10) erro = `nível ${m.nivel} dB: música de fundo fica 10 dB ou mais abaixo da voz`
      else if (b - a > s.duracao - (m.pula ?? 0) + 0.05) erro = `o trecho tem ${seg(b - a)} e a música só tem ${seg(s.duracao - (m.pula ?? 0))}`
      else if (anterior !== null && a < anterior - 3) erro = 'duas músicas ao mesmo tempo'
      else anterior = b
    }
    if (erro) erros.push(`Música ${i + 1} (${m.som}): ${erro}.`)
    else musica.push(m)
  }
  const limite = limiteDeEfeitos(linha.duracao, opcoes)
  let ficam = efeitos
  const contam = efeitos.filter((e) => !e.efeito) // som de digitação e embaralhamento não conta: vem da tela
  if (contam.length > limite && !soTocar) {
    erros.push(`Efeitos demais: ${contam.length} em ${seg(linha.duracao)}; o máximo é ${limite}. Deixe só os que marcam o que muda na tela.`)
    const maisFortes = new Set([...contam].sort((a, b) => (b.nivel ?? NIVEL_EFEITO) - (a.nivel ?? NIVEL_EFEITO)).slice(0, limite))
    ficam = efeitos.filter((e) => e.efeito || maisFortes.has(e))
  }
  return { erros, limpo: { versao: 1, efeitos: ficam, musica } }
}

// ---------------------------------------------------------------- som dos efeitos da tela (digitação e embaralhamento)
// `id`: começo do id do som no catálogo do formato; `busca`: o que procurar no Freesound quando não há nenhum.
export const SONS_DE_EFEITO = {
  digitacao: { id: 'teclado', busca: 'keyboard typing', uso: 'teclado' },
  embaralhamento: { id: 'baralho', busca: 'cards shuffle', uso: 'baralho' },
}
const NIVEL_DO_EFEITO = -12

// Põe no som.json o som de cada efeito que as peças declaram ("somDoEfeito" no peca.json) e tira o de efeito que saiu da tela.
// `declaracoes`: Map(peça → lista); `escolhidos`: { digitacao: id do som, embaralhamento: id }. O que o Felipe tirou não volta.
export function ligarEfeitos(som, linha, declaracoes, escolhidos) {
  const atual = arrumarSom(som)
  const recusados = new Set(atual.recusados ?? [])
  const naTela = new Map()
  for (const c of linha.cenas) for (const [k, d] of (declaracoes.get(c.peca) ?? []).entries()) {
    if (Object.hasOwn(SONS_DE_EFEITO, d.tipo) && (!d.campo || c.props?.[d.campo])) naTela.set(`${c.id}/${d.tipo}:${k}`, { c, d, efeito: `${d.tipo}:${k}` })
  }
  const efeitos = atual.efeitos.filter((e) => !e.efeito || naTela.has(`${e.cena}/${e.efeito}`))
  const ja = new Set(efeitos.filter((e) => e.efeito).map((e) => `${e.cena}/${e.efeito}`))
  for (const [chave, { c, d, efeito }] of naTela) {
    const id = escolhidos[d.tipo]
    if (!id || ja.has(chave) || recusados.has(chave)) continue
    const temDe = num(c.props?.[d.de])
    const temAte = num(c.props?.[d.ate])
    const de = temDe ? c.props[d.de] : d.padraoDe ?? 0
    efeitos.push({
      cena: c.id, efeito, som: id, nivel: NIVEL_DO_EFEITO,
      ...(temDe ? { em: d.de } : { em: 'inicio', ...(de && { desvio: de }) }),
      ...(temAte ? { ate: d.ate } : { dura: Math.round(Math.max(0.2, (d.padraoAte ?? de + 1) - de) * 100) / 100 }),
    })
  }
  return { ...atual, efeitos }
}

// ---------------------------------------------------------------- pedido ao Diretor
// `busca`: o Diretor pode pedir um som que não está na lista (sons.mjs procura depois da montagem).
export function textoDosSons(sons, opcoes, { duracao, dirRel, ajuste = false, busca = false }) {
  if (!opcoes.ligado || (!sons.size && !busca)) return ''
  const linhas = (tipo) => [...sons.values()].filter((s) => s.tipo === tipo && !s.aConfirmar && !Object.values(SONS_DE_EFEITO).some((e) => s.id.startsWith(e.id))).map((s) => `- ${s.id} (${s.duracao.toFixed(1)} s, ponto forte em ${s.ataque.toFixed(2)} s): ${s.uso || s.nome}`).join('\n')
  const musicas = opcoes.musica ? linhas('musica') : ''
  return `
Som do capítulo: ${ajuste ? `se você mudar, tirar ou trocar uma cena, acerte também ${dirRel}/som.json (se ele existir), só nos itens presos a ela.` : `além do linha.json, grave ${dirRel}/som.json (formato e regras no manual do som). No máximo ${limiteDeEfeitos(duracao, opcoes)} efeitos neste capítulo; capítulo sem som é { "versao": 1, "efeitos": [], "musica": [] }.`} Só existem os sons abaixo; não invente id.
Efeitos:
${linhas('efeito') || '- nenhum'}
${musicas ? `Músicas:\n${musicas}\n` : opcoes.musica ? '' : 'Este formato não usa música de fundo.\n'}${busca ? 'Se um efeito importante não está na lista, peça em "faltam" (manual do som); no máximo 3 por capítulo.\n' : ''}`
}

// ---------------------------------------------------------------- medida (ffmpeg)
function ffmpeg(args, aoReceber) {
  return new Promise((ok, falha) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args], { windowsHide: true, stdio: ['ignore', aoReceber ? 'pipe' : 'ignore', 'pipe'] })
    let erro = ''
    p.stderr.on('data', (d) => (erro = (erro + d).slice(-4000)))
    if (aoReceber) p.stdout.on('data', aoReceber)
    p.on('error', falha)
    p.on('close', (cod) => (cod === 0 ? ok() : falha(new Error(erro.trim().split('\n').pop() || 'o ffmpeg falhou no som'))))
  })
}

const CORTE = 'highpass=f=35'
// Volume (dB) de cada janela do áudio, em 16 kHz mono.
async function janelas(arquivo, { de = 0, dur = 0, filtro = 'anull', amostras = 800 } = {}) {
  const db = []
  let resto = Buffer.alloc(0)
  let soma = 0
  let n = 0
  await ffmpeg(['-ss', String(de), ...(dur ? ['-t', String(dur)] : []), '-i', arquivo, '-af', filtro, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], (d) => {
    const b = resto.length ? Buffer.concat([resto, d]) : d
    const fim = b.length - (b.length % 4)
    for (let i = 0; i < fim; i += 4) {
      const x = b.readFloatLE(i)
      soma += x * x
      if (++n === amostras) { db.push(10 * Math.log10(soma / n + 1e-12)); soma = 0; n = 0 }
    }
    resto = b.subarray(fim)
  })
  if (!db.length && n) db.push(10 * Math.log10(soma / n + 1e-12)) // som mais curto que uma janela
  return db
}
// Nível forte: o que só 5% das janelas de 50 ms passam. É a mesma régua para a voz, os efeitos e a música.
const nivelForte = (db) => (db.length ? [...db].sort((a, b) => b - a)[Math.floor(db.length * 0.05)] : -120)

// Duração e ponto forte de um arquivo, para o catálogo: o ponto forte é o começo dos 50 ms com mais energia (em gravação longa é só um palpite).
export async function medirSom(arquivo) {
  const energia = (await janelas(arquivo, { amostras: 160, filtro: CORTE })).map((db) => 10 ** (db / 10))
  if (!energia.length) throw new Error('não consegui ler o áudio')
  const somas = energia.slice(0, Math.max(1, energia.length - 4)).map((_, i) => energia.slice(i, i + 5).reduce((a, b) => a + b, 0))
  const maior = somas.reduce((a, b) => Math.max(a, b), 0)
  const pico = energia.reduce((a, b) => Math.max(a, b), 0)
  const inicio = Math.max(0, energia.findIndex((x) => x >= pico * 0.01)) / 100 // primeiro instante que se ouve (-20 dB do pico)
  return { inicio, duracao: energia.length / 100, ataque: somas.findIndex((x) => x >= maior * 0.97) / 100 } // som contínuo: vale o começo dele
}

// ---------------------------------------------------------------- mixador
const NIVEL_EFEITO = -9 // dB contra a voz, quando o item não diz
const NIVEL_MUSICA = -20
const RECUO = 14 // dB abaixo do nível forte da voz em que a música começa a recuar
const POR_VEZ = 24 // entradas por chamada do ffmpeg (limite da linha de comando do Windows)

// Onde cada som começa no vídeo inteiro. Item que não dá para tocar fica de fora com o motivo: som nunca segura o vídeo.
// capitulos: [{ n, titulo, linha, som }] na ordem do vídeo.
export function planejarSons(capitulos, sons, { fps = 60, musica = true } = {}) {
  const eventos = []
  const avisos = []
  let inicio = 0
  // O começo de cada capítulo é o da imagem (quadros inteiros).
  const comInicio = capitulos.map((c) => { const x = { ...c, inicio }; inicio += Math.ceil(c.linha.duracao * fps) / fps; return x })
  const total = inicio
  for (const { n, titulo, linha, som, inicio: base } of comInicio) {
    const tentar = (tipo, item, por) => {
      const erro = erroDoItem(tipo, item, linha, sons)
      if (erro) avisos.push({ n, texto: `Capítulo "${titulo}": ${tipo === 'efeito' ? 'efeito' : 'música'} "${item.som}" ficou de fora: ${erro}` })
      else por(sons.get(item.som))
    }
    for (const e of som?.efeitos ?? []) tentar('efeito', e, (s) => {
      // O ponto forte do som (ataque) cai no instante pedido; `de` e `dura` recortam um pedaço de gravação longa.
      // Preso a um efeito da tela (`ate` ou `efeito`): começa e termina junto com ele, repetindo a gravação se ela for curta.
      const preso = e.ate !== undefined || e.efeito !== undefined
      let de = e.de ?? (preso ? s.inicio ?? 0 : 0)
      let quando = base + instanteDoSom(linha, e) - (preso ? 0 : Math.max(e.ataque ?? s.ataque, de) - de)
      if (quando < 0) { de -= quando; quando = 0 }
      const pedido = e.ate !== undefined ? base + instanteDoSom(linha, { cena: e.cena, em: e.ate }) - quando : e.dura ?? LONGO
      const dur = Math.min(pedido, preso ? Infinity : s.duracao - de, total - quando)
      const repete = dur > s.duracao - de + 0.02
      if (dur > 0.02) eventos.push({ n, tipo: 'efeito', som: s, quando, de, dur, repete, entra: Math.min(e.entra ?? 0.005, dur / 2), sai: Math.min(e.sai ?? 0.08, dur / 2), nivel: e.nivel ?? NIVEL_EFEITO })
    })
    for (const m of musica ? som?.musica ?? [] : []) tentar('musica', m, (s) => {
      const a = instanteDoSom(linha, m.de)
      const de = m.pula ?? 0
      const dur = Math.min(instanteDoSom(linha, m.ate) - a, s.duracao - de, total - base - a)
      if (dur > 0.02) eventos.push({ n, tipo: 'musica', som: s, quando: base + a, de, dur, entra: Math.min(m.entra ?? 1, dur / 2), sai: Math.min(m.sai ?? 1.5, dur / 2), nivel: m.nivel ?? NIVEL_MUSICA })
    })
  }
  return { eventos: eventos.sort((a, b) => a.quando - b.quando), avisos, total }
}

const FORMATO = 'aformat=sample_rates=48000:channel_layouts=stereo'
const atraso = (s) => `adelay=${Math.round(s * 1000)}:all=1`
const amix = (entradas, duracao, nome) => `${entradas.join('')}amix=inputs=${entradas.length}:normalize=0:duration=${duracao}[${nome}]`

// Junta até POR_VEZ sons num arquivo só, contado a partir do primeiro deles.
async function juntarSons(lote, saida) {
  const t0 = lote[0].quando
  const filtros = lote.map((e, k) => {
    const fades = [e.entra > 0.001 && `afade=t=in:d=${e.entra.toFixed(3)}`, e.sai > 0.001 && `afade=t=out:st=${(e.dur - e.sai).toFixed(3)}:d=${e.sai.toFixed(3)}`].filter(Boolean)
    return `[${k}:a]atrim=${e.de.toFixed(3)}:${(e.de + e.dur).toFixed(3)},asetpts=PTS-STARTPTS,${[FORMATO, CORTE, ...fades].join(',')},volume=${e.ganho.toFixed(2)}dB,${atraso(e.quando - t0)}[s${k}]`
  })
  await ffmpeg([...lote.flatMap((e) => [...(e.repete ? ['-stream_loop', '-1'] : []), '-i', e.arquivo]), '-filter_complex', [...filtros, amix(lote.map((_, k) => `[s${k}]`), 'longest', 'fim')].join(';'), '-map', '[fim]', '-c:a', 'pcm_f32le', saida])
  return { arquivo: saida, quando: t0 }
}

// A voz de cada capítulo é completada até o fim da imagem dele, para os capítulos seguintes não adiantarem.
const vozesEmFila = (capitulos, fps) => [
  ...capitulos.map((c, i) => `[${i}:a]${FORMATO},apad=whole_dur=${(Math.ceil(c.linha.duracao * fps) / fps).toFixed(4)}[v${i}]`),
  `${capitulos.map((_, i) => `[v${i}]`).join('')}concat=n=${capitulos.length}:v=0:a=1`,
]

// Vídeo sem efeito nem música: a voz de todos os capítulos, no volume final.
export async function porSoAVoz({ capitulos, video, saida, fps = 60, aoAndar = () => {} }) {
  const tmp = join(dirname(saida), '.som')
  await rm(tmp, { recursive: true, force: true })
  await mkdir(tmp, { recursive: true })
  try {
    const audio = join(tmp, 'voz.wav')
    await ffmpeg([...capitulos.flatMap((c) => ['-i', c.voz]), '-filter_complex', `${vozesEmFila(capitulos, fps).join(';')}[fim]`, '-map', '[fim]', '-c:a', 'pcm_f32le', '-rf64', 'auto', audio])
    return await gravarNoVolume({ video, audio, saida, aoAndar })
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }
}

// Mistura efeitos e música com a voz e grava `saida` com a imagem de `video` copiada. capitulos: [{ n, titulo, linha, som, voz }].
// O volume final (-14 LUFS) é acertado sobre a mistura inteira. Devolve { feita, avisos, volume, usados: Map(n → [som do catálogo]) }; feita = false quando não há nada para tocar (quem chama põe só a voz).
export async function misturarVideo({ canal, pasta = PASTA_CANAIS, sons, capitulos, video, saida, fps = 60, musica = true, aoAndar = () => {} }) {
  const { eventos, avisos } = planejarSons(capitulos, sons, { fps, musica })
  const usados = new Map(capitulos.map((c) => [c.n, []]))
  if (!eventos.length) return { feita: false, avisos, usados }
  const tmp = join(dirname(saida), '.som')
  await rm(tmp, { recursive: true, force: true })
  await mkdir(tmp, { recursive: true })
  try {
    aoAndar('Medindo a voz e os sons')
    const daVoz = []
    for (const c of capitulos.filter((x) => !x.fim)) for (const x of await janelas(c.voz)) daVoz.push(x)
    const voz = nivelForte(daVoz)
    const medidas = new Map()
    for (const e of eventos) {
      e.arquivo = join(pasta, canal.id, 'acervo', e.som.arquivo)
      const chave = `${e.som.arquivo}|${e.de.toFixed(3)}|${e.dur.toFixed(3)}`
      // Arquivo que não abre (corrompido) derruba só ele.
      if (!medidas.has(chave)) medidas.set(chave, await janelas(e.arquivo, { de: e.de, dur: e.dur, filtro: CORTE }).then(nivelForte, () => -120))
      e.ganho = voz + e.nivel - medidas.get(chave)
      if (medidas.get(chave) < -70) { e.fora = true; avisos.push({ n: e.n, texto: `O som "${e.som.id}" está mudo ou não abriu nesse pedaço e ficou de fora` }) }
    }
    const tocam = eventos.filter((e) => !e.fora)
    if (!tocam.length) return { feita: false, avisos, usados }
    const grupos = { efeito: [], musica: [] }
    for (const tipo of ['efeito', 'musica']) {
      const lista = tocam.filter((e) => e.tipo === tipo)
      for (let i = 0; i < lista.length; i += POR_VEZ) {
        aoAndar(`Misturando ${tipo === 'efeito' ? 'os efeitos' : 'a música'} (${Math.min(i + POR_VEZ, lista.length)}/${lista.length})`)
        grupos[tipo].push(await juntarSons(lista.slice(i, i + POR_VEZ), join(tmp, `${tipo}-${i}.wav`)))
      }
    }
    aoAndar('Juntando a voz, os efeitos e a música')
    const entradas = capitulos.flatMap((c) => ['-i', c.voz])
    const filtros = vozesEmFila(capitulos, fps)
    filtros.push(`${filtros.pop()}${grupos.musica.length ? ',asplit=2[voz][chave]' : '[voz]'}`)
    let k = capitulos.length
    const somar = (lista, nome) => {
      const partes = lista.map((g) => { entradas.push('-i', g.arquivo); filtros.push(`[${k}:a]${atraso(g.quando)}[g${k}]`); return `[g${k++}]` })
      filtros.push(amix(partes, 'longest', nome))
      return `[${nome}]`
    }
    const mistura = ['[voz]']
    if (grupos.efeito.length) mistura.push(somar(grupos.efeito, 'efeitos'))
    if (grupos.musica.length) {
      somar(grupos.musica, 'leito')
      // A música recua enquanto há fala: o limiar acompanha o volume da voz deste vídeo.
      const limiar = Math.min(1, Math.max(0.001, 10 ** ((voz - RECUO) / 20)))
      filtros.push(`[leito]apad[leitoTodo];[leitoTodo][chave]sidechaincompress=threshold=${limiar.toFixed(4)}:ratio=2:attack=30:release=450[musica]`)
      mistura.push('[musica]')
    }
    filtros.push(`${mistura.join('')}amix=inputs=${mistura.length}:normalize=0:duration=first[fim]`)
    const audio = join(tmp, 'mistura.wav') // em ponto flutuante: pico acima de 0 não se perde antes do acerto do volume
    await ffmpeg([...entradas, '-filter_complex', filtros.join(';'), '-map', '[fim]', '-c:a', 'pcm_f32le', '-rf64', 'auto', audio])
    const volume = await gravarNoVolume({ video, audio, saida, aoAndar })
    for (const e of tocam) if (!usados.get(e.n).some((s) => s.id === e.som.id)) usados.get(e.n).push(e.som)
    return { feita: true, avisos, usados, volume }
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }
}

// ---------------------------------------------------------------- o que já está no vídeo
const arqRenderizado = (dir, n) => join(dir, 'renderizado', `cap-${nome2(n)}.som.json`)
// Só conta o que pode tocar: som que ainda não chegou ao acervo não pede render; quando chega, pede.
const assinatura = (som, sons) => {
  const tocam = { efeitos: (som?.efeitos ?? []).filter((e) => sons.has(e.som)), musica: (som?.musica ?? []).filter((m) => sons.has(m.som)) }
  if (!tocam.efeitos.length && !tocam.musica.length) return ''
  return JSON.stringify(arrumarSom(tocam), (k, v) => (k === 'motivo' ? undefined : v))
}
// Com o som desligado (ou sem catálogo) nada toca: `sons` vazio.
export const sonsDoVideo = async (canal, formato, pasta = PASTA_CANAIS) => (opcoesDeSom(canal, formato).ligado ? sonsDisponiveis(canal, formato, pasta) : new Map())

export async function guardarSomRenderizado(dir, n, som, sons, usados = []) {
  const marca = assinatura(som, sons)
  if (!marca) return rm(arqRenderizado(dir, n), { force: true })
  await mkdir(join(dir, 'renderizado'), { recursive: true })
  await gravarJson(arqRenderizado(dir, n), { assinatura: marca, som, usados: usados.map(({ id, tipo, nome, autor, fonte, link, licenca, licencaUrl }) => ({ id, tipo, nome, autor, fonte, link, licenca, licencaUrl })) })
}
export const somRenderizado = (dir, n) => lerJson(arqRenderizado(dir, n), null)

// Capítulos em que o som de agora é diferente do que está no vídeo: [{ n, antes, agora }]. Sem vídeo pronto não há o que comparar.
export async function sonsPendentes(dir, sons) {
  if (!existsSync(join(dir, 'rascunho.mp4'))) return []
  const saida = []
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const n = e.isDirectory() && /^cap-\d+$/.test(e.name) ? Number(e.name.slice(4)) - 1 : -1
    if (n < 0) continue
    const [agora, antes] = [await lerSom(dir, n), await somRenderizado(dir, n)]
    if (assinatura(agora, sons) !== (antes?.assinatura ?? '')) saida.push({ n, antes: antes?.som ?? null, agora })
  }
  return saida.sort((a, b) => a.n - b.n)
}
export async function desfazerSom(dir, n) {
  const antes = await somRenderizado(dir, n)
  if (!antes) return false
  await gravarSom(dir, n, antes.som)
  return true
}

// ---------------------------------------------------------------- créditos
// Os sons que estão mesmo no vídeo (gravados na mixagem) e o texto pronto para a descrição, só com os CC BY.
export async function creditosDosSons(dir) {
  const sons = new Map()
  const pasta = join(dir, 'renderizado')
  for (const nome of (await readdir(pasta).catch(() => [])).filter((x) => x.endsWith('.som.json')).sort()) {
    for (const s of (await lerJson(join(pasta, nome), null))?.usados ?? []) sons.set(s.link || s.id, s)
  }
  const lista = [...sons.values()]
  const linhas = lista.filter((s) => tipoDaLicenca(s) === 'cc-by').map((s) => `"${s.nome || s.id}" por ${s.autor}${s.fonte ? ` (${s.fonte})` : ''}, ${s.licenca}${s.licencaUrl ? ` (${s.licencaUrl})` : ''}, editado: ${s.link}`)
  return { sons: lista, texto: linhas.length ? `Sons usados neste vídeo:\n${linhas.join('\n')}` : '' }
}
