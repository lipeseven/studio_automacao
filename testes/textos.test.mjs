// Conferência de texto cortado: a regra (o que é defeito e o que é movimento) e a medida no navegador.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { chrome } from '../motores/comum/chrome.mjs'
import { conferirTextos, julgarTextos, quadrosDaAmostra } from '../motores/remotion/textos.mjs'
import { avisoDosCortes, conferirCapitulo, erroDosCortes, marcarAvisados, saidaDeclarada } from '../nucleo/edicao/textos.mjs'

const RAIZ = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
const pasta = mkdtempSync(join(tmpdir(), 'oficina-textos-'))
after(() => rmSync(pasta, { recursive: true, force: true }))

const texto = (x, corte = null, t = 'NÃO') => ({ id: '1.0', texto: t, grupo: t, letra: 100, caixa: [x, 0, x + 100, 80], corte: corte && { px: corte, lado: 'cima', por: 'quadro', soAcento: false } })
const amostra = (quadro, a, b = a) => ({ quadro, a: [a], b: [b] })

test('textos: cortado e parado é defeito; entrando, saindo ou inteiro na maior parte da cena não é', () => {
  assert.equal(julgarTextos([amostra(0, texto(0, 20)), amostra(30, texto(0, 20)), amostra(60, texto(0, 20))])[0].px, 20)
  assert.deepEqual(julgarTextos([amostra(0, texto(0, 60), texto(30, 30)), amostra(30, texto(100)), amostra(60, texto(100))]), [])
  assert.deepEqual(julgarTextos([amostra(0, texto(0, 20)), amostra(30, texto(0, 20)), amostra(60, texto(0)), amostra(90, texto(50)), amostra(120, texto(99))]), [])
  assert.deepEqual(julgarTextos([amostra(0, texto(0)), amostra(30, texto(0, 20)), amostra(60, texto(0))]), [], 'um corte passageiro não reprova')
})

test('textos: contador que muda de número é um texto só', () => {
  const n = (v) => texto(0, 20, v)
  assert.equal(julgarTextos([amostra(0, n('12'), n('14')), amostra(30, n('58'), n('61')), amostra(60, n('91'))]).length, 1)
})

test('textos: a amostra cabe na cena, mesmo curta', () => {
  for (const q of [1, 5, 40, 240, 3000]) assert.ok(quadrosDaAmostra(q).every((x) => x >= 0 && x <= Math.max(0, q - 7)) && quadrosDaAmostra(q).length >= 1)
})

const temChrome = (() => { try { return !!chrome() } catch { return false } })()
test('textos: no navegador, aponta o til e a palavra cortados e aceita os casos certos', { skip: !temChrome && 'sem Chrome instalado' }, async () => {
  mkdirSync(join(pasta, 'src'), { recursive: true })
  mkdirSync(join(pasta, 'public'), { recursive: true })
  writeFileSync(join(pasta, 'src', 'composicoes.ts'), `import { criarCapitulo } from ${JSON.stringify(join(RAIZ, 'motores/remotion/base/Capitulo'))}
import { registro } from './pecas/registro'
export const composicoes = { Capitulo: { component: criarCapitulo(registro), durationInFrames: 3600, fps: 60, width: 1920, height: 1080 } }`)
  const peca = join(pasta, 'peca.tsx')
  writeFileSync(peca, `import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
export function Peca({ campos }: any) {
  const f = useCurrentFrame()
  const { caixa = {}, letra = {}, anda = 0, letras } = campos
  return <AbsoluteFill><div style={{ position: 'absolute', left: 300, top: 300, ...caixa }}><div style={{ fontFamily: 'Arial', fontSize: 200, lineHeight: 1, whiteSpace: 'nowrap', ...letra, transform: (letra.transform ?? '') + ' translateX(' + f * anda + 'px)' }}>{letras ? [...campos.texto].map((l: string, i: number) => <span key={i} style={{ display: 'inline-block' }}>{l}</span>) : campos.texto}</div></div></AbsoluteFill>
}`)
  const casos = {
    // cortados
    til: { texto: 'NÃO', caixa: { overflow: 'hidden' }, letra: { lineHeight: 0.78 } },
    tilPorLetra: { texto: 'NÃO', letras: true, caixa: { overflow: 'hidden' }, letra: { lineHeight: 0.78 } },
    tilGirado: { texto: 'NÃO', caixa: { overflow: 'hidden', transform: 'rotate(-20deg)' }, letra: { lineHeight: 0.78 } },
    tilNoInset: { texto: 'NÃO', caixa: { clipPath: 'inset(0 0% 0 0)' }, letra: { lineHeight: 0.78 } },
    foraDoQuadro: { texto: 'CLASSIFICAÇÃO', caixa: { left: 700 } },
    pertoDaBordaGirado: { texto: 'NÃO', caixa: { left: 20, top: -20, transform: 'rotate(10deg)' } },
    // certos
    inteiro: { texto: 'NÃO', caixa: { overflow: 'hidden', paddingTop: 30 } },
    linhaApertadaSemCorte: { texto: 'NÃO', letra: { lineHeight: 0.6 } },
    semAcento: { texto: 'NAO', caixa: { overflow: 'hidden' }, letra: { lineHeight: 0.8 } },
    giradoInteiro: { texto: 'NÃO', caixa: { overflow: 'hidden', paddingTop: 30, transform: 'rotate(-20deg)' } },
    passando: { texto: 'NÃO', caixa: { left: -200 }, anda: 10 },
    guardadoFora: { texto: 'NÃO', caixa: { left: 2500 } },
    marcaDagua: { texto: 'NÃO', caixa: { left: 1700, opacity: 0.1 } },
  }
  const cenas = Object.entries(casos).map(([id, props], i) => ({ id, peca: 'teste', inicio: i * 2, fim: i * 2 + 2, props }))
  const r = await conferirTextos({ canal: pasta, publico: join(pasta, 'public'), linha: { duracao: 60 }, cenas, pecas: { teste: peca }, identidade: { paleta: {}, fonte: { arquivo: 'fonts/fonte.ttf', familia: 'Nenhuma' } } })
  assert.deepEqual(r.filter((x) => x.erro), [])
  assert.deepEqual(r.filter((x) => x.cortes.length).map((x) => x.cena), ['til', 'tilPorLetra', 'tilGirado', 'tilNoInset', 'foraDoQuadro', 'pertoDaBordaGirado'])
  const corte = (id) => r.find((x) => x.cena === id).cortes[0]
  for (const id of ['til', 'tilPorLetra', 'tilGirado', 'tilNoInset']) assert.ok(corte(id).soAcento && corte(id).lado === 'cima' && corte(id).grupo === 'NÃO', `${id}: ${JSON.stringify(corte(id))}`)
  assert.equal(corte('foraDoQuadro').lado, 'direita')
})

