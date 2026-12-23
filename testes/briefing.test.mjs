// Briefing de produção: só o texto falado vira roteiro. Sem Claude.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lerBriefing, orientacaoDoBriefing } from '../nucleo/roteiro/briefing.mjs'

const R = '========================================================================'
const secao = (n, nome, corpo) => [R, `${n}. ${nome}`, R, '', corpo, ''].join('\n')
const texto = [R, 'CANAL — BRIEFING DE PRODUÇÃO', R, 'TEMA: Uma pista', 'DURAÇÃO-ALVO: 120s', '',
  secao(1, 'ROTEIRO (TEXTO FALADO)', 'Primeira frase.\n\nSegunda frase.'),
  secao(3, 'PONTOS DO ROTEIRO QUE FICARAM PARA O FELIPE DECIDIR', '- decidir'),
  secao(4, 'FATOS DO VÍDEO (PARA A CONFERÊNCIA)', '- fato'),
  secao(5, 'EVITAR', '- logos'),
  secao(7, 'DESTAQUES POR TRECHO (O QUE O DIRETOR FAZ DE FATO)', '“Primeira frase.”\n- plano aéreo'),
  secao(9, 'ESTILO DESTE VÍDEO', '- vertical'), 'FIM DO BRIEFING'].join('\r\n')

test('briefing: o falado sai limpo e o resto vira orientação', () => {
  const b = lerBriefing(texto)
  assert.equal(b.roteiro, 'Primeira frase.\n\nSegunda frase.')
  assert.equal(b.titulo, 'Uma pista')
  assert.equal(b.fatos, '- fato')
  const o = orientacaoDoBriefing(b)
  assert.ok(o.includes('plano aéreo') && o.includes('- logos') && !o.includes('Segunda frase') && !o.includes('FIM DO'))
})

test('briefing: roteiro comum não é tratado como briefing', () => {
  assert.equal(lerBriefing('Um roteiro comum.\n\nOutro parágrafo.'), null)
  assert.equal(orientacaoDoBriefing(''), '')
})
