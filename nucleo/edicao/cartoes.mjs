// Os cartões do storyboard (cena + trechos da direção) e a cor de cada um. A tela e a trava da aprovação usam a mesma conta.
const MIDIA = /^(img|vid)\/([0-9a-f]{12})\.(jpg|png|gif|mp4)$/

// Cena do rascunho + trechos da direção que cobrem o mesmo tempo, numa linha só.
const PECAS_DE_MIDIA = new Set(['imagem', 'video', 'sem-imagem'])
// Imagens e vídeos que a cena de fato mostra: [campo, id do item].
export const midiasDaCena = (x) => Object.entries(x.props ?? {}).map(([k, v]) => [k, typeof v === 'string' && MIDIA.exec(v)?.[2]]).filter(([, id]) => id)

// `alteracoes` diz o que foi trocado numa fala e ainda não entrou na cena (entra no próximo render).
// O número da cena que o Felipe vê e cita ("cena 12"): contado no vídeo inteiro, capítulo a capítulo, pela hora em que começa.
// Juntar ou separar cenas renumera as seguintes. Chave: `${capítulo (de 0)}-${id da cena}`.
export const numerarCenas = (capitulos) => new Map([...capitulos].sort((a, b) => a.n - b.n)
  .flatMap((c) => [...c.cenas].sort((a, b) => a.inicio - b.inicio).map((x) => `${c.n}-${x.id}`))
  .map((chave, i) => [chave, i + 1]))

export function juntar(cenas, takes, comMidia, alteracoes, cap) {
  const lista = [...cenas].sort((a, b) => a.inicio - b.inicio)
  const sobra = (x, t) => Math.min(x.fim, t.fim) - Math.max(x.inicio, t.inicio)
  const maior = (opcoes, medir) => opcoes.reduce((a, b) => (a && medir(a) >= medir(b) ? a : b), null)
  const usa = (x, item) => !!item && Object.values(x.props ?? {}).some((v) => typeof v === 'string' && MIDIA.exec(v)?.[2] === item)
  // Cada fala fica numa cena só: a que mostra a imagem dela ou, se nenhuma mostra, a que mais a cobre. A sobra de uma fala na cena vizinha não repete o bloco lá.
  const dona = new Map(takes.map((t) => {
    const perto = lista.filter((x) => sobra(x, t) > 0.01)
    const comImagem = perto.filter((x) => usa(x, t.item))
    return [t.id, maior(comImagem.length ? comImagem : perto, (x) => sobra(x, t))]
  }))
  return lista.map((x) => {
    const perto = takes.filter((t) => sobra(x, t) > 0.01)
    const proprias = perto.filter((t) => dona.get(t.id) === x)
    // cena sem fala própria (uma fala longa dividida em duas cenas) mostra a que mais a cobre
    const escolhidas = proprias.length ? proprias : perto.length ? [maior(perto, (t) => sobra(x, t))] : []
    const cobre = [...escolhidas].sort((a, b) => a.inicio - b.inicio)
    const semMidia = Array.isArray(comMidia) && !PECAS_DE_MIDIA.has(x.peca) && !comMidia.includes(x.peca) // peça sem campo de mídia: não há imagem a achar
    // A cena já usa uma imagem (ex.: o Claude pôs uma do acervo ao refazer a cena) mas a direção ficou sem item: a imagem da cena vale, não é "não achei".
    const itemDaCena = Object.values(x.props ?? {}).map((v) => typeof v === 'string' && MIDIA.exec(v)).find(Boolean)?.[2] ?? null
    const p0 = maior(cobre, (t) => sobra(x, t))
    const midiaDaCena = !semMidia && !!itemDaCena && !!p0 && !p0.item && p0.situacao === 'nao_encontrado' && !p0.manual ? itemDaCena : null
    // Cena com imagens próprias (ex.: refeita pelo Claude): não mostra a escolha da direção, então o que vale é o que está nela.
    const usadas = midiasDaCena(x).map(([, id]) => id)
    const comVideo = Object.values(x.props ?? {}).some((v) => typeof v === 'string' && MIDIA.test(v) && v.startsWith('vid'))
    const aguarda = (t) => alteracoes?.some((a) => a.id === `trecho:${cap}:${t.id}`)
    const propria = !semMidia && usadas.length > 0 && cobre.some((t) => t.item && !usadas.includes(t.item) && !aguarda(t))
    // `real` é o estado de agora; `situ` é a cor do cartão, que fica como estava até o Felipe clicar em Confirmar.
    const real = semMidia || midiaDaCena || propria ? 'validado' : (p0?.situacao ?? null)
    // Única exceção: imagem nova da internet, na cena e ainda não vista por ele, deixa o cartão laranja.
    const daInternet = !semMidia && !propria && !midiaDaCena && p0?.situacao === 'nao_validado' && !!p0.item && !!p0.fonte
    return { cena: x, takes: cobre, principal: p0, semMidia, midiaDaCena, propria, faltaVideo: !semMidia && !comVideo && cobre.some((t) => t.recebeuFoto), real, situ: daInternet ? 'nao_validado' : (p0?.cor ?? real) }
  })
}

// Cartão que ainda espera o Confirmar. Cartão verde nunca tem botão nem segura a aprovação.
export const pendente = (p) => !!p.situ && p.situ !== 'validado'
