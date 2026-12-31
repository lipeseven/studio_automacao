import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ACIDO, Desenho, Pagina, Quadro, Risca, Texto, cam, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro capenga',
  descricao: 'Página branca: o quadro pequeno do personagem se arrasta sozinho deixando rastro, racha e tenta um pulo que não sai do chão, cada defeito escrito ao lado na palavra.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    palavra1: txt('Defeito 1'), tempo1: num('Defeito 1 em (s)', 1), palavra2: txt('Defeito 2 (o quadro racha)'), tempo2: num('Defeito 2 em (s)', 1.7),
    palavra3: txt('Defeito 3'), tempo3: num('Defeito 3 em (s)', 2.5), tempoPula: num('Tenta pular em (s)', 3),
    corRastro: { tipo: 'cor', rotulo: 'Cor do rastro', padrao: ACIDO },
  },
}

const CHAO = 880, W = 520, H = 440

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const t2 = campos.tempo2 ?? 1.7, tp = campos.tempoPula ?? 3
  const entra = P(0, 0.45, quica), racha = P(t2, 0.35, solta)
  // Arrasto em trancos curtos: anda, para, anda.
  const andado = Math.min(T, tp), x = 200 + andado * 78 + Math.sin(andado * 7) * 7
  const agacha = P(tp, 0.28, suave) * (1 - P(tp + 0.28, 0.1)), k = Math.max(0, Math.min(1, (T - tp - 0.28) / 0.3))
  const pulo = Math.sin(k * Math.PI) * 44, tCai = tp + 0.58, tomba = P(tCai, 0.35, quica)
  const poeira = P(tCai, 0.6, solta)
  const palavra = (t: number | undefined, y: number, s: string) => { const n = P(t, 0.35, quica); return <Texto x={1370} y={y} tam={134} o={n} dx={(1 - n) * 260}>{s}</Texto> }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={`M 90 ${CHAO + 8} Q 560 ${CHAO - 6} 1010 ${CHAO + 10}`} fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" />
        <path d={`M 150 ${CHAO + 2} Q ${(150 + x + W * 0.6) / 2} ${CHAO + 10} ${x + W * 0.6} ${CHAO + 1}`} fill="none" stroke={campos.corRastro ?? ACIDO} strokeWidth={24} strokeLinecap="round" opacity={Math.min(1, entra)} />
        {poeira > 0 && poeira < 1 ? [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x + W / 2 + (i < 3 ? -1 : 1) * (W / 2 + poeira * (50 + (i % 3) * 50))} cy={CHAO - 14 - (i % 3) * 20 * poeira} r={(16 + rnd(i) * 16) * (0.4 + poeira)} fill="#E8E8EE" stroke="#111" strokeWidth={5} opacity={1 - poeira} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x} y={CHAO - H} w={W} h={H} origem="50% 100%"
        transform={`translate(${abalo(t2, 9)}px, ${(1 - entra) * -900 - pulo + abalo(tCai, 9)}px) rotate(${Math.sin(andado * 7) * 1.6 - tomba * 4}deg) scale(${1 + agacha * 0.12}, ${1 - agacha * 0.24})`}
        dentro={racha > 0 ? (
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            {['M 520 40 L 430 96 L 448 150 L 350 196 L 372 262 L 280 300', 'M 430 96 L 352 70 L 300 20', 'M 372 262 L 440 330 L 424 440', 'M 350 196 L 250 180 L 190 220'].map((d, i) => <g key={i}><Risca d={d} q={i ? P(t2 + 0.1 * i, 0.3, solta) : racha} cor="#111" w={15} /><Risca d={d} q={i ? P(t2 + 0.1 * i, 0.3, solta) : racha} cor="#fff" w={6} /></g>)}
          </svg>
        ) : null} />
      {palavra(campos.tempo1, 350, campos.palavra1)}
      {palavra(campos.tempo2, 560, campos.palavra2)}
      {palavra(campos.tempo3, 770, campos.palavra3)}
    </Pagina>
  )
}
