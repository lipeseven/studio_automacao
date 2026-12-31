// Corte da gravação do Felipe pelo roteiro (horizontal, um arquivo por capítulo; vertical, por conjunto.mjs). O roteiro manda: cada frase é procurada na gravação inteira,
// todas as tomadas dela ficam guardadas e vale a última completa. O que não é de nenhuma frase sai ("vou regravar", "1, 2, 3, gravando",
// "ah caramba, errei"), inclusive no meio de uma frase e quando lembra uma palavra do roteiro. Na dúvida, corta e avisa.
import { distancia, frases as frasesDe, normalizar } from '../direcao/alinhar.mjs'
import { bordaFinal, bordaInicial, MENOR } from './pedacos.mjs'

const PAUSA = 0.9 // pausa natural entre palavras que ficam; maior que isto é encurtada
const MAIOR_VAO = 25 // palavras que podem sobrar no meio de uma frase retomada de onde parou
const LONGO = 14 // segundos

// ---------------------------------------------------------------- palavras parecidas
const NUMEROS = ['zero', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte']
const POR_EXTENSO = new Set([...NUMEROS, 'uma', 'duas', 'quatorze', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa', 'cem', 'cento', 'duzentos', 'duzentas', 'trezentos', 'trezentas', 'quatrocentos', 'quatrocentas', 'quinhentos', 'quinhentas', 'seiscentos', 'seiscentas', 'setecentos', 'setecentas', 'oitocentos', 'oitocentas', 'novecentos', 'novecentas', 'mil', 'milhao', 'milhoes', 'bilhao', 'bilhoes', 'e', 'por', 'virgula', 'ponto', 'primeiro', 'primeira', 'segundo', 'segunda', 'terceiro', 'terceira'])
const ehNumero = (p) => /\d/.test(p) || POR_EXTENSO.has(p)

// Como a palavra soa: nomes próprios o Whisper escreve do jeito dele ("Kha'Zix" vira "Cazix").
const som = (p) => String(p).toLowerCase().replace(/ç/g, 'ss').normalize('NFD').replace(/[^a-z0-9]/g, '')
  .replace(/ph/g, 'f').replace(/ch|sh/g, 'x').replace(/ck|qu|q|c(?![eihy])/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/ch/g, 'x').replace(/h/g, '')
  .replace(/z/g, 's').replace(/y/g, 'i').replace(/w/g, 'v').replace(/(.)\1+/g, '$1').replace(/m$/, 'n').replace(/l$/, 'u')

const palavra = (p) => { const n = normalizar(p); const t = /^\d+$/.test(n) && NUMEROS[n] ? NUMEROS[n] : n; return { n: t, s: som(t === n ? p : t) } }
const vistas = new Map() // as mesmas palavras se comparam milhares de vezes num capítulo
const longe = (a, b) => {
  if (a.n === b.n) return 0
  const chave = `${a.n} ${b.n}`
  let d = vistas.get(chave)
  if (d === undefined) {
    if (vistas.size > 500_000) vistas.clear()
    vistas.set(chave, (d = Math.min(distancia(a.n, b.n), distancia(a.s, b.s) + 0.05)))
  }
  return d
}

// O que se diz ao errar, recomeçar ou se preparar. Só vale para o que NÃO casou com o roteiro.
const BASTIDOR = /\b(erre[i]|errado|errada|regrav\w*|grava\w*|refaz\w*|refa[cs]o|repet\w+|recome[cs]\w*|de novo|novamente|outra vez|essa parte|esse trecho|essa frase|nao ficou|ficou ruim|corta|cortar|pera|perai|espera|calma|vamos la|vai la|bora|caramba|caraca|droga|merda|porra|caralho|puta|putz|poxa|nossa|opa|ops|eita|testando|teste|som|desculpa|voltando|agora vai)\b/
const HESITACAO = /^(e+h*|ah+|a+|oh+|uh+|h[aeu]+m*|hu+m+|ahn|aham|ha|ne|tipo|entao|bom|ai|ta)$/
const semPontuacao = (lista) => lista.map((p) => normalizar(p)).filter(Boolean)
export const ehBastidor = (lista) => BASTIDOR.test(semPontuacao(lista).join(' '))

// Trecho do roteiro que não casou contra o que foi ouvido no lugar dele: devolve a parte ouvida que é a mesma fala escrita de outro jeito.
function mesmaFala(escrito, ouvido) {
  if (!escrito.length || !ouvido.length || ehBastidor(ouvido.map((x) => x.p))) return null
  const alvo = escrito.map(normalizar).join('')
  const alvoSom = som(escrito.join(''))
  if (escrito.some((p) => /\d/.test(p)) || ouvido.some((x) => /\d/.test(x.p))) {
    if (ouvido.length <= escrito.length * 7 && ouvido.every((x) => ehNumero(normalizar(x.p)) || longe(palavra(x.p), palavra(escrito.at(-1))) < 0.5) && escrito.some((p) => ehNumero(normalizar(p)))) return ouvido
  }
  let melhor = null
  for (let a = 0; a < ouvido.length; a++) {
    for (let b = a; b < Math.min(ouvido.length, a + escrito.length + 3); b++) {
      const parte = ouvido.slice(a, b + 1)
      const d = Math.min(distancia(alvo, parte.map((x) => normalizar(x.p)).join('')), distancia(alvoSom, som(parte.map((x) => x.p).join(''))))
      if (!melhor || d < melhor.d - 1e-9) melhor = { d, parte }
    }
  }
  return melhor && melhor.d <= 0.5 ? melhor.parte : null
}

// Nome próprio que o Whisper não conhece vira qualquer coisa ("Pantheon" sai "Penfian"). Uma palavra no lugar exato de um nome, emendada na fala,
// é o nome: cortar deixaria um buraco na frase.
const ehNome = (p) => /^["“'(]*\p{Lu}/u.test(p) && normalizar(p).length >= 4
const nomeOuvido = (escrito, ouvido) => escrito.every(ehNome) && ouvido.length > 0 && ouvido.length <= escrito.length + 1 && !ehBastidor(ouvido.map((x) => x.p)) && !ouvido.some((x) => HESITACAO.test(normalizar(x.p)))

// "guerreiros-deuses" no roteiro, "guerreiros deuses" no ouvido: a segunda metade é da mesma palavra. Quantas de `soltas` completam `ouvida`.
function completam(escrita, ouvida, soltas, antes) {
  const alvo = normalizar(escrita)
  let melhor = { d: distancia(alvo, normalizar(ouvida)) - 0.05, n: 0 }
  for (let n = 1; n <= Math.min(3, soltas.length); n++) {
    const parte = (antes ? soltas.slice(-n) : soltas.slice(0, n)).map((x) => normalizar(x.p)).join('')
    const d = distancia(alvo, antes ? parte + normalizar(ouvida) : normalizar(ouvida) + parte)
    if (d < melhor.d) melhor = { d, n }
  }
  return melhor.n
}

// ---------------------------------------------------------------- tomadas de uma frase
// Procura a frase inteira em qualquer lugar do que foi ouvido. Um vão no meio (parou, xingou e seguiu de onde estava) é aceito, mas custa.
const FALTA = 1
const VAO = 0.6
const VAO_PALAVRA = 0.04
function procurar(A, B, ouvidas) {
  const n = A.length
  const m = B.length
  const W = m + 1
  // M: a última palavra do roteiro foi resolvida; X: há palavras ouvidas sobrando depois dela.
  const M = new Float64Array((n + 1) * W).fill(Infinity)
  const X = new Float64Array((n + 1) * W).fill(Infinity)
  const deM = new Uint8Array((n + 1) * W) // 1 = casou vindo de M, 2 = casou vindo de X, 3 = faltou
  const vao = new Uint16Array((n + 1) * W) // quantas palavras sobraram em X
  const inicio = new Int32Array((n + 1) * W)
  const inicioX = new Int32Array((n + 1) * W)
  for (let j = 0; j <= m; j++) { M[j] = -j * 1e-7; inicio[j] = j } // empate: a tomada mais nova
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const k = i * W + j
      if (j > 0) {
        const abre = M[k - 1] + VAO
        const segue = vao[k - 1] < MAIOR_VAO ? X[k - 1] + VAO_PALAVRA : Infinity
        if (abre <= segue) { X[k] = abre; vao[k] = 1; inicioX[k] = inicio[k - 1] } else { X[k] = segue; vao[k] = vao[k - 1] + 1; inicioX[k] = inicioX[k - 1] }
        if (i === n) X[k] = Infinity
        const d = longe(A[i - 1], B[j - 1])
        if (d < 0.5) {
          const c = (i - 1) * W + j - 1
          if (M[c] <= X[c]) { if (M[c] + d < M[k]) { M[k] = M[c] + d; deM[k] = 1; inicio[k] = inicio[c] } } else if (X[c] + d < M[k]) { M[k] = X[c] + d; deM[k] = 2; inicio[k] = inicioX[c] }
        }
      }
      const acima = k - W
      if (M[acima] + FALTA < M[k]) { M[k] = M[acima] + FALTA; deM[k] = 3; inicio[k] = inicio[acima] }
      // Faltou uma palavra depois de um vão: o vão continua aberto.
      if (i < n && X[acima] + FALTA < X[k]) { X[k] = X[acima] + FALTA; vao[k] = vao[acima]; inicioX[k] = inicioX[acima] }
    }
  }
  const fins = []
  for (let j = 1; j <= m; j++) if (deM[n * W + j] !== 3 && M[n * W + j] <= n * 0.55) fins.push(j)
  // Última palavra não ouvida como está escrita: a tomada termina antes dela.
  for (let j = 1; j <= m; j++) if (deM[n * W + j] === 3 && M[n * W + j] <= n * 0.55 && (j === 1 || M[n * W + j] < M[n * W + j - 1] - 0.3)) fins.push(j)
  fins.sort((a, b) => M[n * W + a] - M[n * W + b] || b - a)
  const aceitas = []
  for (const j of fins) {
    const de = inicio[n * W + j]
    if (aceitas.some((t) => Math.min(t.k1, j - 1) - Math.max(t.k0, de) + 1 > 0.3 * Math.min(t.k1 - t.k0 + 1, j - de))) continue
    const par = refazerCaminho(n, W, j, { M, X, deM }, A, B)
    const usados = par.filter((x) => x != null)
    if (!usados.length) continue
    // Um vão com muito tempo no meio não é a mesma tomada.
    if (usados.some((k, x) => x && ouvidas[k].i - ouvidas[usados[x - 1]].f > LONGO)) continue
    aceitas.push({ k0: usados[0], k1: usados.at(-1), par, custo: M[n * W + j] })
  }
  return aceitas
}

function refazerCaminho(n, W, fim, { M, X, deM }, A, B) {
  const par = new Array(n).fill(null)
  let i = n
  let j = fim
  let emX = false
  while (i > 0) {
    const k = i * W + j
    if (emX) {
      if (X[k - W] + FALTA < Infinity && i > 1 && Math.abs(X[k] - (X[k - W] + FALTA)) < 1e-9) { i--; continue }
      if (Math.abs(X[k] - (M[k - 1] + VAO)) < 1e-9) emX = false
      j--
      if (j < 0) break
      continue
    }
    if (deM[k] === 3) { i--; continue }
    par[i - 1] = j - 1
    emX = deM[k] === 2
    i--
    j--
  }
  return par
}

// ---------------------------------------------------------------- o corte
// roteiro: palavras do capítulo. ouvidas: [{ p, i, f }] da gravação. nivel/limiar: volume a cada 10 ms (ver pedacos.mjs).
// `inteiras` (vertical): a última palavra da frase vai até onde a voz dela acaba, mesmo que o Whisper a tenha encurtado ou partido em duas.
// Devolve { frases: [{ n, a, b, texto, tomadas, escolhida }], pedacos }.
export function cortarPeloRoteiro(roteiro, ouvidas, { nivel = null, limiar = 0, duracao = ouvidas.at(-1)?.f ?? 0, inteiras = false } = {}) {
  const ordem = ouvidas.map((w, k) => ({ ...w, k })).sort((a, b) => a.i - b.i || a.f - b.f)
  const B = ordem.map((w) => palavra(w.p))
  const lista = frasesDe(roteiro.map((p) => ({ p, i: 0, f: 0 }))).map((f, n) => ({ n, a: f.a, b: f.b, texto: f.texto, palavras: roteiro.slice(f.a, f.b + 1), tomadas: [] }))
  for (const f of lista) f.tomadas = procurar(f.palavras.map(palavra), B, ordem)

  // Cada palavra ouvida é de uma frase só: a que casa melhor ali, contando a vizinhança (frase repetida no roteiro, frase curta).
  const vizinha = (f, t) => {
    const antes = lista[f.n - 1]?.tomadas.some((x) => t.k0 - x.k1 >= 1 && t.k0 - x.k1 <= 3 && ordem[t.k0].i - ordem[x.k1].f < 4)
    const depois = lista[f.n + 1]?.tomadas.some((x) => x.k0 - t.k1 >= 1 && x.k0 - t.k1 <= 3 && ordem[x.k0].i - ordem[t.k1].f < 4)
    return (antes ? 1 : 0) + (depois ? 1 : 0)
  }
  const todas = lista.flatMap((f) => f.tomadas.map((t) => { t.vizinhos = vizinha(f, t); return { f, t, forca: t.par.filter((x) => x != null).length - t.custo + t.vizinhos * 0.6 } }))
  todas.sort((x, y) => y.forca - x.forca)
  const dona = new Map()
  for (const x of todas) {
    const usadas = x.t.par.filter((k) => k != null)
    const deOutra = usadas.filter((k) => dona.has(k) && dona.get(k) !== x.f)
    if (deOutra.length > usadas.length / 3) { x.fora = true; continue }
    x.t.par = x.t.par.map((k) => (k != null && dona.has(k) && dona.get(k) !== x.f ? null : k))
    for (const k of usadas) if (!dona.has(k)) dona.set(k, x.f)
  }
  for (const f of lista) f.tomadas = f.tomadas.filter((t) => !todas.find((x) => x.t === t).fora).sort((a, b) => a.k0 - b.k0)

  for (const f of lista) {
    f.tomadas = f.tomadas.map((t, i) => arrematar(f, t, i, { ordem, dona, nivel, limiar, duracao, inteiras })).filter((t) => t.cobertura >= 0.5)
    f.escolhida = escolher(f)
  }
  return {
    frases: lista.map(({ n, a, b, texto, tomadas, escolhida }) => ({ n, a, b, texto, escolhida: escolhida?.id ?? null, tomadas: tomadas.map(({ id, palavras, partes, completa, avisos, de, ate }) => ({ id, palavras, partes, completa, avisos, de, ate })) })),
    pedacos: encostar(lista.flatMap((f) => (f.escolhida ? f.escolhida.partes.map((p, i) => ({ ...p, frase: f.n, ponta: i === f.escolhida.partes.length - 1 ? f.escolhida.kFim : null, comeco: i === 0 ? f.escolhida.kIni : null })) : [])), ordem, nivel, limiar),
  }
}

// Vale a última tomada completa. Frase curtíssima aparece em qualquer conversa: nela, a que está ao lado das vizinhas do roteiro vem antes.
function escolher(f) {
  const completas = f.tomadas.filter((t) => t.completa)
  if (completas.length) {
    if (f.palavras.length > 3) return completas.at(-1)
    const mais = Math.max(...completas.map((t) => t.vizinhos))
    return completas.filter((t) => t.vizinhos === mais).at(-1)
  }
  return f.tomadas.reduce((m, t) => (!m || t.cobertura >= m.cobertura ? t : m), null)
}

// Resolve o que não casou palavra a palavra e transforma a tomada em pedaços de segundos.
function arrematar(f, t, i, { ordem, dona, nivel, limiar, duracao, inteiras }) {
  const n = f.palavras.length
  const palavras = t.par.map((k) => (k == null ? [] : [k]))
  const ficam = new Set(t.par.filter((k) => k != null))
  const avisos = []
  const resolvida = t.par.map((k) => k != null)
  const nao = (k) => dona.has(k) && dona.get(k) !== f
  for (let x = 0; x <= n; x++) {
    // Cada vão: palavras do roteiro sem par entre dois pares (ou nas pontas) e o que foi ouvido ali.
    if (x < n && t.par[x] != null && (x === 0 || t.par[x - 1] == null)) continue
    if (x === n || t.par[x] != null) {
      if (x > 0 && x < n && t.par[x - 1] != null) meio([], t.par[x - 1], t.par[x], x - 1, x)
      continue
    }
    let y = x
    while (y + 1 < n && t.par[y + 1] == null) y++
    const escrito = []
    for (let w = x; w <= y; w++) escrito.push(w)
    const antes = x > 0 ? t.par[x - 1] : null
    const depois = y < n - 1 ? t.par[y + 1] : null
    if (antes != null && depois != null) meio(escrito, antes, depois, x - 1, y + 1)
    else ponta(escrito, antes, depois)
    x = y
  }
  // "Hungaroring." ouvido "Húngaro Ring": na ponta da frase, a outra metade está encostada do lado de fora.
  if (inteiras) for (const antes of [true, false]) {
    const w = antes ? 0 : n - 1
    const k = t.par[w]
    if (k == null) continue
    const soltas = []
    for (let o = antes ? k - 1 : k + 1; ordem[o] && soltas.length < 3 && !dona.has(o) && !ehBastidor([ordem[o].p]) && (antes ? ordem[o + 1].i - ordem[o].f : ordem[o].i - ordem[o - 1].f) < 0.2; o += antes ? -1 : 1) soltas[antes ? 'unshift' : 'push']({ ...ordem[o], pos: o })
    const quantas = completam(f.palavras[w], ordem[k].p, soltas, antes)
    if (quantas) aceitar([w], antes ? [...soltas.slice(-quantas), { pos: k }] : [{ pos: k }, ...soltas.slice(0, quantas)])
  }
  function aceitar(escrito, parte) {
    for (const w of escrito) { palavras[w] = parte.map((o) => o.pos); resolvida[w] = true }
    for (const o of parte) ficam.add(o.pos)
  }
  function aceitarNome(escrito, ouvido) {
    aceitar(escrito, ouvido)
    avisos.push({ tipo: 'nome', escrito: escrito.map((w) => f.palavras[w]).join(' '), ouvido: ouvido.map((o) => o.p).join(' '), de: ouvido[0].i, ate: ouvido.at(-1).f })
  }
  function meio(escrito, antes, depois, wAntes, wDepois) {
    let ouvido = []
    for (let k = antes + 1; k < depois; k++) ouvido.push({ ...ordem[k], pos: k })
    const daAnterior = completam(f.palavras[wAntes], ordem[antes].p, ouvido, false)
    if (daAnterior) aceitar([wAntes], [{ pos: antes }, ...ouvido.splice(0, daAnterior)])
    const daSeguinte = completam(f.palavras[wDepois], ordem[depois].p, ouvido, true)
    if (daSeguinte) aceitar([wDepois], [...ouvido.splice(-daSeguinte), { pos: depois }])
    if (daAnterior || daSeguinte) { antes += daAnterior; depois -= daSeguinte }
    const emendada = ouvido.every((o) => o.i - ordem[o.pos - 1].f < 0.3) && ordem[depois].i - ordem[depois - 1].f < 0.5
    if (escrito.length) {
      const parte = mesmaFala(escrito.map((w) => f.palavras[w]), ouvido)
      if (parte) aceitar(escrito, parte)
      else if (emendada && nomeOuvido(escrito.map((w) => f.palavras[w]), ouvido)) aceitarNome(escrito, ouvido)
      else if (ouvido.length) avisos.push({ tipo: 'trocou', escrito: escrito.map((w) => f.palavras[w]).join(' '), ouvido: ouvido.map((o) => o.p).join(' '), de: ouvido[0].i, ate: ouvido.at(-1).f })
      else avisos.push({ tipo: 'nao-ouvi', escrito: escrito.map((w) => f.palavras[w]).join(' '), de: ordem[antes].f, ate: ordem[depois].i })
      return
    }
    // Palavrinha colada dos dois lados ("em um" no lugar de "num"): cortar comeria a palavra vizinha. Hesitação e gaguejo saem.
    if (ouvido.length === 1) {
      const o = ouvido[0]
      const p = normalizar(o.p)
      const colada = o.i - ordem[antes].f < 0.05 && ordem[depois].i - o.f < 0.05
      if (colada && p.length <= 3 && !HESITACAO.test(p) && p !== normalizar(ordem[antes].p) && p !== normalizar(ordem[depois].p) && !ehBastidor([o.p])) ficam.add(o.pos)
    }
  }
  function ponta(escrito, antes, depois) {
    const ouvido = []
    const max = escrito.length + 2
    if (depois != null) for (let k = depois - 1; k >= 0 && ouvido.length < max && !nao(k) && !ehBastidor([ordem[k].p]) && ordem[k + 1].i - ordem[k].f < 0.4; k--) ouvido.unshift({ ...ordem[k], pos: k })
    if (antes != null) for (let k = antes + 1; k < ordem.length && ouvido.length < max && !nao(k) && !ehBastidor([ordem[k].p]) && ordem[k].i - ordem[k - 1].f < 0.4; k++) ouvido.push({ ...ordem[k], pos: k })
    const parte = mesmaFala(escrito.map((w) => f.palavras[w]), ouvido)
    // Na ponta, só as palavras encostadas na frase, sem pausa entre elas.
    const encostadas = (depois != null ? ouvido.slice(-escrito.length) : ouvido.slice(0, escrito.length)).filter((o) => (depois != null ? ordem[o.pos + 1].i - o.f : o.i - ordem[o.pos - 1].f) < 0.2)
    if (parte) aceitar(escrito, parte)
    else if (encostadas.length === escrito.length && nomeOuvido(escrito.map((w) => f.palavras[w]), encostadas)) aceitarNome(escrito, encostadas)
    else avisos.push({ tipo: ouvido.length ? 'trocou' : 'nao-ouvi', escrito: escrito.map((w) => f.palavras[w]).join(' '), ouvido: ouvido.map((o) => o.p).join(' '), de: ouvido[0]?.i ?? (antes != null ? ordem[antes].f : ordem[depois].i), ate: ouvido.at(-1)?.f ?? (antes != null ? ordem[antes].f : ordem[depois].i) })
  }
  const indices = [...ficam].sort((a, b) => a - b)
  const partes = []
  let anterior = null
  for (const k of indices) {
    const w = ordem[k]
    const vao = anterior == null ? Infinity : w.i - ordem[anterior].f
    // Palavra do roteiro que o Whisper não escreveu pode estar nesse vão: ele fica inteiro.
    const naoOuvida = anterior != null && avisos.some((x) => x.tipo === 'nao-ouvi' && x.de === ordem[anterior].f && x.ate === w.i && vao < 0.4 + 0.6 * x.escrito.split(' ').length)
    if (anterior != null && k === anterior + 1 && (naoOuvida || (vao <= PAUSA && !falaNoVao(nivel, limiar, ordem[anterior].f, w.i)))) {
      partes.at(-1).ate = w.f
      partes.at(-1).kFim = k
    } else partes.push({ de: w.i, ate: w.f, kIni: k, kFim: k })
    anterior = k
  }
  const segundos = partes.map((p, x) => ({
    de: bordaInicial(nivel, limiar, p.de, ordem[p.kIni - 1]?.f ?? 0),
    ate: bordaFinal(nivel, limiar, p.ate, ordem[p.kFim + 1]?.i ?? duracao, duracao, x === partes.length - 1 ? 0.35 : undefined, inteiras),
  })).filter((p) => p.ate - p.de >= MENOR)
  const cobertura = resolvida.filter(Boolean).length / n
  return {
    id: i, palavras: palavras.map((ks) => ks.map((k) => ordem[k].k)), partes: segundos.map((p) => ({ de: ms(p.de), ate: ms(p.ate) })), avisos,
    cobertura, completa: cobertura >= 0.8 && resolvida[0] && resolvida[n - 1], vizinhos: t.vizinhos, kIni: indices[0], kFim: indices.at(-1),
    de: ms(segundos[0]?.de ?? 0), ate: ms(segundos.at(-1)?.ate ?? 0),
  }
}
const ms = (x) => Math.round(x * 1000) / 1000

// Voz que o Whisper não escreveu, num vão entre palavras: mais de 0,15 s de som longe das duas.
export function falaNoVao(nivel, limiar, de, ate) {
  if (!nivel?.length || ate - de < 0.35) return false
  let n = 0
  for (let k = Math.round((de + 0.1) * 100); k <= Math.round((ate - 0.1) * 100); k++) if (nivel[k] >= limiar) n++
  return n > 15
}

// Frases seguidas na gravação tocam direto, com a pausa que ele fez: só há emenda onde algo saiu.
function encostar(pedacos, ordem, nivel, limiar) {
  for (let i = 1; i < pedacos.length; i++) {
    const [a, b] = [pedacos[i - 1], pedacos[i]]
    if (a.ponta == null || b.comeco == null || b.comeco !== a.ponta + 1) continue
    const [fim, ini] = [ordem[a.ponta].f, ordem[b.comeco].i]
    if (ini - fim > PAUSA || falaNoVao(nivel, limiar, fim, ini)) continue
    a.ate = b.de = ms(Math.max(fim, Math.min(ini, (Math.min(a.ate, ini) + Math.max(b.de, fim)) / 2)))
  }
  // Bordas que se cruzaram (duas falas muito juntas): cada instante entra uma vez só.
  for (const [i, p] of pedacos.entries()) for (const q of pedacos.slice(i + 1)) {
    if (p.de < q.de && p.ate > q.de) p.ate = q.de = ms((p.ate + q.de) / 2)
    else if (q.de <= p.de && q.ate > p.de) q.ate = p.de
  }
  return pedacos.filter((p) => p.ate - p.de >= MENOR).map(({ de, ate, frase }) => ({ de, ate, frase }))
}

// ---------------------------------------------------------------- conferência do áudio já cortado
// `ouvidas` = o Whisper sobre o áudio cortado. Aponta o que ainda está nele e não é do roteiro, e o que o roteiro pede e não está.
export function conferirCorte(roteiro, ouvidas) {
  const A = roteiro.map(palavra)
  const B = ouvidas.map((o) => palavra(o.p))
  const n = A.length
  const m = B.length
  const c = Array.from({ length: n + 1 }, () => new Float32Array(m + 1))
  for (let i = 1; i <= n; i++) c[i][0] = i * 0.8
  for (let j = 1; j <= m; j++) c[0][j] = j * 0.8
  const d = (i, j) => { const x = longe(A[i - 1], B[j - 1]); return x < 0.5 ? x : 3 }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) c[i][j] = Math.min(c[i - 1][j - 1] + d(i, j), c[i - 1][j] + 0.8, c[i][j - 1] + 0.8)
  const passos = []
  for (let i = n, j = m; i > 0 || j > 0;) {
    if (i > 0 && j > 0 && Math.abs(c[i][j] - (c[i - 1][j - 1] + d(i, j))) < 1e-4) { passos.push(null); i--; j-- }
    else if (i > 0 && Math.abs(c[i][j] - (c[i - 1][j] + 0.8)) < 1e-4) { passos.push({ a: i - 1 }); i-- }
    else { passos.push({ b: j - 1 }); j-- }
  }
  const sobras = []
  const faltas = []
  let vao = { a: [], b: [] }
  const fechar = () => {
    const ouvido = vao.b.map((k) => ({ ...ouvidas[k], pos: k }))
    const escrito = vao.a.map((k) => roteiro[k])
    const parte = mesmaFala(escrito, ouvido) ?? (escrito.length && nomeOuvido(escrito, ouvido) ? ouvido : null)
    const resto = ouvido.filter((o) => !parte?.includes(o))
    const texto = resto.map((o) => o.p)
    // Uma palavrinha a mais ou a menos é ruído do Whisper, não sobra.
    if (resto.length && (ehBastidor(texto) || resto.length >= 3 || normalizar(texto.join('')).length >= 7)) sobras.push({ texto: texto.join(' '), de: resto[0].i, ate: resto.at(-1).f, indices: resto.map((o) => o.pos) })
    if (!parte && escrito.length && (escrito.length >= 3 || normalizar(escrito.join('')).length >= 9)) faltas.push({ texto: escrito.join(' '), a: vao.a[0], b: vao.a.at(-1) })
    vao = { a: [], b: [] }
  }
  for (const p of passos.reverse()) {
    if (!p) fechar()
    else if (p.a !== undefined) vao.a.push(p.a)
    else vao.b.push(p.b)
  }
  fechar()
  return { sobras, faltas }
}

// Instante do áudio cortado -> instante da gravação.
export function naGravacao(pedacos, t) {
  let passou = 0
  for (const p of pedacos) {
    if (t <= passou + p.ate - p.de + 1e-6) return p.de + Math.max(0, t - passou)
    passou += p.ate - p.de
  }
  return pedacos.at(-1)?.ate ?? 0
}
