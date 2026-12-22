// Utilidades sem assunto que vários módulos do núcleo usam: JSON em disco, tranca por chave, hash e texto sem acento.
import { createHash } from 'node:crypto'
import { copyFile, readFile, rename, rm, writeFile } from 'node:fs/promises'

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms))

// No Windows a troca do arquivo falha se ele estiver sendo lido bem na hora: tenta de novo.
export async function trocar(de, para, tentativa = 1) {
  try {
    await rename(de, para)
  } catch (e) {
    if (tentativa > 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e
    await esperar(40 * tentativa)
    await trocar(de, para, tentativa + 1)
  }
}

// Arquivo que não existe devolve o padrão. Arquivo estragado também (nada trava), mas uma cópia fica em <arquivo>.estragado
// antes que alguém grave por cima.
export async function lerJson(arquivo, padrao) {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return JSON.parse(await readFile(arquivo, 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return padrao
      if (tentativa < 4) { await esperar(40 * tentativa); continue }
      console.error(`${arquivo}: ${e.message}`)
      if (e instanceof SyntaxError) await copyFile(arquivo, `${arquivo}.estragado`).catch(() => {})
      return padrao
    }
  }
}

// Grava ao lado e troca: quem lê nunca vê o arquivo pela metade, nem se a Oficina fechar no meio.
let gravacoes = 0
export async function gravarJson(arquivo, dados) {
  const novo = `${arquivo}.${process.pid}-${++gravacoes}.novo`
  try {
    await writeFile(novo, JSON.stringify(dados, null, 2) + '\n')
    await trocar(novo, arquivo)
  } catch (e) {
    await rm(novo, { force: true })
    throw e
  }
}

// Uma tarefa por vez em cada chave. Cada módulo cria a sua.
export function criarTranca() {
  const trancas = new Map()
  return (chave, tarefa) => {
    const vez = (trancas.get(chave) ?? Promise.resolve()).then(tarefa)
    trancas.set(chave, vez.catch(() => {}))
    return vez
  }
}

export const sha = (t) => createHash('sha1').update(t).digest('hex').slice(0, 16)
export const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
