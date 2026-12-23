// Capítulo cujo texto mudou: os trechos cuja narração continua igual são mantidos (com tudo que foi escolhido neles),
// só com os tempos da fala nova; o Diretor lê apenas as frases que sobraram.
const limpa = (p) => String(p).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

export function reaproveitarTrechos(antigos, palavras, frasesNovas) {
  const novas = palavras.map((w) => limpa(w.p))
  let mantidos = []
  let cursor = 0
  for (const t of antigos) {
    if (t.situacao === 'capa') continue
    const alvo = String(t.texto).split(/\s+/).filter(Boolean).map(limpa)
    for (let a = cursor; alvo.length && a + alvo.length <= novas.length; a++) {
      if (!alvo.every((p, k) => novas[a + k] === p)) continue
      const b = a + alvo.length - 1
      mantidos.push({ ...t, a, b, inicio: palavras[a].i, fim: palavras[b].f, texto: palavras.slice(a, b + 1).map((w) => w.p).join(' ') })
      cursor = b + 1
      break
    }
  }
  // Frase só em parte coberta volta inteira ao Diretor (e solta os trechos que a tocavam), até tudo fechar em frases inteiras.
  const coberta = (k) => mantidos.some((t) => k >= t.a && k <= t.b)
  const situacao = (f) => {
    let n = 0
    for (let k = f.a; k <= f.b; k++) if (coberta(k)) n++
    return n === 0 ? 'nova' : n === f.b - f.a + 1 ? 'pronta' : 'parcial'
  }
  for (let parcial; (parcial = frasesNovas.find((f) => situacao(f) === 'parcial'));) mantidos = mantidos.filter((t) => t.b < parcial.a || t.a > parcial.b)
  const buracos = []
  let aberto = null
  for (const f of frasesNovas) {
    if (situacao(f) === 'pronta') { aberto = null; continue }
    if (!aberto) buracos.push((aberto = []))
    aberto.push(f)
  }
  return { mantidos, buracos }
}

// Junta os mantidos com os novos. Os mantidos guardam o id (a montagem se prende a ele); os novos recebem números livres.
export function juntarTrechos(mantidos, novos) {
  let n = Math.max(0, ...mantidos.map((t) => Number(/^t(\d+)$/.exec(t.id)?.[1] ?? 0)))
  return [...mantidos, ...novos.map((t) => ({ ...t, id: `t${++n}` }))].sort((x, y) => x.a - y.a)
}
