// Briefing de produção: roteiro que chega num .txt com seções numeradas entre linhas de "====".
// Só a seção "ROTEIRO (TEXTO FALADO)" é falada; o resto orienta quem dirige e confere. Seção é achada pelo NOME, não pelo número.
const CHAVES = [
  ['roteiro', /^ROTEIRO\b/], ['feito', /^O QUE FOI FEITO/], ['decidir', /^PONTOS DO ROTEIRO/], ['fatos', /^FATOS DO V/], ['evitar', /^EVITAR/],
  ['fontes', /^FONTES/], ['destaques', /^DESTAQUES POR TRECHO/], ['pausas', /^CL[IÍ]MAX/], ['estilo', /^ESTILO DESTE/], ['ensinou', /^O QUE ESTE V/], ['modelos', /^MODELOS A CRIAR/],
]
const REGUA = /^\s*={8,}\s*$/

// Devolve null quando o texto não é um briefing (roteiro comum segue como está).
export function lerBriefing(texto) {
  const linhas = String(texto ?? '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n')
  const secoes = {}
  let atual = null
  for (let i = 0; i < linhas.length; i++) {
    // título de seção: "N. NOME" entre duas réguas
    const titulo = REGUA.test(linhas[i]) && REGUA.test(linhas[i + 2] ?? '') && /^\s*\d+\.\s+(.+)$/.exec(linhas[i + 1] ?? '')
    if (titulo) {
      atual = CHAVES.find(([, re]) => re.test(titulo[1].trim().toUpperCase()))?.[0] ?? `outra${i}`
      secoes[atual] = []
      i += 2
    } else if (atual && !REGUA.test(linhas[i]) && !/^\s*FIM DO BRIEFING\s*$/.test(linhas[i])) secoes[atual].push(linhas[i])
  }
  for (const k of Object.keys(secoes)) secoes[k] = secoes[k].join('\n').trim()
  if (!secoes.roteiro) return null
  const campo = (nome) => linhas.map((l) => new RegExp(`^\\s*${nome}:\\s*(.+)$`, 'i').exec(l)?.[1]?.trim()).find(Boolean) ?? ''
  return { titulo: campo('TÍTULO') || campo('TEMA'), duracao: campo('DURAÇÃO-ALVO'), ...secoes }
}

// O que o Diretor precisa saber além do que é falado.
export function orientacaoDoBriefing(briefing) {
  const b = typeof briefing === 'string' ? lerBriefing(briefing) : briefing
  if (!b) return ''
  return [['Destaques por trecho (o que mostrar em cada fala)', b.destaques], ['Estilo deste vídeo', b.estilo], ['Evitar', b.evitar]]
    .filter(([, t]) => t).map(([n, t]) => `### ${n}\n${t}`).join('\n\n')
}
