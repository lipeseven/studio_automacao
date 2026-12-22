// Cenas encadeadas (regra do Felipe): cada cena da camada de base começa na palavra que vem logo depois do fim da anterior.
// A anterior vai até essa palavra começar (sem buraco na tela). Camadas por cima (camada > 0) são livres.
import { ehTempo } from './ancoras.mjs'

const MINIMO = 0.1
const r2 = (x) => Math.round(x * 100) / 100

// Começo da primeira palavra depois do fim da cena; null se não há próxima.
export function palavraSeguinte(palavras, fim) {
  let k = -1
  for (let i = 0; i < palavras.length && palavras[i].i < fim - 0.01; i++) k = i
  return k >= 0 && palavras[k + 1] ? r2(palavras[k + 1].i) : null
}

// A cena mudou de começo sem o Felipe pedir. O que é ENTRADA dela (acontece junto com o começo) acompanha o novo começo;
// o que foi marcado mais adiante, e as listas sincronizadas com a fala, continuam nas mesmas palavras.
const ENTRADA = 0.5
function mover(cena, inicio) {
  const d = cena.inicio - inicio
  const novo = (t) => Math.max(0, r2(t + d))
  for (const [k, v] of Object.entries(cena.props ?? {})) {
    if (!ehTempo(k, v)) continue
    if (typeof v !== 'number') cena.props[k] = v.split(/\s+/).filter(Boolean).map((t) => novo(Number(t))).join(' ')
    else if (v > ENTRADA) cena.props[k] = novo(v)
  }
  cena.inicio = inicio
}

export const sequencia = (linha) => linha.cenas.filter((c) => !c.camada).sort((a, b) => a.inicio - b.inicio)

// Encadeia a linha inteira. Onde a seguinte ficaria vazia, deixa como está.
export function encadear(linha, palavras) {
  const base = sequencia(linha)
  for (let n = 1; n < base.length; n++) {
    const ant = base[n - 1], seg = base[n]
    const corte = palavraSeguinte(palavras, ant.fim)
    if (corte === null || seg.fim - corte < MINIMO) continue
    ant.fim = corte
    if (Math.abs(seg.inicio - corte) > 0.005) mover(seg, corte)
  }
  return linha
}

// Depois que o Felipe muda os tempos de UMA cena, as vizinhas acompanham. `ordem` é a sequência de ids de antes da mudança.
// Devolve como estavam as vizinhas que mudaram; lança erro (texto para ele) se uma delas ficaria sem tempo.
export function encadearVizinhas(linha, palavras, id, ordem) {
  const por = (i) => linha.cenas.find((c) => c.id === ordem[i])
  const n = ordem.indexOf(id)
  if (n < 0) return []
  const cena = por(n), ant = por(n - 1), seg = por(n + 1)
  const antes = []
  if (ant) {
    if (cena.inicio - ant.inicio < MINIMO) throw new Error('A cena anterior ficaria sem tempo nenhum: escolha uma palavra mais à frente para o começo.')
    if (Math.abs(ant.fim - cena.inicio) > 0.005) { antes.push(structuredClone(ant)); ant.fim = cena.inicio }
  }
  if (seg) {
    const corte = palavraSeguinte(palavras, cena.fim) ?? cena.fim
    if (seg.fim - corte < MINIMO) throw new Error('A cena seguinte ficaria sem tempo nenhum: escolha uma palavra mais atrás para o fim.')
    cena.fim = corte
    if (Math.abs(seg.inicio - corte) > 0.005) { antes.push(structuredClone(seg)); mover(seg, corte) }
  }
  return antes
}
