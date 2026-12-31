// Correção pedida no chat: vale para o vídeo inteiro, não muda peça da biblioteca e dá para desfazer. Pasta temporária, sem Claude.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { corrigirVideo, desfazerCorrecaoDoChat } from '@studio/edicao'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-chat-'))
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5 }))
const grava = (arq, d) => { mkdirSync(join(arq, '..'), { recursive: true }); writeFileSync(arq, typeof d === 'string' ? d : JSON.stringify(d)) }
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'))
grava(join(pasta, 'x', 'canal.toml'), 'nome="X"\nformatos=["horizontal"]\nfps=60\n')
const video = join(pasta, 'x', 'dados', 'videos', 'v')
grava(join(video, 'video.json'), { id: 'v', titulo: 'V', formato: 'horizontal', atual: 2 })
grava(join(video, 'direcao', 'direcao.json'), { capitulos: [0, 1].map((n) => ({ n, titulo: `Cap ${n + 1}`, duracao: 5, takes: [] })) })
const peca = join(pasta, 'x', 'src', 'pecas', 'biblioteca')
grava(join(peca, 'peca.json'), { estado: 'disponivel' })
grava(join(peca, 'peca.tsx'), 'export const Peca = () => null\n')
const arq = (n) => join(video, 'edicao', `cap-0${n}`, 'linha.json')
for (const n of [1, 2]) grava(arq(n), { titulo: `Cap ${n}`, duracao: 5, cenas: [{ id: 'a', peca: 'biblioteca', inicio: 0, fim: 5, camada: 0, props: { rotulo: 'pequeno' } }] })

test('muda os capítulos, protege a biblioteca e desfaz', async () => {
  const perguntar = async () => {
    for (const n of [1, 2]) { const l = ler(arq(n)); l.cenas[0].props.rotulo = 'grande'; grava(arq(n), l) }
    grava(join(peca, 'peca.tsx'), 'mexi na biblioteca')
    return 'Aumentei o rótulo.'
  }
  const { fim } = await corrigirVideo('x', 'horizontal', 'v', 'o rótulo está pequeno', pasta, { perguntar, compila: async () => null })
  assert.deepEqual(await fim, { capitulos: [1, 2], resumo: 'Aumentei o rótulo.' })
  assert.match(readFileSync(join(peca, 'peca.tsx'), 'utf8'), /export const Peca/)
  assert.deepEqual(ler(join(video, 'edicao', 'editados.json')).sort(), [0, 1])
  await desfazerCorrecaoDoChat('x', 'horizontal', 'v', pasta)
  assert.equal(ler(arq(2)).cenas[0].props.rotulo, 'pequeno')
})

test('correção que não compila volta tudo', async () => {
  const perguntar = async () => { const l = ler(arq(1)); l.cenas[0].props.rotulo = 'quebrado'; grava(arq(1), l); return 'ok' }
  const { fim } = await corrigirVideo('x', 'horizontal', 'v', 'o rótulo está pequeno', pasta, { perguntar, compila: async () => 'erro de sintaxe' })
  await assert.rejects(fim, /não passou na conferência/)
  assert.equal(ler(arq(1)).cenas[0].props.rotulo, 'pequeno')
})
