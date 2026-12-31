// A faixa de áudio do vertical: o corte de agora, que o Felipe pode mexer à mão. Os arquivos enviados viram uma linha do tempo só (um segundo de
// silêncio entre eles), e o corte é a mesma lista de pedaços da Gravação (pedacos.mjs), então cada frase pode vir de qualquer arquivo.
// Guardado em voz/faixa/: faixa.json (corte, tomadas e palavras), nivel.json, passado.json (desfazer) e escuta-*.flac (o som da tela).
// Tudo sai dos originais e do que o Whisper já ouviu deles: um vídeo cortado antes disto existir ganha a faixa ao abrir o ajuste.
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { criarTranca, gravarJson, lerJson, sha, trocar } from '@studio/base'
import { emendar, gravarCorte, medirNivel, prepararEscuta } from './audio.mjs'
import { cortarConjunto, herdarAjustes } from './conjunto.mjs'
import { gravarMudanca, hashDosPedacos } from './mudancas.mjs'
import { duracaoDe, situacao } from './pedacos.mjs'

const comTranca = criarTranca()
const pastaDaFaixa = (dir) => join(dir, 'faixa')
const palavrasDe = (c) => c.paragrafos.join(' ').split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)) // travessão solto não é palavra: ninguém o fala
const baseDe = (enviado, caps) => sha(`${enviado.hash}|${caps.map((c) => c.paragrafos.join('\n\n')).join('|')}`)

export const lerFaixa = (dir) => lerJson(join(pastaDaFaixa(dir), 'faixa.json'), null)
export const nivelDaFaixa = async (dir) => (await lerJson(join(pastaDaFaixa(dir), 'nivel.json'), { nivel: [] })).nivel

// ---------------------------------------------------------------- contas sobre a faixa
export const pedacosDoCapitulo = (faixa, n, pedacos = faixa.pedacos) => pedacos.filter((p) => faixa.frases[p.frase]?.cap === n)
export const hashDoCapitulo = (faixa, n) => hashDosPedacos(pedacosDoCapitulo(faixa, n))
// Capítulos cujo corte de agora não é o que está no vídeo.
export const porAplicar = (faixa, caps) => caps.filter((c) => !c.guardado || faixa.aplicado?.[c.n] !== hashDoCapitulo(faixa, c.n)).map((c) => c.n)
// Frases que ninguém gravou, fora as que o Felipe já aceitou deixar de fora.
export const faltamNaFaixa = (faixa) => situacao(faixa, faixa.pedacos).frases.filter((f) => f.estado === 'falta' && !faixa.aceitas?.includes(f.texto)).map((f) => f.texto)
// Quantos segundos de cada arquivo ficaram.
export const usadosDe = (faixa) => faixa.arquivos.map((a) => faixa.pedacos.reduce((t, p) => t + Math.max(0, Math.min(p.ate, a.desde + a.duracao) - Math.max(p.de, a.desde)), 0))

