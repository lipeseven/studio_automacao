// Prende o texto do roteiro ao áudio: o que o Whisper ouviu é alinhado, palavra a palavra, ao que está escrito.
// O roteiro manda: as palavras do resultado são as do roteiro; só os tempos vêm do áudio.
export const normalizar = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export function distancia(a, b) {
  if (a === b) return 0
  if (!a || !b) return 1
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) m[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return m[a.length][b.length] / Math.max(a.length, b.length)
}

// palavras: texto do roteiro (strings). ouvidas: [{p, i, f}] do Whisper. Devolve [{ p, i, f, ok }] do tamanho de `palavras`.
export function alinhar(palavras, ouvidas, duracao) {
  const A = palavras.map(normalizar)
  const B = ouvidas.map((o) => normalizar(o.p))
  const n = A.length
  const m = B.length
  const custo = Array.from({ length: n + 1 }, () => new Float32Array(m + 1))
  for (let i = 1; i <= n; i++) custo[i][0] = i * 0.8
  for (let j = 1; j <= m; j++) custo[0][j] = j * 0.8
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const d = distancia(A[i - 1], B[j - 1])
      custo[i][j] = Math.min(custo[i - 1][j - 1] + (d < 0.5 ? d : 1.4), custo[i - 1][j] + 0.8, custo[i][j - 1] + 0.8)
    }
  }
  const par = new Array(n).fill(null)
  let i = n
  let j = m
  while (i > 0 && j > 0) {
    const d = distancia(A[i - 1], B[j - 1])
    if (d < 0.5 && Math.abs(custo[i][j] - (custo[i - 1][j - 1] + d)) < 1e-4) { par[i - 1] = j - 1; i--; j-- }
    else if (Math.abs(custo[i][j] - (custo[i - 1][j] + 0.8)) < 1e-4) i--
    else if (Math.abs(custo[i][j] - (custo[i][j - 1] + 0.8)) < 1e-4) j--
    else { i--; j-- }
  }
  const saida = palavras.map((p, k) => ({ p, i: par[k] == null ? null : ouvidas[par[k]].i, f: par[k] == null ? null : ouvidas[par[k]].f, ok: par[k] != null }))
  // Palavra que o Whisper não ouviu: reparte o intervalo entre as vizinhas que ele ouviu.
  for (let k = 0; k < n; k++) {
    if (saida[k].ok) continue
    let a = k - 1
    while (a >= 0 && !saida[a].ok) a--
    let b = k + 1
    while (b < n && !saida[b].ok) b++
    const ini = a >= 0 ? saida[a].f : 0
    const fim = b < n ? saida[b].i : duracao
    const faltam = b - a - 1
    const passo = Math.max(fim - ini, 0) / faltam
    for (let x = a + 1; x < b; x++) {
      saida[x].i = Math.round((ini + passo * (x - a - 1)) * 1000) / 1000
      saida[x].f = Math.round((ini + passo * (x - a)) * 1000) / 1000
    }
    k = b - 1
  }
  return saida
}

// Frases do capítulo: cada uma com a faixa de palavras e os tempos.
export function frases(palavras) {
  const lista = []
  let inicio = 0
  palavras.forEach((w, k) => {
    if (/[.!?…]["”')\]]*$/.test(w.p) || k === palavras.length - 1) {
      lista.push({ a: inicio, b: k, inicio: palavras[inicio].i, fim: w.f, texto: palavras.slice(inicio, k + 1).map((x) => x.p).join(' ') })
      inicio = k + 1
    }
  })
  return lista
}
