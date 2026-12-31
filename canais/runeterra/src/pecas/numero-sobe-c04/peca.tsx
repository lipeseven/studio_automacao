import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Estrela, Pagina, Quadro, Texto, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Número que sobe e ergue',
  descricao: 'Página branca: duas palavras entram ao lado do quadro; depois um contador nasce embaixo dele, cresce enquanto conta e ergue o quadro até o alto, soltando "+1" para os lados.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoPula: num('O quadro pula em (s)', 1.8), palavra1: txt('Palavra à esquerda'), tempoPalavra1: num('Palavra à esquerda em (s)', 2.6), palavra2: txt('Palavra à direita'), tempoPalavra2: num('Palavra à direita em (s)', 3.3),
    tempoNumero: num('O contador começa em (s)', 4.6), duracaoNumero: num('Quanto o contador demora (s)', 1.3), valorFinal: num('Até quanto conta', 99),
    final: txt('Palavra final'), tempoFinal: num('Palavra final em (s)', 5.8),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNumero ?? 4.6, dn = campos.duracaoNumero ?? 1.3
  const entra = P(0, 0.5, quica), sobe = P(tn, dn, suave), conta = P(tn, dn + 0.3, (t) => t * t), nasce = P(tn, 0.3, quica)
  const pulo = Math.sin(P(campos.tempoPula, 0.5, (t) => t) * Math.PI) * 110
  const p1 = P(campos.tempoPalavra1, 0.4, quica), p2 = P(campos.tempoPalavra2, 0.4, quica), some = P(tn - 0.1, 0.7, suave), f = P(campos.tempoFinal, 0.45, quica)
  const base = mix(860, 590, sobe) - pulo, w = 760, h = 430
  const valor = Math.max(1, Math.round(1 + conta * ((campos.valorFinal ?? 99) - 1)))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={300} y={600} tam={120} o={p1 * (1 - some)} dx={(1 - p1) * -350 - some * 80} giro={-3}>{campos.palavra1}</Texto>
      <Texto x={1625} y={640} tam={120} o={p2 * (1 - some)} dx={(1 - p2) * 350 + some * 80} giro={3}>{campos.palavra2}</Texto>
      <Texto x={960} y={mix(1000, 825, sobe)} tam={440} o={nasce} esc={mix(0.22, 1, sobe) + abalo(tn + dn, 0.03)}>{String(valor)}</Texto>
      <Quadro src={campos.imagem} a={a} x={960 - w / 2} y={base - h} w={w} h={h} origem="50% 100%" transform={`translateY(${(1 - entra) * 1000}px) rotate(${Math.sin(T * 2.4) * 1 + Math.sin(T * 17) * 1.2 * sobe * (1 - f)}deg) scale(${1 - Math.sin(P((campos.tempoPula ?? 1.8) + 0.45, 0.25, (t) => t) * Math.PI) * 0.04})`} />
      {Array.from({ length: 10 }, (_, i) => {
        const t0 = tn + 0.1 + i * (dn / 9), q = P(t0, 0.95, solta), l = i % 2 ? 1 : -1
        return q > 0 && q < 1 ? <Texto key={i} x={960 + l * (330 + q * (170 + rnd(i) * 230))} y={900 - q * (260 + rnd(i + 4) * 280)} tam={92} o={Math.min(1, (1 - q) * 2.5)} esc={0.5 + 0.5 * Math.min(1, q * 3)} giro={l * 8}>{'+1'}</Texto> : null
      })}
      <Texto x={1610} y={440} tam={124} o={f} esc={0.4 + 0.6 * f} giro={-6 + Math.sin(T * 5) * 2}>{campos.final}</Texto>
      <Desenho>{f > 0 ? [[270, 400, 1.3], [400, 610, 0.9], [240, 760, 1.1], [1500, 640, 1], [1730, 720, 1.25]].map(([x, y, s], i) => { const e = P((campos.tempoFinal ?? 5.8) + i * 0.06, 0.4, quica); return <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(T * 4 + i) * 16}) scale(${s * e})`}><Estrela /></g> }) : null}</Desenho>
    </Pagina>
  )
}
