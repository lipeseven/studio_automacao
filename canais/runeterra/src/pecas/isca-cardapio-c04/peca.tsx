import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, Texto, cam, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'
import { Coxa } from '../come-espeta-c04/coxa'

export const meta: MetaDaPeca = {
  nome: 'Isca e cardápio',
  descricao: 'Página branca: uma isca pendurada balança e o quadro corre atrás dela feito bobo, até ela ser puxada; depois cai um cardápio e os pratos trocam de lugar na ordem escolhida.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoPuxa: num('A isca é puxada em (s)', 1.8), tempoCardapio: num('O cardápio cai em (s)', 2.4), cabecalho: txt('Título do cardápio', 'cardápio'),
    prato1: txt('Prato que termina em 1º'), prato2: txt('Prato que termina em 2º'), prato3: txt('Prato que termina em 3º'),
    tempoNumeros: num('Os números são escritos em (s)', 4), tempoOrdem: num('Os pratos trocam de lugar em (s)', 4.6), tempoVisto: num('O primeiro ganha visto em (s)', 5.1),
  },
}

const LINHA = [470, 650, 830], COMECO = [2, 0, 1] // em que linha cada prato começa

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPuxa ?? 1.8, tc = campos.tempoCardapio ?? 2.4, to = campos.tempoOrdem ?? 4.6
  const entra = P(0, 0.45, quica), puxa = P(tp, 0.35, (t) => t * t), cai = P(tc, 0.55, quica), calma = P(tc, 0.6, suave)
  // O quadro persegue a isca com atraso; quando ela some, ele tropeça para a frente.
  const vai = (t: number) => Math.sin(t * 4.2) * Math.min(1, t * 1.5)
  const ix = 1390 + vai(T) * 270, segue = vai(Math.max(0, T - 0.18)) * (1 - calma), tropeca = Math.sin(P(tp, 0.6, (t) => t) * Math.PI)
  const qx = mix(200, 90, calma) + segue * 95 + tropeca * 120
  const visto = P(campos.tempoVisto, 0.35), gx = 1420, gira = (1 - cai) * -9 + Math.sin(T * 1.7) * 0.6
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={qx} y={290} w={830} h={560} origem="50% 100%" transform={`translate(${(1 - entra) * -1100}px, ${-Math.abs(Math.sin(T * 8.4)) * 26 * (1 - calma)}px) rotate(${segue * 4 + tropeca * 7 + Math.sin(T * 1.6) * 0.6}deg)`} />
      {puxa < 1 ? (
        <Desenho>
          <g transform={`translate(0 ${-puxa * 1000 + (1 - entra) * -700})`}><path d={`M 1390 -40 Q ${(1390 + ix) / 2 - vai(T) * 60} 240 ${ix} 402`} fill="none" stroke="#111" strokeWidth={7} /><Coxa x={ix} y={570} s={1.35} giro={vai(T) * -16} pernas={false} /></g>
        </Desenho>
      ) : null}
      {cai > 0 ? (
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - cai) * -1150 + abalo(tc + 0.35, 6)}px) rotate(${gira}deg)`, transformOrigin: `${gx}px 200px` }}>
          <Desenho>
            <path d="M 990 186 L 1846 178 L 1852 1010 L 984 1018 Z" fill="#6E1B2C" stroke="#111" strokeWidth={9} strokeLinejoin="round" /><path d="M 1020 214 L 1818 208 L 1822 982 L 1014 988 Z" fill="#FBF3DF" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
            <Risca d="M 1180 372 Q 1420 360 1660 374" q={P(tc + 0.4, 0.4)} w={7} />
          </Desenho>
          <Texto x={gx} y={300} tam={92}>{campos.cabecalho}</Texto>
          {LINHA.map((y, i) => { const n = P((campos.tempoNumeros ?? 4) + i * 0.14, 0.3, quica); return <Texto key={i} x={1095} y={y} tam={76} o={n} esc={0.4 + 0.6 * n} giro={i * 3 - 4}>{`${i + 1}º`}</Texto> })}
          {[campos.prato1, campos.prato2, campos.prato3].map((t, i) => {
            const q = P(to + i * 0.06, 0.5, suave), n = P(tc + 0.4 + i * 0.14, 0.35, solta), arco = Math.sin(q * Math.PI) * (i === 0 ? 46 : -30)
            return <Texto key={i} x={1475} y={mix(LINHA[COMECO[i]], LINHA[i], q)} dx={arco + (1 - n) * 60} tam={58} o={n} esc={1 + (i === 0 ? 0.08 * visto : 0)}>{t}</Texto>
          })}
          <Desenho><Risca d="M 1752 462 Q 1768 480 1778 502 Q 1790 440 1832 402" q={visto} cor="#D62828" w={16} /></Desenho>
        </div>
      ) : null}
    </Pagina>
  )
}
