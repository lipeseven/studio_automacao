// A edição do áudio gravado: uma lista de pedaços da gravação, na ordem em que saem no vídeo. Tudo aqui são contas puras, sem disco nem ffmpeg:
// a tela e o servidor usam as mesmas, então o que o Felipe ouve ao mexer é o que vai para o vídeo.
// Pedaço = { de, ate, frase }: segundos da gravação e o número da frase do roteiro. Pedaços encostados tocam sem emenda.
export const FUSAO = 0.01 // segundos da entrada e da saída suaves de cada emenda, para não estalar
export const MENOR = 0.06 // pedaço menor que isto não é fala
const MARGEM_ANTES = 0.08
const MARGEM_DEPOIS = 0.15
const PASSO = 0.01 // o nível do áudio é medido a cada 10 ms

const ms = (x) => Math.round(x * 1000) / 1000
const limpo = (p) => ({ de: ms(p.de), ate: ms(p.ate), frase: p.frase ?? 0 })
const grandes = (lista) => lista.filter((p) => p.ate - p.de >= MENOR).map(limpo)

export const duracaoDe = (pedacos) => ms(pedacos.reduce((t, p) => t + p.ate - p.de, 0))

// Pedaços encostados viram um trecho só: { de, ate, a, b } (a..b = posições na lista). É o que a tela desenha e o ffmpeg corta.
export function fundir(pedacos) {
  const lista = []
  pedacos.forEach((p, i) => {
    const u = lista.at(-1)
    if (u && Math.abs(p.de - u.ate) < 0.002) Object.assign(u, { ate: p.ate, b: i })
    else lista.push({ de: p.de, ate: p.ate, a: i, b: i })
  })
  return lista
}

export const contem = (pedacos, t) => pedacos.some((p) => t >= p.de && t <= p.ate)

// ---------------------------------------------------------------- bordas: o corte cai no silêncio, nunca dentro da palavra
// `nivel`: volume da gravação a cada 10 ms (0 = silêncio, 90 = máximo). `limiar`: acima dele há voz.
const casa = (nivel, t) => Math.max(0, Math.min(nivel.length - 1, Math.round(t / PASSO)))

export function maisQuieto(nivel, a, b) {
  let melhor = casa(nivel, a)
  let menor = Infinity
  for (let k = casa(nivel, a); k <= casa(nivel, b); k++) {
    const v = (nivel[k - 1] ?? nivel[k]) + 2 * nivel[k] + (nivel[k + 1] ?? nivel[k])
    if (v < menor) { menor = v; melhor = k }
  }
  return melhor * PASSO
}

// Início do corte para uma fala que começa em `i`. `antes` é o fim da palavra anterior, que não pode entrar.
export function bordaInicial(nivel, limiar, i, antes = 0) {
  if (!nivel?.length) return Math.max(0, antes, i - MARGEM_ANTES)
  const piso = Math.max(0, Math.min(antes, i), i - 0.5)
  let t = i
  while (t > piso && nivel[casa(nivel, t)] >= limiar) t -= PASSO
  // Fala emendada na palavra cortada: sem silêncio entre as duas, corta no ponto mais baixo da junção.
  if (nivel[casa(nivel, t)] >= limiar) return Math.max(0, maisQuieto(nivel, Math.max(0, Math.min(antes, i) - 0.04), i + 0.04))
  const folga = t - MARGEM_ANTES
  while (t > Math.max(piso, folga) && nivel[casa(nivel, t - PASSO)] < limiar) t -= PASSO
  return Math.max(0, t)
}

// O Whisper às vezes dá a palavra por terminada antes da hora ("1986" acabando em "oitenta e"). Voz que recomeça até PONTE depois é a mesma
// palavra: o silêncio curto de uma consoante, não o fim da fala. Só o vertical pede isto (`inteiras`); o corte do horizontal não muda.
const PONTE = 0.12
const falaDeNovo = (nivel, limiar, t, teto) => {
  for (let k = casa(nivel, t); k <= casa(nivel, Math.min(t + PONTE, teto)); k++) if (nivel[k] >= limiar && nivel[k + 1] >= limiar && nivel[k + 2] >= limiar) return k * PASSO
  return null
}

// Fim do corte para uma fala que termina em `f`. `depois` é o começo da palavra seguinte. `folga` maior no fim de frase, para o texto respirar.
export function bordaFinal(nivel, limiar, f, depois, duracao, folga = MARGEM_DEPOIS, inteiras = false) {
  const fim = Math.max(Math.min(depois, duracao), f)
  if (!nivel?.length) return Math.min(duracao, fim, f + folga)
  const teto = Math.min(duracao, fim, f + 0.6)
  let t = f
  for (let segue = t; segue !== null;) {
    t = segue
    while (t < teto && nivel[casa(nivel, t)] >= limiar) t += PASSO
    segue = inteiras && t < teto ? falaDeNovo(nivel, limiar, t, teto) : null
  }
  if (nivel[casa(nivel, t)] >= limiar && depois < duracao) return Math.min(duracao, maisQuieto(nivel, f - 0.04, fim + 0.04))
  const alvo = Math.min(t + folga, fim, duracao)
  while (t < alvo && nivel[casa(nivel, t + PASSO)] < limiar) t += PASSO
  return Math.min(duracao, t)
}