// ---------------------------------------------------------------- montar
// arquivos e ouvidos: os originais, na ordem da lista, e o que o Whisper ouviu de cada um. Se nada mudou, devolve a que existe, com os ajustes.
export const garantirFaixa = (dir, enviado, caps, arquivos, ouvir) => comTranca(dir, async () => {
  const pasta = pastaDaFaixa(dir)
  const base = baseDe(enviado, caps)
  const velha = await lerFaixa(dir)
  if (velha?.base === base) return velha
  const ouvidos = await ouvir()
  if (!ouvidos.some((o) => o.palavras.length)) throw new Error(arquivos.length > 1 ? 'Não ouvi nenhuma fala nesses áudios.' : 'Não ouvi nenhuma fala nesse áudio.')
  const niveis = await Promise.all(arquivos.map((a) => medirNivel(join(dir, a.arquivo))))
  // O capítulo sempre termina uma frase, para nenhuma ficar metade em cada um.
  const doCapitulo = caps.map((c) => { const p = palavrasDe(c); return /[.!?…]["”')\]]*$/.test(p.at(-1)) ? p : [...p.slice(0, -1), `${p.at(-1)}.`] })
  // O título do capítulo pode não ter sido falado: não é frase para regravar.
  const titulos = new Set(caps.map((c) => `${c.titulo}.`))
  const r = cortarConjunto(doCapitulo.flat(), ouvidos.map((o, n) => ({ ...o, ...niveis[n] })), titulos)
  let fim = 0
  const fins = doCapitulo.map((p) => (fim += p.length))
  const faixa = {
    base, revisao: (velha?.revisao ?? 0) + 1, ordem: r.ordem, duracao: r.duracao, limiar: r.limiar, ouvidas: r.ouvidas,
    arquivos: r.ordem.map((n) => ({ hash: arquivos[n].hash, nome: arquivos[n].nome, arquivo: arquivos[n].arquivo, desde: r.inicios[n], duracao: ouvidos[n].duracao })),
    frases: r.frases.map((f) => ({ ...f, cap: caps[fins.findIndex((x) => f.a < x)].n, ...(titulos.has(f.texto) && { dispensada: true }) })),
    automatico: r.pedacos, pedacos: r.pedacos, aceitas: velha?.aceitas ?? [], aplicado: {},
  }
  if (velha) faixa.pedacos = herdarAjustes(velha, faixa)
  // Vídeo cortado antes de a faixa existir: se o corte dá no mesmo tamanho, é ele que está no vídeo.
  else for (const c of caps) if (c.guardado && Math.abs(duracaoDe(pedacosDoCapitulo(faixa, c.n)) - c.guardado.duracao) < 0.08) faixa.aplicado[c.n] = hashDoCapitulo(faixa, c.n)
  await mkdir(pasta, { recursive: true })
  await gravarJson(join(pasta, 'nivel.json'), { nivel: r.nivel ?? [] })
  await gravarJson(join(pasta, 'passado.json'), [])
  await gravarJson(join(pasta, 'faixa.json'), faixa)
  return faixa
})

// Os arquivos emendados num só, enquanto `usar` precisa dele. Os originais não mudam.
async function comEmendados(dir, faixa, usar) {
  const junto = join(dir, `.juntos-${randomUUID().slice(0, 8)}.flac`)
  try {
    await emendar(faixa.arquivos.map((a) => join(dir, a.arquivo)), junto)
    return await usar(junto)
  } finally {
    await rm(junto, { force: true })
  }
}

// O som que a tela toca com os cortes na hora. Feito na primeira vez que o ajuste é aberto.
export const arquivoDaEscuta = (dir, base) => { const a = join(pastaDaFaixa(dir), `escuta-${base}.flac`); return existsSync(a) ? a : null }
export const garantirEscuta = (dir, faixa) => comTranca(`${dir}|escuta`, async () => {
  if (arquivoDaEscuta(dir, faixa.base)) return
  const pasta = pastaDaFaixa(dir)
  const nome = `escuta-${faixa.base}.flac`
  await comEmendados(dir, faixa, (junto) => prepararEscuta(junto, join(pasta, `.${nome}`), faixa.duracao))
  await trocar(join(pasta, `.${nome}`), join(pasta, nome))
  for (const a of await readdir(pasta)) if (/^\.?escuta-/.test(a) && a !== nome) await rm(join(pasta, a), { force: true }).catch(() => {})
})

// ---------------------------------------------------------------- mexer e aplicar
export const mudarFaixa = (dir, mudar) => comTranca(dir, () => gravarMudanca(pastaDaFaixa(dir), 'faixa.json', mudar))

// Um .flac por capítulo pedido. `destinoDe(n, hash do corte)` diz onde. Devolve [{ n, corte, duracao }].
export const gravarCapitulos = (dir, faixa, ns, destinoDe) => comEmendados(dir, faixa, async (junto) => {
  const feitos = []
  for (const n of ns) {
    const corte = hashDoCapitulo(faixa, n)
    const destino = destinoDe(n, corte)
    const provisorio = destino.replace(/([^\\/]+)$/, '.$1')
    const duracao = await gravarCorte(junto, pedacosDoCapitulo(faixa, n), provisorio)
    await trocar(provisorio, destino)
    feitos.push({ n, corte, duracao })
  }
  return feitos
})

// Estes cortes são os que estão no vídeo.
export const marcarAplicado = (dir, base, feitos, aceitas) => comTranca(dir, async () => {
  const faixa = await lerFaixa(dir)
  if (faixa?.base !== base) return
  await gravarJson(join(pastaDaFaixa(dir), 'faixa.json'), { ...faixa, aplicado: { ...faixa.aplicado, ...Object.fromEntries(feitos.map((f) => [f.n, f.corte])) }, ...(aceitas && { aceitas }) })
})
