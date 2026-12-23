import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, Estrela, LUAR, mix, num, pag, Pagina, pousa, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Treino da dupla',
  descricao: 'O primeiro quadro dá golpes num saco de pancada; o segundo desce flutuando do outro lado e desfaz o saco em estrelas com magia. Para dois irmãos ou parceiros com talentos diferentes.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Primeiro'), nome1: txt('Primeiro nome', 'Aphelios'), palavra1: txt('O que treinou', 'corpo'), tempoPalavra1: num('Palavra do primeiro em (s)', 1.1), temposGolpes: txt('Golpes no saco (s)', '0.56 0.92 1.24'), ...cam('2', 'Segundo'), nome2: txt('Segundo nome', 'Alune'), tempoDesce: num('O segundo desce em (s)', 1.7), palavra2: txt('O que a segunda pessoa treinou', 'magia'), tempoMagia: num('A magia desfaz o saco em (s)', 3.38) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const golpes = String(campos.temposGolpes ?? '').split(/\s+/).filter(Boolean).map(Number), tm = campos.tempoMagia ?? 3.38
  let bate = 0, giro = Math.sin(T * 2.2) * 3
  for (const t of golpes) {
    bate += T < t ? P(t - 0.14, 0.14) * -0.35 : (1 - P(t, 0.3)) * 1
    if (T > t) giro -= Math.sin((T - t) * 7) * 26 * Math.exp(-(T - t) * 1.9)
  }
  const chega = P(0, 0.45, quica), desce = P(campos.tempoDesce, 0.85, pousa), magia = P(tm, 0.35, suave), n1 = P(0.1, 0.4), p1 = P(campos.tempoPalavra1, 0.35, quica), n2 = P((campos.tempoDesce ?? 1.7) + 1.1, 0.4), p2 = P(tm + 0.15, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(960 128) rotate(${giro})`} opacity={1 - magia}>
          <path d="M 0 0 L 0 190" stroke="#111" strokeWidth={10} strokeDasharray="16 9" />
          <path d="M -62 200 Q 0 176 62 200 L 70 560 Q 0 596 -70 560 Z" fill="#9A3B2E" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
          <path d="M -64 290 Q 0 312 65 290 M -68 460 Q 0 484 68 460" stroke="#111" strokeWidth={8} fill="none" />
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={180} y={180} w={660} h={660} transform={`translate(${bate * 62}px, ${(1 - chega) * 900}px) rotate(${bate * 4}deg)`} origem="50% 100%" />
      {desce > 0 ? <Quadro src={campos.imagem2} a={b} x={1080} y={180} w={660} h={660} transform={`translateY(${(1 - desce) * -900 + Math.sin(T * 1.8) * 9 * desce}px) rotate(${Math.sin(T * 1.2) * 1}deg)`} filtro={`brightness(${1 + magia * 0.15})`} /> : null}
      <Brilho x={960} y={510} r={360} o={magia * (1 - P(tm + 0.3, 0.5))} />
      <Desenho>
        {magia > 0 ? Array.from({ length: 14 }, (_, i) => {
          const q = P(tm + rnd(i) * 0.12, 0.75), g = rnd(i + 5) * 6.28, volta = T * 1.6 + i
          return <g key={i} transform={`translate(${mix(960 + Math.cos(g) * 40, 1410 + Math.cos(volta) * 400, q)} ${mix(360 + rnd(i + 2) * 340, 510 + Math.sin(volta) * 380, q)}) rotate(${T * 90 + i * 30}) scale(${0.35 + rnd(i + 8) * 0.4})`}><Estrela cor={i % 2 ? LUAR : '#C39BFF'} /></g>
        }) : null}
      </Desenho>
      <Texto x={510} y={895} tam={62} o={n1}>{campos.nome1}</Texto>
      <Texto x={510} y={985} tam={100} o={p1} dy={(1 - p1) * 80}>{campos.palavra1}</Texto>
      <Texto x={1410} y={895} tam={62} o={n2}>{campos.nome2}</Texto>
      <Texto x={1410} y={985} tam={100} o={p2} dy={(1 - p2) * -70}>{campos.palavra2}</Texto>
    </Pagina>
  )
}
