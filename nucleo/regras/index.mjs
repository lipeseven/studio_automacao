// Regras aprendidas: proposta, aprovação e reprovação. Cada canal (e formato) tem as suas.
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { ErroDeCanal, ler, PASTA_CANAIS } from '@studio/canais'

const CABECALHO = '# Regras aprendidas\n\nSó entram aqui as regras que o Felipe aprovou.\n'

async function caminhos(id, formato, pasta) {
  // id vem da URL: só um canal válido que tenha esse formato.
  const canal = /^[a-z0-9-]+$/.test(id) ? await ler(id, pasta) : null
  if (!canal || canal.erro || !canal.formatos.includes(formato)) throw new ErroDeCanal('Canal ou formato desconhecido.')
  const separado = canal.formatos.length > 1
  return {
    aprovadas: join(pasta, id, separado ? formato : '', 'regras.md'),
    fila: join(pasta, id, 'dados', 'regras', `${formato}.json`),
  }
}

const texto = (caminho, padrao) =>
  readFile(caminho, 'utf8').catch((e) => {
    if (e.code === 'ENOENT') return padrao
    throw e
  })

async function gravar(caminho, conteudo) {
  await mkdir(dirname(caminho), { recursive: true })
  await writeFile(`${caminho}.tmp`, conteudo)
  await rename(`${caminho}.tmp`, caminho)
}

const lerFila = async (caminho) => ({ pendentes: [], reprovadas: [], ...JSON.parse(await texto(caminho, '{}')) })
const itensDe = (md) => md.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim())
const umaLinha = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

// Uma alteração por vez: dois cliques seguidos não se atropelam.
let vez = Promise.resolve()
function emFila(acao) {
  const resultado = vez.then(acao)
  vez = resultado.catch(() => {})
  return resultado
}

export async function listarRegras(id, formato, pasta = PASTA_CANAIS) {
  const c = await caminhos(id, formato, pasta)
  return {
    pendentes: (await lerFila(c.fila)).pendentes,
    aprovadas: itensDe(await texto(c.aprovadas, '')),
  }
}

// Usado pelo aprendizado. O que já foi reprovado, aprovado ou está esperando não volta.
export function propor(id, formato, { regra, motivo }, pasta = PASTA_CANAIS) {
  return emFila(async () => {
    const c = await caminhos(id, formato, pasta)
    const fila = await lerFila(c.fila)
    const nova = umaLinha(regra)
    const conhecidas = [...fila.reprovadas, ...fila.pendentes.map((p) => p.regra), ...itensDe(await texto(c.aprovadas, ''))]
    if (!nova || conhecidas.some((r) => r.toLowerCase() === nova.toLowerCase())) return false
    fila.pendentes.push({ id: randomUUID(), regra: nova, motivo: umaLinha(motivo) })
    await gravar(c.fila, JSON.stringify(fila, null, 2) + '\n')
    return true
  })
}

export function decidir(id, formato, idRegra, aprovar, pasta = PASTA_CANAIS) {
  return emFila(async () => {
    const c = await caminhos(id, formato, pasta)
    const fila = await lerFila(c.fila)
    const alvo = fila.pendentes.find((p) => p.id === idRegra)
    if (!alvo) throw new ErroDeCanal('Essa regra não está mais esperando.')
    fila.pendentes = fila.pendentes.filter((p) => p !== alvo)
    if (aprovar) {
      const atual = await texto(c.aprovadas, CABECALHO)
      const separa = itensDe(atual).length ? '' : '\n'
      await gravar(c.aprovadas, `${atual.trimEnd()}\n${separa}- ${alvo.regra}\n`)
    } else {
      fila.reprovadas.push(alvo.regra)
    }
    await gravar(c.fila, JSON.stringify(fila, null, 2) + '\n')
  })
}

// Edição à mão. A regra é identificada pelo texto; `de` nulo cria, `para` nulo remove.
function alterar(id, formato, de, para, pasta) {
  return emFila(async () => {
    const c = await caminhos(id, formato, pasta)
    const nova = para === null ? null : umaLinha(para)
    if (nova === '') throw new ErroDeCanal('Escreva a regra.')
    if (nova?.length > 500) throw new ErroDeCanal('Regra longa demais (máximo 500).')
    const linhas = (await texto(c.aprovadas, CABECALHO)).replace(/\r\n/g, '\n').trimEnd().split('\n')
    const onde = de === null ? -1 : linhas.findIndex((l) => l.startsWith('- ') && l.slice(2).trim() === de)
    if (de !== null && onde < 0) throw new ErroDeCanal('Essa regra mudou. Recarregue a tela.')
    const igual = (r) => r.toLowerCase() === nova.toLowerCase()
    if (nova !== null && itensDe(linhas.join('\n')).some((r) => r !== de && igual(r))) {
      throw new ErroDeCanal('Essa regra já existe.')
    }

    if (nova === null) linhas.splice(onde, 1)
    else if (onde >= 0) linhas[onde] = `- ${nova}`
    else {
      if (!itensDe(linhas.join('\n')).length) linhas.push('')
      linhas.push(`- ${nova}`)
    }
    await gravar(c.aprovadas, linhas.join('\n').trimEnd() + '\n')

    // O que o Felipe tirou o aprendizado não propõe de novo; o que ele escreveu deixa de estar vetado.
    const fila = await lerFila(c.fila)
    if (de !== null && de.toLowerCase() !== nova?.toLowerCase()) fila.reprovadas.push(de)
    if (nova !== null) {
      fila.reprovadas = fila.reprovadas.filter((r) => !igual(r))
      fila.pendentes = fila.pendentes.filter((p) => !igual(p.regra))
    }
    await gravar(c.fila, JSON.stringify(fila, null, 2) + '\n')
  })
}

export const adicionar = (id, formato, regra, pasta = PASTA_CANAIS) => alterar(id, formato, null, regra ?? '', pasta)
export const editar = (id, formato, de, para, pasta = PASTA_CANAIS) => alterar(id, formato, String(de), para ?? '', pasta)
export const remover = (id, formato, regra, pasta = PASTA_CANAIS) => alterar(id, formato, String(regra), null, pasta)
