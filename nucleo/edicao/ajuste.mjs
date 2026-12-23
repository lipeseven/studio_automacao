// Edição do roteiro num capítulo já montado: a montagem é mantida. Cada cena está presa a palavras (ancoras.mjs); aqui as âncoras
// passam para o texto novo, os segundos são recalculados com a fala nova e só as cenas que tocam a parte alterada vão ao Diretor.
import { reancorar } from './ancoras.mjs'

export const limpa = (p) => String(p).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

// Maior sequência comum de palavras. `mapa[i]` é a posição nova da palavra velha i (ou -1, se saiu).
export function compararPalavras(velhas, novas) {
  const a = velhas.map(limpa)
  const b = novas.map(limpa)
  const t = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  const mapa = new Array(a.length).fill(-1)
  const usadas = new Array(b.length).fill(false)
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { mapa[i] = j; usadas[j] = true; i++; j++ } else if (t[i + 1][j] >= t[i][j + 1]) i++
    else j++
  }
  const saiu = mapa.filter((x) => x < 0).length
  const entrou = usadas.filter((x) => !x).length
  return { mapa, saiu, entrou, fracao: Math.max(saiu, entrou) / Math.max(1, b.length) }
}

// Posições velhas tocadas pela mudança: palavra que saiu, ou as vizinhas de onde entrou palavra nova.
function tocadas(mapa, totalNovas) {
  const posicoes = new Set()
  let antes = -1
  for (let i = 0; i <= mapa.length; i++) {
    const j = i < mapa.length ? mapa[i] : totalNovas
    if (j < 0) { posicoes.add(i); continue }
    if (j > antes + 1) { if (i < mapa.length) posicoes.add(i); if (i > 0) posicoes.add(i - 1) }
    antes = j
  }
  return posicoes
}

// `linha` com âncoras, `velhas` = palavras (texto) da montagem, `novas` = alinhamento novo ({ p, i, f }).
export function ajustarLinha(linha, velhas, novas, duracaoNova) {
  if (!linha?.ancoras || !velhas?.length || !novas?.length || linha.cenas.some((c) => !linha.ancoras[c.id])) return null
  const { mapa, saiu, entrou, fracao } = compararPalavras(velhas, novas.map((w) => w.p))
  // Palavra que saiu: a âncora vai para o começo da próxima que ficou.
  const destino = (w) => {
    for (let i = w; i < mapa.length; i++) if (mapa[i] >= 0) return { w: mapa[i], igual: i === w }
    return { w: novas.length - 1, igual: false }
  }
  const levar = (a) => { const d = destino(a.w); return { w: d.w, r: d.igual ? a.r : 0 } }
  const ancoras = {}
  for (const [id, a] of Object.entries(linha.ancoras)) {
    ancoras[id] = {
      inicio: levar(a.inicio),
      fim: a.fim === 'capitulo' ? 'capitulo' : levar(a.fim),
      props: Object.fromEntries(Object.entries(a.props).map(([k, v]) => [k, Array.isArray(v) ? v.map(levar) : levar(v)])),
    }
  }
  const mexidas = [...tocadas(mapa, novas.length)]
  const afetadas = linha.cenas.filter((c) => {
    const a = linha.ancoras[c.id]
    const ate = a.fim === 'capitulo' ? mapa.length : a.fim.w
    return mexidas.some((w) => w >= a.inicio.w && (w < ate || w === a.inicio.w))
  }).map((c) => c.id)
  const nova = reancorar({ ...linha, ancoras }, novas, duracaoNova)
  // A primeira cena continua cobrindo o começo do capítulo.
  for (const [i, c] of nova.cenas.entries()) if (linha.cenas[i].inicio <= 0.3) c.inicio = linha.cenas[i].inicio
  nova.ancoras = ancoras
  return { linha: nova, afetadas, mudou: saiu + entrou > 0, fracao }
}
