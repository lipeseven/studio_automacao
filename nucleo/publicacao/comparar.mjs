// O que mudou entre a montagem que o Diretor entregou e a que o Felipe aprovou, sem Claude: só dados.
// Tempo é comparado pela palavra a que está preso (âncora), não pelos segundos: trocar a voz não é uma alteração dele.
import { ehTempo } from '@studio/edicao/ancoras'

const mesmaAncora = (a, b) => JSON.stringify(a) === JSON.stringify(b) || (a?.w !== undefined && a?.w === b?.w && Math.abs(a.r - b.r) < 0.15)
const naPalavra = (a, palavras) => (a === 'capitulo' ? 'fim do capítulo' : a?.w === undefined ? '?' : `"${palavras[a.w] ?? a.w}"${a.r > 0.15 ? ' (depois do começo dela)' : ''}`)
const curto = (v) => { const t = typeof v === 'string' ? v : JSON.stringify(v) ?? 'nada'; return t.length > 220 ? `${t.slice(0, 220)}…` : t }

export function compararLinhas(entregue, aprovada, palavras = []) {
  const mudancas = []
  const antes = new Map((entregue?.cenas ?? []).map((c) => [c.id, c]))
  const depois = new Map((aprovada?.cenas ?? []).map((c) => [c.id, c]))
  const falaDe = (c) => (Array.isArray(c.palavras) ? palavras.slice(c.palavras[0], c.palavras[1] + 1).join(' ') : '')
  for (const [id, a] of antes) {
    const fala = falaDe(a)
    const d = depois.get(id)
    if (!d) { mudancas.push({ cena: id, fala, mudou: [`cena com a peça "${a.peca}" foi retirada`] }); continue }
    const mudou = []
    if (a.peca !== d.peca) mudou.push(`peça: de "${a.peca}" para "${d.peca}"`)
    if ((a.camada ?? 0) !== (d.camada ?? 0)) mudou.push(`camada: de ${a.camada ?? 0} para ${d.camada ?? 0}`)
    const aa = entregue.ancoras?.[id]
    const ad = aprovada.ancoras?.[id]
    if (aa && ad) for (const lado of ['inicio', 'fim']) if (!mesmaAncora(aa[lado], ad[lado])) mudou.push(`${lado === 'inicio' ? 'começo' : 'fim'} da cena: de ${naPalavra(aa[lado], palavras)} para ${naPalavra(ad[lado], palavras)}`)
    // Peça trocada tem outros campos: a lista campo a campo não diria nada.
    if (a.peca === d.peca) for (const k of new Set([...Object.keys(a.props ?? {}), ...Object.keys(d.props ?? {})])) {
      const [va, vd] = [a.props?.[k], d.props?.[k]]
      if (JSON.stringify(va) === JSON.stringify(vd)) continue
      const tempo = ehTempo(k, vd ?? va)
      const [ta, td] = [aa?.props?.[k], ad?.props?.[k]]
      if (tempo && ta && td) {
        const lista = (x) => (Array.isArray(x) ? x : [x])
        const igual = lista(ta).length === lista(td).length && lista(ta).every((x, i) => mesmaAncora(x, lista(td)[i]))
        if (!igual) mudou.push(`${k}: de ${lista(ta).map((x) => naPalavra(x, palavras)).join(', ')} para ${lista(td).map((x) => naPalavra(x, palavras)).join(', ')}`)
      } else mudou.push(`${k}: de ${curto(va)} para ${curto(vd)}`)
    }
    if (mudou.length) mudancas.push({ cena: id, fala, peca: d.peca, mudou })
  }
  for (const [id, d] of depois) if (!antes.has(id)) mudancas.push({ cena: id, fala: falaDe(d), mudou: [`cena nova com a peça "${d.peca}"`] })
  if (JSON.stringify(entregue?.entrada ?? null) !== JSON.stringify(aprovada?.entrada ?? null)) mudancas.push({ cena: 'entrada do capítulo', fala: '', mudou: [`de ${curto(entregue?.entrada ?? null)} para ${curto(aprovada?.entrada ?? null)}`] })
  return mudancas
}

// Parágrafos que saíram e que entraram entre dois textos.
export function compararTextos(antes, depois) {
  const partes = (t) => String(t ?? '').replaceAll('\r\n', '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const [a, d] = [partes(antes), partes(depois)]
  return { saiu: a.filter((p) => !d.includes(p)), entrou: d.filter((p) => !a.includes(p)) }
}
