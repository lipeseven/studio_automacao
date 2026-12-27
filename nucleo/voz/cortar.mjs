// O que fica do áudio enviado: o roteiro manda. Cada palavra do roteiro é procurada no que o Whisper ouviu, preferindo a última tomada;
// o que não está no roteiro (aquecimento, contagem, recomeço) sai.
import { distancia, normalizar } from '../direcao/alinhar.mjs'

const FALTA = 0.8 // palavra do roteiro que não casou
const QUEBRA = 0.3 // pular palavras ouvidas no meio do texto: uma tomada contínua vale mais que um mosaico

// Para cada palavra do roteiro, o índice da palavra ouvida (ou null).
export function casar(roteiro, ouvidas) {
  const A = roteiro.map(normalizar)
  const B = ouvidas.map((o) => normalizar(o.p))
  const n = A.length
  const m = B.length
  // c[s][i][j]: menor custo para as primeiras i palavras do roteiro e j ouvidas; s = 1 quando a última ouvida foi pulada.
  const c = [0, 1].map(() => Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)))
  const de = [0, 1].map(() => Array.from({ length: n + 1 }, () => new Int8Array(m + 1)))
  c[0][0][0] = 0
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const poe = (s, i2, j2, custo, origem) => { if (custo < c[s][i2][j2] - 1e-9) { c[s][i2][j2] = custo; de[s][i2][j2] = origem } }
      for (const s of [0, 1]) {
        const v = c[s][i][j]
        if (v === Infinity) continue
        if (i < n) poe(s, i + 1, j, v + FALTA, s * 3 + 1)
        // Antes da primeira e depois da última palavra, pular é de graça.
        if (j < m) poe(1, i, j + 1, v + (s === 0 && i > 0 && i < n ? QUEBRA : 0), s * 3 + 2)
        if (i < n && j < m) {
          const d = distancia(A[i], B[j])
          if (d < 0.5) poe(0, i + 1, j + 1, v + d, s * 3 + 3)
        }
      }
    }
  }
  const par = new Array(n).fill(null)
  let [i, j] = [n, m]
  let s = c[0][n][m] <= c[1][n][m] ? 0 : 1 // empate: termina casando, para ficar com a última tomada
  while (i > 0 || j > 0) {
    const origem = de[s][i][j]
    const antes = Math.floor((origem - 1) / 3)
    const passo = origem - antes * 3
    if (passo === 1) i--
    else if (passo === 2) j--
    else { i--; j--; par[i] = j }
    s = antes
  }
  return par
}

// Índices ouvidos que ficam: os casados, e o que o Whisper entendeu de outro jeito no lugar de palavras do roteiro (nomes, números).
export function manter(roteiro, ouvidas) {
  const par = casar(roteiro, ouvidas)
  const ficam = new Array(roteiro.length).fill(null).map(() => [])
  let ultimoA = -1
  let ultimoB = -1
  for (let a = 0; a <= roteiro.length; a++) {
    const b = a < roteiro.length ? par[a] : ouvidas.length
    if (b == null) continue
    const faltam = a - ultimoA - 1
    const sobram = b - ultimoB - 1
    const numero = roteiro.slice(ultimoA + 1, a).some((p) => /\d/.test(p))
    if (faltam > 0 && sobram > 0 && sobram <= (numero ? faltam * 6 : faltam + 1)) {
      // Trocadas: a última tomada delas é a que está encostada na próxima palavra certa.
      for (let k = ultimoB + 1; k < b; k++) ficam[Math.min(ultimoA + 1 + (k - ultimoB - 1), a - 1)].push(k)
      for (let x = ultimoA + 1; x < a; x++) par[x] ??= -1
    }
    if (a < roteiro.length) ficam[a].push(b)
    ultimoA = a
    ultimoB = b
  }
  return { ficam, ouvida: par.map((p) => p != null) }
}

// Frases do roteiro que não foram gravadas (menos da metade das palavras ouvidas).
export function naoGravadas(roteiro, ouvida) {
  const faltam = []
  let inicio = 0
  roteiro.forEach((p, k) => {
    if (!/[.!?…]["”')\]]*$/.test(p) && k !== roteiro.length - 1) return
    const ok = ouvida.slice(inicio, k + 1).filter(Boolean).length
    if (ok * 2 < k + 1 - inicio) faltam.push(roteiro.slice(inicio, k + 1).join(' '))
    inicio = k + 1
  })
  return faltam
}

// Pedaços do áudio original (segundos) das palavras escolhidas. A pausa natural fica quando nada foi cortado no meio.
export function pedacos(indices, ouvidas, duracao) {
  const lista = []
  let anterior = -2
  for (const k of indices) {
    const w = ouvidas[k]
    const limiteAntes = k > 0 ? ouvidas[k - 1].f : 0
    const limiteDepois = k < ouvidas.length - 1 ? ouvidas[k + 1].i : duracao
    const de = Math.max(w.i - 0.08, Math.min(limiteAntes, w.i))
    const ate = Math.min(w.f + 0.15, Math.max(limiteDepois, w.f))
    const ultimo = lista.at(-1)
    if (ultimo && k === anterior + 1 && de - ultimo.ate < 0.6) ultimo.ate = ate
    else lista.push({ de, ate })
    anterior = k
  }
  return lista
}