// O Whisper costuma dar à palavra a pausa que vem antes dela: o começo anda até onde a voz começa de fato.
const PAUSA_ENGOLIDA = 0.25
const SOBRA_ANTES = 0.2 // o fim da palavra anterior ainda pode soar no começo do tempo desta
// `inteiras` (vertical): som que nasce do silêncio no começo do tempo dela é a própria palavra, dita antes da pausa ("O... traçado"), e fica.
export function noComecoDaFala(ouvidas, nivel, limiar, inteiras = false) {
  if (!nivel?.length) return ouvidas
  // três medidas seguidas acima do limiar: um estalo sozinho não é começo de fala
  const voz = (k) => nivel[k] >= limiar && nivel[k + 1] >= limiar && nivel[k + 2] >= limiar
  return ouvidas.map((w) => {
    const inicio = casa(nivel, w.i)
    const fim = casa(nivel, w.f)
    let k = inicio
    while (k < fim && k - inicio <= SOBRA_ANTES / PASSO && nivel[k] >= limiar) k++
    if (nivel[k] >= limiar) return w
    const calou = k
    if (inteiras && calou > inicio) {
      let nasceu = inicio
      while (nasceu > 0 && inicio - nasceu <= 10 && nivel[nasceu - 1] >= limiar) nasceu--
      if (calou - nasceu >= 10 && nivel.slice(Math.max(0, nasceu - 10), nasceu).every((v) => v < limiar)) return w
    }
    while (k < fim && !voz(k)) k++
    const comeco = k * PASSO - MARGEM_ANTES
    const engolida = k < fim && (k - calou) * PASSO > PAUSA_ENGOLIDA
    return engolida && comeco > w.i ? { ...w, i: ms(comeco) } : w
  })
}

// ---------------------------------------------------------------- o que o Felipe faz
// Tira um intervalo da gravação de todos os pedaços.
export const tirar = (pedacos, de, ate) => grandes(pedacos.flatMap((p) => (ate <= p.de || de >= p.ate ? [p] : [{ ...p, ate: Math.min(p.ate, de) }, { ...p, de: Math.max(p.de, ate) }].filter((x) => x.ate > x.de))))

// Devolve um intervalo cortado, no lugar natural dele: logo depois do que foi gravado antes. O que já está no áudio não entra duas vezes.
export function devolver(pedacos, de, ate) {
  let livres = [{ de, ate }]
  for (const p of pedacos) livres = livres.flatMap((l) => (p.ate <= l.de || p.de >= l.ate ? [l] : [{ de: l.de, ate: p.de }, { de: p.ate, ate: l.ate }].filter((x) => x.ate - x.de > 0.002)))
  const lista = [...pedacos]
  for (const l of livres) {
    let i = -1
    lista.forEach((p, k) => { if (p.ate <= l.de + 0.002 && (i < 0 || p.ate > lista[i].ate)) i = k })
    lista.splice(i + 1, 0, { ...l, frase: (lista[i] ?? lista[0])?.frase ?? 0 })
  }
  return grandes(lista)
}

// Troca a tomada de uma frase: sai tudo que era dela e entra a escolhida, no lugar da frase no roteiro.
export function usarTomada(pedacos, frase, tomada) {
  let lista = pedacos.filter((p) => p.frase !== frase)
  for (const parte of tomada.partes) lista = tirar(lista, parte.de, parte.ate)
  const depois = lista.findIndex((p) => p.frase > frase)
  lista.splice(depois < 0 ? lista.length : depois, 0, ...tomada.partes.map((p) => ({ ...p, frase })))
  return grandes(lista)
}

// Arrasta a borda de um trecho (fundir). Não invade outro trecho nem passa das pontas da gravação.
export function moverBorda(pedacos, indice, lado, t, duracao) {
  const trechos = fundir(pedacos)
  const r = trechos[indice]
  if (!r) return pedacos
  const outros = trechos.filter((x) => x !== r)
  if (lado === 'de') {
    const limite = Math.max(0, ...outros.filter((x) => x.ate <= r.de + 0.002).map((x) => x.ate))
    const novo = Math.min(Math.max(t, limite), r.ate - MENOR)
    if (novo > r.de) return tirar(pedacos, r.de, novo)
    return pedacos.map((p, i) => (i === r.a ? limpo({ ...p, de: novo }) : p))
  }
  const limite = Math.min(duracao, ...outros.filter((x) => x.de >= r.ate - 0.002).map((x) => x.de))
  const novo = Math.max(Math.min(t, limite), r.de + MENOR)
  if (novo < r.ate) return tirar(pedacos, novo, r.ate)
  return pedacos.map((p, i) => (i === r.b ? limpo({ ...p, ate: novo }) : p))
}

