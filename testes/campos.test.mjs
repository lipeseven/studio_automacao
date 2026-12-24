import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { camposDaPeca } from '../nucleo/edicao/campos.mjs'

test('campos de peça que usa atalhos vindos de outra pasta são lidos', async () => {
  const raiz = await mkdtemp(join(tmpdir(), 'campos-'))
  try {
    await mkdir(join(raiz, 'base'))
    await mkdir(join(raiz, 'peca'))
    await writeFile(join(raiz, 'base', 'base.tsx'), `import React from 'react'
import { Img } from 'remotion'
export const img = (rotulo: string) => ({ tipo: 'imagem' as const, rotulo, padrao: '' })
export const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
export const Arte = () => <Img src="x" />
`)
    await writeFile(join(raiz, 'peca', 'peca.tsx'), `import { Arte, img, txt } from '../base/base'
export const meta = { campos: { imagem: img('Arte'), legenda: txt('Legenda') } }
export const Peca = () => <Arte />
`)
    const campos = await camposDaPeca(join(raiz, 'peca', 'peca.tsx'))
    assert.equal(campos.imagem.tipo, 'imagem')
    assert.equal(campos.imagem.rotulo, 'Arte')
    assert.equal(campos.legenda.rotulo, 'Legenda')
  } finally {
    await rm(raiz, { recursive: true, force: true })
  }
})