const corte = (extra = {}) => ({ texto: 'NÃO', grupo: 'NÃO', px: 12, lado: 'cima', por: 'overflow: hidden, 300x90', soAcento: true, letra: 120, quadro: 60, ...extra })

test('textos: saída intencional vale para a peça toda ou só para o campo declarado', () => {
  assert.equal(saidaDeclarada(true, {}, corte()), true)
  assert.equal(saidaDeclarada(['palavra'], { palavra: 'Não', nota: 'outra' }, corte()), true)
  assert.equal(saidaDeclarada(['nota'], { palavra: 'NÃO', nota: 'outra' }, corte()), false)
  assert.equal(saidaDeclarada(['nota'], { nota: '' }, corte()), false)
  assert.equal(saidaDeclarada(undefined, { palavra: 'NÃO' }, corte()), false)
})

test('textos: só a cena que mudou é medida de novo, o aviso sai uma vez e a falha não trava', async () => {
  const dirCap = join(pasta, 'cap-01')
  mkdirSync(dirCap, { recursive: true })
  const linha = { duracao: 6, cenas: [1, 2, 3].map((n) => ({ id: `c${n}`, peca: n === 3 ? 'hf' : 'p', inicio: n * 2 - 2, fim: n * 2, props: { palavra: 'NÃO', n } })) }
  const medidas = []
  const medir = async ({ cenas }) => { medidas.push(cenas.map((c) => c.id)); return cenas.map((c) => ({ cena: c.id, cortes: c.id === 'c1' ? [corte()] : [] })) }
  let regra
  const conferir = (extra) => conferirCapitulo({ canal: pasta, dirCap, publico: pasta, linha, identidade: {}, fps: 60, pecaDe: (p) => (p === 'hf' ? null : { arquivo: 'x' }), assinaturaDe: () => 'a', regraDe: () => regra, medir, ...extra })
  const um = await conferir()
  assert.deepEqual([um.falha, um.cortes.map((c) => [c.cena, c.novo])], ['', [['c1', true]]])
  await marcarAvisados(dirCap)
  assert.equal((await conferir()).cortes[0].novo, false)
  linha.cenas[1].props.n = 9
  await conferir()
  assert.deepEqual(medidas, [['c1', 'c2'], ['c2']])
  regra = ['palavra']
  assert.deepEqual((await conferir()).cortes, [])
  linha.cenas[1].props.n = 10
  assert.deepEqual(await conferir({ medir: async () => { throw new Error('sem Chrome') } }), { cortes: [], falha: 'sem Chrome' })
})

test('textos: o erro do Diretor diz a cena, o texto e a saída; o aviso do Felipe é curto', () => {
  const c = { cena: 'c7', peca: 'tarja', inicio: 65, ...corte() }
  assert.match(erroDosCortes([c], 60), /cena c7 .*"NÃO" cortado em cima: o acento \(ou til\) perde 12 px[\s\S]*textoPodeSair/)
  assert.equal(avisoDosCortes([c]), '"NÃO" com o acento cortado (cena 1:05)')
})
