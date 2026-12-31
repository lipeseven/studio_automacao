// O vertical não tem capa: o card vai do Roteiro à Publicação sem ela, e o horizontal continua exigindo. Sem Claude e sem render.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { sha } from '@studio/base'
import { arquivoFinal, listarPublicados, publicarVideo, verPublicacao, verYoutube } from '@studio/publicacao'
import { aprovarRoteiro } from '@studio/roteiro'
import { aoEntrarNoPasso, avancarVideo, verVideo } from '@studio/videos'
import { receberAudio, retomarVozes } from '@studio/voz'

// O que começa sozinho no passo seguinte (Diretor, voz guia) não é assunto deste teste.
for (const passo of ['rascunho', 'voz-guia']) aoEntrarNoPasso(passo, () => {})

const pasta = mkdtempSync(join(tmpdir(), 'oficina-semcapa-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const gravar = (arq, dado) => { mkdirSync(dirname(arq), { recursive: true }); writeFileSync(arq, typeof dado === 'string' ? dado : JSON.stringify(dado)) }
gravar(join(pasta, 'c', 'canal.toml'), 'nome = "C"\nformatos = ["horizontal", "vertical"]\nfps = 60\n[montagem.vertical]\nmodulo = "montagem.mjs"\n')
gravar(join(pasta, 'c', 'montagem.mjs'), "export const contexto = async () => ''\n")

const TEXTO = 'A corrida acabou cedo.'
// Card com a capa montada e pendente, como os que nasceram antes da mudança.
function card(formato, id, { atual = 0, alcancado = atual, etapa = 'aprovado', voz, travado } = {}) {
  const dir = join(pasta, 'c', formato, 'dados', 'videos', id)
  gravar(join(dir, 'video.json'), { titulo: id, formato, criado: '2026-01-01', ...(formato === 'vertical' && { esteira: 'vertical' }), atual, alcancado, ...(travado && { travado }) })
  gravar(join(dir, 'roteiro', 'roteiro.md'), `${TEXTO}\n`)
  gravar(join(dir, 'roteiro', 'estado.json'), { etapa, capa: 'pendente' })
  gravar(join(dir, 'capa', 'capa.json'), { itens: [] })
  if (voz) {
    const hash = sha(`enviada|abc|${TEXTO}`)
    gravar(join(dir, 'voz', 'voz.json'), { enviado: { arquivo: 'original.mp3', nome: 'voz.mp3', hash: 'abc' }, capitulos: [{ n: 0, hash, arquivo: 'voz.flac', duracao: 2 }], ...voz })
    gravar(join(dir, 'voz', 'voz.flac'), 'x')
  }
  return dir
}
const ver = (formato, id) => verVideo('c', formato, id, pasta)
const passoDe = async (formato, id) => { const v = await ver(formato, id); return v.passos[v.atual].id }
const esperar = async (pronto) => {
  for (let n = 0; n < 200; n++) {
    if (await pronto()) return
    await new Promise((ok) => setTimeout(ok, 25))
  }
  throw new Error('não terminou')
}

test('vertical: roteiro aprovado e capa pendente pedem só o áudio, e com ele o card avança', async () => {
  card('vertical', 'avanca')
  assert.equal((await ver('vertical', 'avanca')).passos[0].situacao, 'aguardando o áudio')
  await avancarVideo('c', 'vertical', 'avanca', 'roteiro', pasta)
  assert.equal(await passoDe('vertical', 'avanca'), 'roteiro', 'sem áudio não avança')
  card('vertical', 'avanca', { etapa: 'conferido', voz: {} })
  await aprovarRoteiro('c', 'vertical', 'avanca', pasta)
  assert.equal(await passoDe('vertical', 'avanca'), 'rascunho')
})

test('vertical: enviar o áudio leva o card ao Rascunho com a capa pendente', async () => {
  const audio = Buffer.from('x')
  // Já cortado (mesmo áudio e mesmo texto): o envio segue direto, sem ligar o Whisper no teste.
  card('vertical', 'envia', { voz: { enviado: null, capitulos: [{ n: 0, hash: sha(`enviada|${sha(audio)}|${TEXTO}`), arquivo: 'voz.flac', duracao: 2 }] } })
  await receberAudio('c', 'vertical', 'envia', 'voz.mp3', audio, pasta)
  assert.equal(await passoDe('vertical', 'envia'), 'rascunho')
})

test('ao ligar a Oficina, o vertical que esperava a capa com o áudio recebido avança; os outros ficam', async () => {
  card('vertical', 'preso', { voz: {} })
  card('vertical', 'travado', { voz: {}, travado: true })
  card('vertical', 'recusado', { voz: { erro: 'Faltou gravar' } })
  card('vertical', 'voltou', { voz: {}, atual: 0, alcancado: 2 })
  await retomarVozes(pasta)
  await esperar(async () => (await passoDe('vertical', 'preso')) === 'rascunho' && (await passoDe('vertical', 'travado')) === 'rascunho')
  assert.equal((await ver('vertical', 'travado')).espera, 1, 'travado: o passo seguinte só começa ao destravar')
  assert.equal(await passoDe('vertical', 'recusado'), 'roteiro')
  assert.equal(await passoDe('vertical', 'voltou'), 'roteiro')
})

test('horizontal: sem a capa aprovada o card não sai do Roteiro', async () => {
  card('horizontal', 'h', { etapa: 'conferido' })
  await aprovarRoteiro('c', 'horizontal', 'h', pasta)
  const v = await ver('horizontal', 'h')
  assert.equal(v.atual, 0)
  assert.equal(v.passos[0].situacao, 'aguardando a capa')
})

test('vertical: publica sem capa, a pasta final sai só com o vídeo e o publicado diz que não tem capa', async () => {
  const dir = card('vertical', 'pub', { atual: 3 })
  gravar(join(dir, 'capa', 'capa.png'), 'sobra de antes')
  gravar(join(dir, 'capa', 'b', 'capa.png'), 'sobra de antes')
  gravar(join(dir, 'edicao', 'propria.json'), { carimbo: 'a', duracao: 30 })
  gravar(join(dir, 'edicao', 'rascunho.mp4'), 'final')
  await arquivoFinal('c', 'vertical', 'pub', pasta)
  assert.deepEqual(readdirSync(join(dir, 'final')), ['pub.mp4'])
  assert.equal((await verYoutube('c', 'vertical', 'pub', pasta)).capaB, false)
  rmSync(join(dir, 'capa'), { recursive: true })

  await publicarVideo('c', 'vertical', 'pub', pasta, { pedir: async () => assert.fail('não devia chamar o Claude') })
  let p
  await esperar(async () => (p = await verPublicacao('c', 'vertical', 'pub', pasta)).estado !== 'rodando')
  assert.equal(p.erro, '')
  assert.equal(p.estado, 'publicado')
  assert.equal(p.passos.find((x) => x.id === 'resumo').nome, 'Guardar o resumo')
  assert.equal(existsSync(dir), false)
  const guardado = join(pasta, 'c', 'vertical', 'dados', 'publicados', 'pub')
  assert.deepEqual(readdirSync(guardado).sort(), ['resumo.json', 'resumo.md'])
  assert.equal((await listarPublicados('c', 'vertical', pasta))[0].capa, false)
})
