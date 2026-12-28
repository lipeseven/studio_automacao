// Âncoras de tempo: toda hora da linha do tempo (início e fim das cenas e os campos "...Tempo" das peças) também fica presa a uma PALAVRA do roteiro.
// Os segundos continuam sendo o que a peça lê e o que o Felipe edita; a âncora é o que sobrevive à troca de voz: com a fala nova (outro ritmo, outras pausas),
// `reancorar` recalcula todos os segundos a partir de onde cada palavra caiu, e nada fica fora do lugar.
// Âncora = { w: índice da palavra no capítulo, r: posição dentro dela (0 = começo da palavra, 1 = fim; pode passar de 1 numa pausa) }.
// Os campos de tempo das peças são relativos ao início da cena; aqui tudo é calculado em segundos do capítulo e depois devolvido a relativo.

const ABRE = 0.3
const arredonda = (x) => Math.round(x * 1000) / 1000
const duracaoDe = (p) => Math.max(0.05, p.f - p.i)

// Campo de tempo de peça: número em chave com "tempo" (tempo1, rotuloTempo...) ou lista de instantes em texto (temposDestaque1: "0.46 0.92").
export const ehTempo = (chave, valor) => (typeof valor === 'number' && /tempo/i.test(chave) && !/palavras$/i.test(chave)) || (typeof valor === 'string' && /^tempos/i.test(chave))

export function ancora(palavras, t) {
  let w = 0
  for (let k = 0; k < palavras.length && palavras[k].i <= t; k++) w = k
  return { w, r: arredonda((t - palavras[w].i) / duracaoDe(palavras[w])) }
}

// Instante numa pausa (r > 1) nunca passa do começo da palavra seguinte, mesmo que a palavra tenha ficado bem mais longa na voz nova.
export const tempoDaAncora = (palavras, a) => {
  const p = palavras[Math.min(a.w, palavras.length - 1)]
  const t = p.i + a.r * duracaoDe(p)
  const seguinte = a.r > 1 && palavras[a.w + 1]
  return seguinte ? Math.min(t, Math.max(seguinte.i, p.f)) : t
}

const lista = (v) => String(v).split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite)

// Calcula (de novo) as âncoras de toda a linha a partir dos segundos de agora. É idempotente: pode rodar depois de qualquer edição.
export function ancorar(linha, palavras) {
  if (!palavras?.length) return linha
  const fimDoCapitulo = linha.duracao
  const ancoras = {}
  for (const c of linha.cenas) {
    const a = { inicio: ancora(palavras, c.inicio), fim: c.fim >= fimDoCapitulo - 0.02 ? 'capitulo' : ancora(palavras, c.fim), props: {} }
    for (const [k, v] of Object.entries(c.props ?? {})) {
      if (!ehTempo(k, v)) continue
      if (typeof v === 'number') a.props[k] = ancora(palavras, c.inicio + v)
      else { const ts = lista(v); if (ts.length) a.props[k] = ts.map((x) => ancora(palavras, c.inicio + x)) }
    }
    ancoras[c.id] = a
  }
  linha.ancoras = ancoras
  return linha
}

// Aplica uma voz nova: recalcula os segundos de cada âncora. `palavras` é o alinhamento da voz nova ({ p, i, f } por palavra do roteiro).
export function reancorar(linha, palavras, duracaoNova) {
  if (!linha.ancoras) throw new Error('A linha ainda não tem âncoras: rode ancorar() com o alinhamento da voz anterior antes de trocar a voz.')
  const nova = structuredClone(linha)
  const r2 = (x) => Math.round(x * 100) / 100
  for (const c of nova.cenas) {
    const a = linha.ancoras[c.id]
    if (!a) continue
    // A cena que abre o capítulo continua abrindo, mesmo que a fala nova comece um pouco depois.
    const ini = c.inicio <= ABRE ? c.inicio : Math.max(0, tempoDaAncora(palavras, a.inicio))
    let fim = a.fim === 'capitulo' ? duracaoNova : tempoDaAncora(palavras, a.fim)
    fim = Math.min(duracaoNova, Math.max(fim, ini + 0.1))
    // Tempo fora da cena é a peça dizendo que aquilo não acontece (-1 e 99, por exemplo): segue fora, do mesmo lado, em vez de virar um instante dela.
    const durava = c.fim - c.inicio
    const levar = (valor, an) => (valor < 0 ? valor : valor > durava + 0.02 ? r2(fim - ini + valor - durava) : r2(Math.max(0, tempoDaAncora(palavras, an) - ini)))
    c.inicio = r2(ini)
    c.fim = r2(fim)
    for (const [k, an] of Object.entries(a.props)) {
      if (!(k in c.props)) continue // a cena virou outra peça: o campo não existe mais
      if (Array.isArray(an)) { const antes = lista(c.props[k]); c.props[k] = an.map((x, i) => levar(antes[i] ?? 0, x)).join(' ') }
      else c.props[k] = levar(c.props[k], an)
    }
  }
  nova.duracao = duracaoNova
  return nova
}
