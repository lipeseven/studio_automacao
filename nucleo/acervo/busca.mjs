// Busca no acervo: só filtra e pontua dados já indexados. Não sabe nada de assunto nem de canal.

export const NOTA_MINIMA = 0.5

export const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()

const PARADAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'em', 'um', 'uma', 'com', 'para', 'por'])
const palavras = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean)

// Quanto um termo da busca casa com o item (0 a 1). A busca é por caractere, sem diferenciar maiúscula nem acento:
// "fo" acha "fogo" e "ZOE" acha "zoe". Etiqueta exata vale mais que começo de palavra, que vale mais que trecho solto.
function casar(termo, etiquetas, texto) {
  let melhor = 0
  for (const t of etiquetas) {
    if (t.inteira === termo) return 1
    if (t.palavras.includes(termo)) melhor = Math.max(melhor, 0.9)
    else if (t.inteira.startsWith(termo) || t.palavras.some((p) => p.startsWith(termo))) melhor = Math.max(melhor, 0.75)
    else if (t.inteira.includes(termo)) melhor = Math.max(melhor, 0.6)
  }
  if (melhor < 0.7) {
    if (texto.descricao.includes(termo)) melhor = Math.max(melhor, 0.7)
    else if (texto.resto.includes(termo)) melhor = Math.max(melhor, 0.6)
  }
  return melhor
}

const pixels = (i) => (i.largura ?? 0) * (i.altura ?? 0)

// params: { texto, etiquetas[], qualquer, tipo, larguraMin, duracaoMin, duracaoMax, ordem, limite, pular }
// Devolve { itens, total }: só o que passa da nota mínima quando há texto; cada item leva a sua `nota`.
export function buscar(itens, p = {}) {
  const todos = palavras(p.texto)
  const uteis = todos.filter((t) => !PARADAS.has(t))
  const termos = uteis.length ? uteis : todos // buscar só "a" ou "de" também vale
  const frase = norm(p.texto)
  const selecionadas = (p.etiquetas ?? []).map(norm).filter(Boolean)
  const larguraMin = Number(p.larguraMin) || 0
  const duracaoMin = p.duracaoMin === '' || p.duracaoMin == null ? null : Number(p.duracaoMin)
  const duracaoMax = p.duracaoMax === '' || p.duracaoMax == null ? null : Number(p.duracaoMax)

  const achados = []
  for (const item of itens) {
    if (p.tipo && p.tipo !== 'todos' && item.tipo !== p.tipo) continue
    if (larguraMin && (item.largura ?? 0) < larguraMin) continue
    if (duracaoMin != null || duracaoMax != null) {
      if (item.tipo === 'imagem') continue // só vídeo e áudio têm duração
      if (duracaoMin != null && (item.duracao ?? 0) < duracaoMin) continue
      if (duracaoMax != null && (item.duracao ?? 0) > duracaoMax) continue
    }
    const marcar = (lista) => lista.map((t) => ({ inteira: norm(t), palavras: palavras(t) }))
    const momentos = item.trechos ?? []
    // vídeo vale também pelo que aparece em qualquer momento dele
    const etiquetas = marcar([...new Set([...(item.etiquetas ?? []), ...momentos.flatMap((m) => m.etiquetas ?? [])])])
    if (selecionadas.length) {
      const tem = (s) => etiquetas.some((t) => t.inteira === s)
      if (!(p.qualquer ? selecionadas.some(tem) : selecionadas.every(tem))) continue
    }
    let nota = 1
    let trecho = null
    if (termos.length) {
      const texto = { descricao: norm(item.descricao), resto: norm(`${item.nome} ${item.link ?? ''} ${item.arquivo}`) }
      // nome exato (sem contar pontuação) ou etiqueta exata é certeza
      nota = palavras(item.nome).join(' ') === palavras(frase).join(' ') || etiquetas.some((t) => t.inteira === frase) ? 1 : termos.reduce((soma, t) => soma + casar(t, etiquetas, texto), 0) / termos.length
      // O melhor momento do vídeo para o que se procura; entre momentos iguais, o que tem a etiqueta pedida.
      let melhor = 0
      for (const m of momentos) {
        const marcas = marcar(m.etiquetas ?? [])
        const alvo = { descricao: norm(m.descricao), resto: '' }
        const n = termos.reduce((soma, t) => soma + casar(t, marcas, alvo), 0) / termos.length
        const pontos = n + (selecionadas.some((s) => marcas.some((x) => x.inteira === s)) ? 0.05 : 0)
        if (n > 0 && pontos > melhor) { melhor = pontos; trecho = { de: m.de, ate: m.ate, descricao: m.descricao }; nota = Math.max(nota, n) }
      }
      if (nota < NOTA_MINIMA) continue
    }
    achados.push({ ...item, nota: Math.round(nota * 100) / 100, ...(trecho && { trecho }) })
  }

  const ordem = p.ordem || (termos.length ? 'relevancia' : 'nome') // sem texto, ordem alfabética
  const porData = (a, b) => String(b.entrada).localeCompare(String(a.entrada))
  const comparar = {
    relevancia: (a, b) => b.nota - a.nota || porData(a, b),
    recentes: porData,
    qualidade: (a, b) => pixels(b) - pixels(a) || (b.bytes ?? 0) - (a.bytes ?? 0) || porData(a, b),
    nome: (a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true, sensitivity: 'base' }), // zoe2 antes de zoe10
  }[ordem] ?? porData
  achados.sort(comparar)

  const limite = Math.min(Math.max(Number(p.limite) || 24, 1), 200)
  const pular = Math.max(Number(p.pular) || 0, 0)
  return { itens: achados.slice(pular, pular + limite), total: achados.length }
}

// Etiquetas do acervo inteiro com a quantidade de itens de cada uma.
export function contarEtiquetas(itens) {
  const contagem = new Map()
  for (const item of itens) for (const t of item.etiquetas ?? []) contagem.set(t, (contagem.get(t) ?? 0) + 1)
  return contagem
}
