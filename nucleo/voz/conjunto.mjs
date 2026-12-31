// Corte do vertical, com um áudio ou com vários que se completam. O corte é por frase (tomadas.mjs), então cada uma é achada em qualquer arquivo e em
// qualquer lugar dele; repetida em dois, vale a última tomada completa, na ordem da lista. Contas puras, sem disco.
import { cortarPeloRoteiro } from './tomadas.mjs'
import { noComecoDaFala, usarTomada } from './pedacos.mjs'

export const SILENCIO = 1 // segundos entre um arquivo e o seguinte (o mesmo que `emendar` põe no áudio)
const VOZ = 50 // limiar comum: cada arquivo foi gravado num volume, e o nível de cada um é acertado pelo limiar dele
const MAIOR_CONTA = 5_000_000 // palavras do roteiro x ouvidas: acima disto não se tentam outras ordens

// fontes: [{ palavras: [{ p, i, f }], duracao, nivel, limiar }]. `ordem`: posições das fontes, na ordem em que são emendadas.
export function emendarOuvidas(fontes, ordem = fontes.map((_, i) => i)) {
  const ouvidas = []
  const nivel = []
  const inicios = []
  let desde = 0
  for (const n of ordem) {
    const f = fontes[n]
    inicios[n] = desde
    const palavras = noComecoDaFala(f.palavras, f.nivel, f.limiar, true)
    for (const w of palavras) ouvidas.push({ ...w, i: w.i + desde, f: w.f + desde })
    if (f.nivel?.length) {
      for (let k = nivel.length; k < Math.round(desde * 100); k++) nivel.push(0)
      for (const v of f.nivel) nivel.push(Math.max(0, v - f.limiar + VOZ))
    }
    desde += f.duracao + SILENCIO
  }
  return { ouvidas, nivel: fontes.every((f) => f.nivel?.length) ? nivel : null, limiar: VOZ, inicios, duracao: desde - SILENCIO }
}

function outrasOrdens(n) {
  const inicial = Array.from({ length: n }, (_, i) => i)
  if (n > 3) return [[...inicial].reverse()]
  const todas = (resto) => (resto.length ? resto.flatMap((x) => todas(resto.filter((y) => y !== x)).map((o) => [x, ...o])) : [[]])
  return todas(inicial).slice(1)
}

// Título que não foi falado: uma palavra igual, dita em outro ponto, não é ele. Só vale o que vem logo antes da frase seguinte.
function soltarDispensadas(corte, dispensadas) {
  const usada = (f) => f?.tomadas.find((t) => t.id === f.escolhida)
  for (const f of corte.frases) {
    if (!dispensadas.has(f.texto) || !usada(f)) continue
    const seguinte = usada(corte.frases[f.n + 1])
    const espera = seguinte ? seguinte.de - usada(f).ate : 0
    if (espera > -0.1 && espera < 4) continue
    f.escolhida = null
    corte.pedacos = corte.pedacos.filter((p) => p.frase !== f.n)
  }
}

// `dispensadas`: frases que podem faltar (título não falado). Uma frase dita metade no fim de um arquivo e metade no começo do outro só aparece com
// eles na ordem certa: se faltar alguma coisa na ordem da lista, as outras ordens são tentadas, e só vale a que falta menos.
export function cortarConjunto(roteiro, fontes, dispensadas = new Set()) {
  const tentar = (ordem) => {
    const junto = emendarOuvidas(fontes, ordem)
    const corte = cortarPeloRoteiro(roteiro, junto.ouvidas, { ...junto, inteiras: true })
    soltarDispensadas(corte, dispensadas)
    const pedidas = corte.frases.filter((f) => !dispensadas.has(f.texto))
    const faltam = pedidas.filter((f) => f.escolhida === null)
    const incompletas = pedidas.filter((f) => f.escolhida !== null && !f.tomadas.find((t) => t.id === f.escolhida).completa)
    return { ...corte, ...junto, ordem, faltam: faltam.map((f) => f.texto), pontos: faltam.length * 2 + incompletas.length }
  }
  let melhor = tentar(fontes.map((_, i) => i))
  if (melhor.pontos && roteiro.length * melhor.ouvidas.length < MAIOR_CONTA) {
    for (const ordem of outrasOrdens(fontes.length)) {
      const r = tentar(ordem)
      if (r.pontos < melhor.pontos) melhor = r
    }
  }
  // Quantos segundos de cada arquivo ficaram.
  const usados = fontes.map((f, n) => {
    const [de, ate] = [melhor.inicios[n], melhor.inicios[n] + f.duracao]
    return melhor.pedacos.reduce((t, p) => t + Math.max(0, Math.min(p.ate, ate) - Math.max(p.de, de)), 0)
  })
  return { ...melhor, usados }
}

// ---------------------------------------------------------------- os ajustes à mão continuam valendo num corte novo
// Chegou mais um áudio, a ordem mudou ou o roteiro foi editado: a frase em que o Felipe mexeu segue com os pedaços dele, se o texto dela e os
// arquivos deles ainda existem. Frase dita inteira num arquivo que acabou de chegar é regravação: vale a nova.
// velha e nova: { arquivos: [{ hash, desde, duracao }], frases, automatico, pedacos }. Devolve os pedaços da nova.
const daFrase = (pedacos, n) => pedacos.filter((p) => p.frase === n)
const mesmos = (a, b) => a.length === b.length && a.every((p, i) => Math.abs(p.de - b[i].de) < 0.002 && Math.abs(p.ate - b[i].ate) < 0.002)

export function herdarAjustes(velha, nova) {
  const lugar = (p) => {
    const de = velha.arquivos.findLast((a) => p.de >= a.desde - 0.01)
    const agora = de && p.ate <= de.desde + de.duracao + SILENCIO && nova.arquivos.find((a) => a.hash === de.hash)
    return agora ? { de: p.de - de.desde + agora.desde, ate: Math.min(p.ate - de.desde, de.duracao) + agora.desde } : null
  }
  const chegaram = nova.arquivos.filter((a) => !velha.arquivos.some((x) => x.hash === a.hash))
  const vagas = [...nova.frases]
  let pedacos = nova.pedacos
  for (const f of velha.frases) {
    const x = vagas.findIndex((g) => g.texto === f.texto)
    if (x < 0) continue
    const [g] = vagas.splice(x, 1) // frase igual em dois lugares do roteiro: cada uma com a sua
    const dele = daFrase(velha.pedacos, f.n)
    if (mesmos(dele, daFrase(velha.automatico, f.n))) continue
    if (g.tomadas.some((t) => t.completa && chegaram.some((a) => t.de >= a.desde - 0.1 && t.ate <= a.desde + a.duracao + 0.1))) continue
    const partes = dele.map(lugar)
    if (partes.every(Boolean)) pedacos = usarTomada(pedacos, g.n, { partes })
  }
  return pedacos
}
