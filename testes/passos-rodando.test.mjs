import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { PASSOS } from '../nucleo/videos/passos.mjs'

// Marca num passo que não existe some do card: ele volta a dizer "aguardando você" com o trabalho rodando.
test('todo trabalho marcado como rodando aponta um passo da esteira', async () => {
  const raiz = fileURLToPath(new URL('../nucleo/', import.meta.url))
  const passos = new Set(PASSOS.map((p) => p.id))
  const arquivos = (await readdir(raiz, { recursive: true })).filter((a) => a.endsWith('.mjs') && !a.includes('node_modules'))
  for (const arquivo of arquivos) {
    const texto = await readFile(join(raiz, arquivo), 'utf8')
    for (const [, passo] of texto.matchAll(/marcarRodando\(\w+, \w+, '([\w-]+)'/g)) assert.ok(passos.has(passo), `${arquivo}: passo "${passo}" não existe`)
  }
})
