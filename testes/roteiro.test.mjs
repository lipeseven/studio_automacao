// "Altere com Claude" em pasta temporária, com um Claude falso.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { alterarRoteiro, verRoteiro } from '@studio/roteiro'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-roteiro-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const canal = join(pasta, 'x')
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
mkdirSync(canal, { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')

const P1 = 'Primeiro parágrafo do roteiro, com tamanho suficiente para passar do mínimo exigido pela conferência de fatos. '.repeat(2).trim()
const P2 = 'Segundo parágrafo do roteiro, que o pedido manda cortar para o vídeo ficar mais curto.'
const alvo = ['x', 'horizontal', 'v']

function criar() {
  const dir = join(canal, 'dados/videos/v/roteiro')
  mkdirSync(dir, { recursive: true })
  json(join(dir, '../video.json'), { titulo: 'V', formato: 'horizontal', criado: '2026-01-01', atual: 0, alcancado: 0 })
  writeFileSync(join(dir, 'roteiro.md'), `${P1}\n\n${P2}\n`)
  writeFileSync(join(dir, 'original.md'), `${P1}\n\n${P2}\n`)
  json(join(dir, 'estado.json'), { etapa: 'aprovado' })
  // P1 já conferido: a conferência depois da alteração não chama o Claude.
  json(join(dir, 'conferidos.json'), { [createHash('sha1').update(P1.replace(/\s+/g, ' ')).digest('hex').slice(0, 16)]: [] })
  return dir
}
async function esperar(pronto) {
  for (let n = 0; n < 200; n++) {
    const r = await verRoteiro(...alvo, pasta)
    if (pronto(r)) return r
    await new Promise((ok) => setTimeout(ok, 25))
  }
  throw new Error('não terminou')
}

test('alterar o roteiro: falha não perde nada; sucesso vira versão nova e desfaz a aprovação', async () => {
  const dir = criar()
  const semMudar = async () => writeFileSync(join(dir, 'gerado.md'), `${P1}\n\n${P2}\n`)
  await alterarRoteiro(...alvo, 'encurte o vídeo', pasta, { pedir: semMudar })
  const falhou = await esperar((r) => r.etapa !== 'alterando')
  assert.equal(falhou.etapa, 'aprovado')
  assert.equal(falhou.erroEm, 'alterar')

  const cortar = async () => writeFileSync(join(dir, 'gerado.md'), `${P1}\n`)
  await alterarRoteiro(...alvo, 'encurte o vídeo', pasta, { pedir: cortar })
  const fim = await esperar((r) => r.etapa === 'conferido')
  assert.equal(readFileSync(join(dir, 'roteiro.md'), 'utf8'), `${P1}\n`)
  assert.equal(fim.versao, 2)
  assert.ok(fim.ultimaAlteracao.depois < fim.ultimaAlteracao.antes)
})
