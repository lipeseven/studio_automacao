import assert from 'node:assert/strict'
import { test } from 'node:test'
import { juntar, pendente } from '../nucleo/edicao/cartoes.mjs'

const cena = { id: 'c1', peca: 'imagem', inicio: 0, fim: 4, props: { arte: 'img/aaaaaaaaaaaa.jpg' } }
const cartao = (take) => juntar([cena], [{ id: 't1', inicio: 0, fim: 4, situacao: 'nao_validado', ...take }], ['imagem'], [], 0)[0]

test('cartão verde nunca pede confirmação', () => {
  // a cena mostra uma imagem própria: a da direção, não confirmada, não conta
  const propria = cartao({ item: 'bbbbbbbbbbbb' })
  assert.deepEqual([propria.situ, pendente(propria)], ['validado', false])
  const segurada = cartao({ item: 'aaaaaaaaaaaa', cor: 'validado' })
  assert.deepEqual([segurada.situ, pendente(segurada)], ['validado', false])
  // imagem nova da internet na cena: fica laranja, com botão
  const internet = cartao({ item: 'aaaaaaaaaaaa', cor: 'validado', fonte: 'https://exemplo.test/a' })
  assert.deepEqual([internet.situ, pendente(internet)], ['nao_validado', true])
})
