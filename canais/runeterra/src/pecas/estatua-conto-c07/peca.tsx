import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Chama, Clerigo, Desenho, mix, num, pag, Pagina, quica, Quadro, Risca, rnd, suave, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Conto diante da estátua',
  descricao: 'A arte vira estátua de pedra rachada num pedestal; uma mulher e um menino param na frente e, no balão dela, um clérigo castiga alunos até um deles revidar com fogo. Para histórias dentro da história.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoPara: num('Os dois param em (s)', 1.2), tempoQuebra: num('A estátua racha em (s)', 2.62), tempoConta: num('O balão se abre em (s)', 4.14), tempoClerigo: num('O clérigo aparece em (s)', 5.18), tempoCastiga: num('Ele bate nos alunos em (s)', 6), tempoRevida: num('O aluno revida em (s)', 8.26), tempoQueima: num('O rosto queima em (s)', 9.62) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tq = campos.tempoQuebra ?? 2.62, tc = campos.tempoCastiga ?? 6, tr = campos.tempoRevida ?? 8.26, tf = campos.tempoQueima ?? 9.62
  const entra = P(0, 0.5, quica), anda = P(0.1, Math.max(0.5, (campos.tempoPara ?? 1.2) - 0.1), suave), racha = P(tq, 0.7), balao = P(campos.tempoConta, 0.55, quica), cler = P(campos.tempoClerigo, 0.45, quica), rev = P(tr, 0.4, quica), bola = P(tr + 0.25, Math.max(0.4, tf - tr - 0.25), suave), dor = P(tf, 0.35)
  const castigo = T > tc && T < tr ? Math.max(0, Math.sin((T - tc) * 6.5)) : 0, passo = anda > 0 && anda < 1 ? Math.sin(T * 12) * 24 || 1 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[40, 1030]} ate={[1880, 1026]} q={1} s={6} />
        <path d="M 90 1026 L 98 912 L 740 908 L 750 1026 Z" transform={`translate(0 ${(1 - entra) * 200})`} fill="#BDB6A8" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={130} y={150} w={580} h={760} transform={`translate(${abalo(tq, 9)}px, ${(1 - entra) * -900}px)`} filtro="grayscale(1) contrast(1.15) brightness(0.95)" dentro={<svg viewBox="0 0 580 760" style={{ position: 'absolute', inset: 0 }}><Risca d="M 420 0 L 396 90 L 452 170 L 380 268 L 430 360 L 350 440 L 372 560 L 300 640 L 316 760 M 380 268 L 250 300 L 190 250 L 60 320 L 0 306 M 430 360 L 520 380 L 580 350" q={racha} cor="#111" w={11} /><Risca d="M 424 0 L 400 90 L 456 170 L 384 268 L 434 360 L 354 440 L 376 560 L 304 640 L 320 760" q={racha} cor="#E9E4D8" w={4} /></svg>} />
      <Desenho>
        {Array.from({ length: 9 }, (_, i) => { const t = T - tq - 0.15 - i * 0.09; return t > 0 ? <path key={i} transform={`translate(${500 + rnd(i) * 200 + Math.min(t, 0.75) * (rnd(i + 2) - 0.3) * 160} ${Math.min(1008 - rnd(i) * 8, 260 + rnd(i + 4) * 380 + t * t * 1300)}) rotate(${Math.min(t, 0.75) * 300 * (i % 2 ? 1 : -1)}) scale(${0.5 + rnd(i + 6) * 0.8})`} d="M -26 10 L -20 -20 L 10 -28 L 28 -4 L 14 22 Z" fill="#A9A294" stroke="#111" strokeWidth={7} strokeLinejoin="round" /> : null })}
        <Boneco x={mix(2060, 960, anda)} y={1028} s={1.15} cor="#6A3E52" passo={passo} giro={passo ? -5 : Math.sin(T * 3) * 2 * balao}><path d="M -40 -160 Q -46 -212 0 -210 Q 46 -212 40 -160 Q 30 -190 0 -190 Q -30 -190 -40 -160 Z" fill="#D8CFE0" stroke="#111" strokeWidth={5} /></Boneco>
        <Boneco x={mix(2180, 1080, anda)} y={1028} s={0.75} cor="#8A6A44" passo={passo ? -passo : 0} giro={passo ? -6 : Math.sin(T * 2 + 1) * 3} />
        {balao > 0 ? (
          <g transform={`translate(1060 770) scale(${balao}) translate(-1060 -770)`}>
            <circle cx={1052} cy={762} r={13} fill="#fff" stroke="#111" strokeWidth={8} /><circle cx={1088} cy={712} r={23} fill="#fff" stroke="#111" strokeWidth={8} />
            <path d="M 1130 640 Q 1010 560 1070 430 Q 1050 290 1200 260 Q 1290 150 1440 190 Q 1610 130 1700 230 Q 1860 250 1840 400 Q 1900 520 1800 610 Q 1760 730 1600 706 Q 1480 770 1360 712 Q 1200 750 1130 640 Z" fill="#FFFDF6" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
            <path d="M 1130 632 Q 1460 616 1790 630" stroke="#111" strokeWidth={7} fill="none" strokeLinecap="round" />
            {[[1210, 0.62], [1330, 0.72], [1450, 0.66]].map(([x, s], i) => { const heroi = i === 2, n = P((campos.tempoClerigo ?? 5.18) + 0.6 + i * 0.1, 0.35, quica); return n > 0 ? <Boneco key={x} x={x - castigo * 10} y={630} s={s * n * 1.15} cor={['#4B5560', '#8A6A4A', '#B0532E'][i]} pose={heroi && rev > 0.4 ? 'bracos' : castigo > 0.45 ? 'joelho' : 'pe'} giro={-castigo * 9} /> : null })}
            {cler > 0 ? <g transform={`translate(${1680 + dor * 46 + abalo(tf, 10)} ${630 + (1 - cler) * 120}) scale(-1 1) rotate(${-dor * 14})`} opacity={cler}><Boneco x={0} y={0} s={1.35} cor="#33424F"><Clerigo bate={castigo * (1 - dor)} />{dor > 0 ? <path d="M 4 -190 Q 26 -178 20 -156 Q 6 -150 -2 -164 Z" fill="#D65A2E" stroke="#111" strokeWidth={3} opacity={dor} /> : null}</Boneco></g> : null}
            {bola > 0 && dor < 1 ? <g transform={`translate(${mix(1480, 1668, bola)} ${mix(470, 410, bola) - Math.sin(bola * Math.PI) * 60}) rotate(${70 * (1 - bola)})`}><Chama s={0.35 + bola * 0.45} T={T} /></g> : null}
            {dor > 0 ? [0, 1, 2].map((i) => <Chama key={i} x={1690 + i * 26 + dor * 30} y={420 + i * 12} s={(0.62 - i * 0.12) * dor} T={T} i={i} />) : null}
          </g>
        ) : null}
      </Desenho>
    </Pagina>
  )
}
