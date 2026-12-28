// Ressincronização: a montagem passa da voz antiga para a gravada pelo Felipe, sem o Claude. Aqui fica o que muda nos arquivos da edição de um
// capítulo; a ordem do passo inteiro está em index.mjs (ressincronizar).
import { ancorar, reancorar } from './ancoras.mjs'

// Cenas guardadas para o Desfazer (como estavam antes de uma edição ainda sem render): também passam para os tempos novos.
// `voz` marca as que já passaram: se a Oficina cair no meio, refazer não as desloca duas vezes.
export function levarAlteracoes(lista, cap, voz, velhas, duracaoVelha, palavras, duracao) {
  const levar = (cena) => (cena?.id && Number.isFinite(cena.inicio) ? reancorar(ancorar({ duracao: duracaoVelha, cenas: [structuredClone(cena)] }, velhas), palavras, duracao).cenas[0] : cena)
  return lista.map((a) => (a.cap === cap && a.tipo === 'cena' && a.voz !== voz ? { ...a, voz, antes: levar(a.antes), ...(a.vizinhas && { vizinhas: a.vizinhas.map(levar) }) } : a))
}

// Os trechos da direção estão presos às palavras (a..b): só os segundos mudam. Devolve null se o texto não é mais o da montagem.
export function levarTrechos(takes, palavras) {
  const texto = (t) => palavras.slice(t.a, t.b + 1).map((w) => w.p).join(' ')
  if (!takes.every((t) => Number.isInteger(t.a) && palavras[t.b] && texto(t) === t.texto)) return null
  return takes.map((t) => ({ ...t, inicio: palavras[t.a].i, fim: palavras[t.b].f }))
}
