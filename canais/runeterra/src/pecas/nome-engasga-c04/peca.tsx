import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Midia, Pagina, Texto, Traco, cam, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Nome que engasga',
  descricao: 'A arte em tela cheia encolhe para um quadro na página branca; três pessoas chegam embaixo, começam a dizer um nome, riscam a fala e tapam a boca.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoGente: num('As pessoas chegam em (s)', 1.5), fala: txt('Começo da fala', "Cho'G…"), tempoFala: num('Os balões abrem em (s)', 2),
    tempoRisca: num('As falas são riscadas em (s)', 2.56), tempoCala: num('Os balões murcham em (s)', 3.2),
  },
}

const GENTE = [330, 960, 1590]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const k = P(0, 0.6, suave), tr = campos.tempoRisca ?? 2.56
  const w = mix(1920, 750, k), h = mix(1080, 442, k), cx = 960, cy = mix(540, 361, k)
  // O quadro ameaça a cada fala que começa, e as pessoas se encolhem.
  const ameaca = P(tr, 0.4, quica)
  const pessoas = GENTE.map((x, i) => ({
    x, n: P((campos.tempoGente ?? 1.5) + i * 0.13, 0.42, quica), b: P((campos.tempoFala ?? 2) + i * 0.13, 0.32, quica),
    r: P(tr + i * 0.12, 0.3), mao: P(tr + 0.12 + i * 0.12, 0.25, quica), m: P((campos.tempoCala ?? 3.2) + i * 0.08, 0.35, suave),
  }))
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Desenho>
          {pessoas.map(({ x, n, b, m, mao }, i) => {
            const s = b * (1 - m)
            return (
              <g key={i}>
                {s > 0.02 ? <g transform={`translate(${x} 800) scale(${s}) translate(${-x} -800)`}><path d={`M ${x - 26} 742 L ${x + 4} 800 L ${x + 34} 738 Q ${x + 205} 735 ${x + 200} 684 Q ${x + 188} 616 ${x} 618 Q ${x - 192} 616 ${x - 198} 688 Q ${x - 196} 742 ${x - 26} 742 Z`} fill="#fff" stroke="#111" strokeWidth={7} strokeLinejoin="round" /></g> : null}
                {n > 0 ? (
                  <Boneco x={x + Math.sin(T * 26 + i) * 7 * mao * (1 - m)} y={1050 + (1 - n) * 420 + mao * 10} s={1.16} cor={['#3A2A55', '#5A2A3E', '#24404F'][i]} giro={Math.sin(T * 2.2 + i * 2) * 2}>
                    <circle cx={-9} cy={-178} r={6 + mao * 3} fill="#fff" /><circle cx={12} cy={-178} r={6 + mao * 3} fill="#fff" />
                    <circle cx={-9} cy={-178 - mao * 2} r={3} fill="#111" /><circle cx={12} cy={-178 - mao * 2} r={3} fill="#111" />
                    {mao > 0 ? <g transform={`translate(0 ${(1 - mao) * 70})`} opacity={Math.min(1, mao * 2)}><path d="M 32 -104 L 58 -132 L 14 -160" fill="none" stroke="#111" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" /><ellipse cx={3} cy={-160} rx={20} ry={11} fill="#F0CDA8" stroke="#111" strokeWidth={4} /></g> : null}
                  </Boneco>
                ) : null}
              </g>
            )
          })}
        </Desenho>
        {pessoas.map(({ x, b, m }, i) => <Texto key={i} x={x} y={680} tam={66} o={b * (1 - m)} esc={b * (1 - m)}>{campos.fala}</Texto>)}
        <Desenho>
          {pessoas.map(({ x, r, m }, i) => r > 0 ? (
            <g key={i} opacity={1 - m}>
              <Traco de={[x - 135, 662 + i * 9]} ate={[x + 140, 700 - i * 8]} q={r * 2} s={i + 2} cor="#D62828" w={14} />
              <Traco de={[x + 138, 670]} ate={[x - 128, 690 + i * 4]} q={r * 2 - 1} s={i + 9} cor="#D62828" w={14} />
            </g>
          ) : null)}
        </Desenho>
      </Pagina>
      <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `translateX(${abalo(tr, 12)}px) rotate(${k * Math.sin(T * 2) * 0.8}deg) scale(${1 + ameaca * 0.05})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 * k, background: '#111' }}><Midia src={campos.imagem} a={a} /></div>
        {k > 0 ? <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 * k, opacity: k }} /> : null}
      </div>
    </AbsoluteFill>
  )
}
