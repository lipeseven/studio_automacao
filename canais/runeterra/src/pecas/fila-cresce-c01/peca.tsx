import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, solta, useArte, useCena } from '../alinhamento-c08/base'
import { Vidente } from '../familia-some-c01/base'

export const meta: MetaDaPeca = {
  nome: 'Acertos que viram fila',
  descricao: 'Sob uma faixa de arte, o vidente ganha um visto à mão a cada acerto; depois ricos de turbante entram pela direita, derrubam os vistos e formam uma fila que sai da tela. Para fama que cresce depressa.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), temposAcertos: { tipo: 'texto', rotulo: 'Instante de cada visto (s, separados por espaço)', padrao: '1.6 2.7 3.0 3.3 3.6' }, tempoFila: num('Os ricos começam a chegar em (s)', 4.2), intervaloFila: num('Intervalo entre um rico e outro (s)', 0.17) },
}

const CHAO = 1010
const ROUPAS = ['#6B2D5C', '#1F5C5C', '#8A5A16', '#2D4A7A', '#7A2E22']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const chega = P(0, 0.45, quica)
  const tempos = String(campos.temposAcertos ?? '').split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0)
  const tf = campos.tempoFila ?? 4.2, passoFila = campos.intervaloFila ?? 0.17
  const festeja = tempos.reduce((s, t) => s + (T > t && T < t + 0.3 ? Math.sin(((T - t) / 0.3) * Math.PI) : 0), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={250} y={150} w={1440} h={500} transform={`translateY(${(1 - chega) * -900}px)`} />
      <Desenho>
        <Risca d={`M 60 ${CHAO + 6} Q 560 ${CHAO - 4} 1000 ${CHAO + 8} T 1930 ${CHAO + 2}`} q={P(0, 0.7)} w={8} />
        <Vidente x={mix(-200, 200, P(0.1, 0.8))} y={CHAO - Math.min(1, festeja) * 34} s={1.4} passo={P(0.1, 0.8) < 1 ? Math.sin(T * 16) * 26 : 0} />
        {tempos.map((t, i) => {
          const q = P(t, 0.3), q0 = tf + 0.1 + i * passoFila, sai = P(q0, 0.6, cai)
          return q > 0 && sai < 1 ? <g key={i} transform={`translate(${450 + i * 250 - sai * 110} ${845 + sai * 420 + (i % 2) * 18}) rotate(${(i % 2 ? 7 : -6) - sai * 80}) scale(${1.1 + 0.25 * Math.sin(q * Math.PI)})`}>
            <Risca d="M -62 4 Q -38 22 -18 58 Q 14 -34 78 -76" q={q} w={26} />
          </g> : null
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const t0 = tf + i * passoFila, q = P(t0, 0.75, solta), x = mix(2150, 440 + i * 190, q)
          if (q <= 0) return null
          const parado = q > 0.985, cor = ROUPAS[i % ROUPAS.length], alto = 1.22 + (i % 3) * 0.08
          return <Boneco key={i} x={x} y={CHAO - (parado ? Math.abs(Math.sin(T * 5 + i * 1.7)) * 7 : 0)} s={-alto} sy={alto} cor={cor} passo={parado ? 0 : Math.sin(T * 18 + i) * 26}>
            <circle cy={-172} r={24} fill="#B98A6A" /><circle cx={9} cy={-172} r={3.6} fill="#111" /><path d="M -2 -156 Q 12 -150 20 -158" stroke="#111" strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d="M -33 -182 Q -40 -226 2 -226 Q 40 -224 33 -182 Q 0 -196 -33 -182 Z" fill="#F4EAD2" stroke="#111" strokeWidth={5} strokeLinejoin="round" /><circle cx={8} cy={-206} r={8} fill={i % 2 ? '#E3172D' : '#2FA36B'} stroke="#111" strokeWidth={3} />
            <path d="M -20 -130 Q 0 -96 21 -130" stroke="#FFC23D" strokeWidth={8} fill="none" strokeLinecap="round" />
            <path d="M 32 -62 Q 18 -24 42 -20 Q 68 -24 50 -62 Z" fill="#C98A1E" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          </Boneco>
        })}
      </Desenho>
    </Pagina>
  )
}