// A lista que veio da tela: dentro da gravação, sem número estranho e sem o mesmo pedaço duas vezes. null = não serve.
export function conferirPedacos(lista, duracao) {
  if (!Array.isArray(lista) || lista.length > 3000) return null
  const ok = (x) => typeof x === 'number' && Number.isFinite(x)
  if (!lista.every((p) => p && ok(p.de) && ok(p.ate) && p.de >= 0 && p.ate <= duracao + 0.01 && p.ate - p.de >= 0.02 && Number.isInteger(p.frase ?? 0))) return null
  const porTempo = [...lista].sort((a, b) => a.de - b.de)
  if (porTempo.some((p, i) => i && p.de < porTempo[i - 1].ate - 0.005)) return null
  return lista.map(limpo)
}

// ---------------------------------------------------------------- situação de agora
const meio = (w) => (w.i + w.f) / 2

// O Whisper às vezes junta à palavra um barulho colado nela (fungada, clique): cortado o barulho, o meio do tempo dela cai no corte e a fala
// continua no áudio. Vale também a palavra de que ficou um pedaço inteiro no fim (ou, com folga maior, no começo).
const FIM_QUE_BASTA = 0.18
const COMECO_QUE_BASTA = 0.25
const ficou = (pedacos, w) => contem(pedacos, meio(w)) || pedacos.some((p) => (p.de <= w.f - FIM_QUE_BASTA && p.ate >= w.f - 0.01) || (p.de <= w.i + 0.01 && p.ate >= w.i + COMECO_QUE_BASTA))

// Intervalo da gravação que corresponde a algumas palavras ouvidas (posições em `ouvidas`), com as bordas no silêncio.
export function faixaDasPalavras({ ouvidas, nivel, limiar, duracao, inteiras }, indices) {
  const ordem = ouvidas.map((w, k) => ({ ...w, k })).sort((a, b) => a.i - b.i)
  const pos = indices.map((k) => ordem.findIndex((w) => w.k === k)).filter((x) => x >= 0)
  if (!pos.length) return null
  const [a, b] = [Math.min(...pos), Math.max(...pos)]
  const de = bordaInicial(nivel, limiar, ordem[a].i, ordem[a - 1]?.f ?? 0)
  const ate = bordaFinal(nivel, limiar, ordem[b].f, ordem[b + 1]?.i ?? duracao, duracao, undefined, inteiras)
  return { de: ms(de), ate: ms(Math.max(ate, de + MENOR)) }
}

// Cada frase do roteiro com o que ficou dela no áudio, e o que ficou no áudio sem estar no roteiro.
export function situacao({ frases, ouvidas }, pedacos) {
  const dentro = ouvidas.map((w) => ficou(pedacos, w))
  const doRoteiro = new Set()
  const lista = frases.map((f) => {
    const palavras = f.texto.split(' ')
    const usadas = f.tomadas.filter((t) => t.palavras.some((ks) => ks.length && ks.every((k) => dentro[k])))
    for (const t of usadas) for (const ks of t.palavras) for (const k of ks) doRoteiro.add(k)
    // Duas tomadas podem dividir as mesmas palavras ouvidas (uma retomada no meio): repetida é a palavra dita mais de uma vez.
    const cobertas = palavras.map((_, w) => new Set(usadas.map((t) => t.palavras[w]?.find((k) => dentro[k])).filter((k) => k !== undefined)).size)
    const faltam = palavras.map((p, w) => (cobertas[w] ? null : { p, w })).filter(Boolean)
    const repetidas = cobertas.filter((n) => n > 1).length
    const tomada = [...usadas].sort((a, b) => cobre(b, dentro) - cobre(a, dentro) || cobre(b, dentro) / b.palavras.flat().length - cobre(a, dentro) / a.palavras.flat().length)[0] ?? null
    // Título que não foi falado (`dispensada`) não é falta.
    if (f.dispensada && faltam.length * 2 > palavras.length) return { n: f.n, texto: f.texto, faltam: [], tomada: tomada?.id ?? null, repetida: false, estado: 'ok' }
    return {
      n: f.n, texto: f.texto, faltam: faltam.map((x) => x.p), tomada: tomada?.id ?? null, repetida: repetidas >= Math.max(2, palavras.length / 2),
      estado: faltam.length * 2 > palavras.length ? 'falta' : faltam.length ? 'incompleta' : 'ok',
    }
  })
  const sobras = []
  ouvidas.map((w, k) => ({ ...w, k })).sort((a, b) => a.i - b.i).forEach((w) => {
    if (!dentro[w.k] || doRoteiro.has(w.k)) return
    const u = sobras.at(-1)
    if (u && w.i - u.ate < 0.6) Object.assign(u, { ate: w.f, texto: `${u.texto} ${w.p}`, indices: [...u.indices, w.k] })
    else sobras.push({ de: w.i, ate: w.f, texto: w.p, indices: [w.k] })
  })
  return { dentro, frases: lista, faltam: lista.filter((f) => f.estado === 'falta').length, incompletas: lista.filter((f) => f.estado === 'incompleta').length, sobras }
}
const cobre = (t, dentro) => t.palavras.flat().filter((k) => dentro[k]).length
