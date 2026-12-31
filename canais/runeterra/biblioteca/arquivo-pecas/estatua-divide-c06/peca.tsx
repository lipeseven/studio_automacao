import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, num, OURO, pag, Pagina, quica, Quadro, ROXO, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Estátua que divide o povo',
  descricao: 'A arte vira estátua num pedestal e a tropa ergue as lanças; depois o povo se separa: de um lado braços erguidos na luz, do outro gente de joelhos numa noite que toma a página. Para legados que inspiram e assustam.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte que vira estátua', padrao: '' }, ...cam(), tempoEstatua: num('A arte vira pedra e sobe em (s)', 0.4), tempoInspira: num('A tropa ergue as lanças em (s)', 2.5), lado1: txt('Quem espera'), tempoLado1: num('Quem espera ergue os braços em (s)', 4.5), lado2: txt('Quem teme'), tempoLado2: num('Quem teme se ajoelha em (s)', 6.4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ti = campos.tempoInspira ?? 2.5, t1 = campos.tempoLado1 ?? 4.5, t2 = campos.tempoLado2 ?? 6.4
  const entra = P(0, 0.5, quica), est = P(campos.tempoEstatua, 0.8, quica), pedra = P(campos.tempoEstatua, 1.2, suave), lanca = P(ti, 0.45, quica), larga = P(t1 - 0.3, 0.6, suave), l1 = P(t1, 0.5, quica), noite = P(t2 - 0.1, 0.8, suave), l2 = P(t2, 0.5, quica)
  const borda = 1920 - noite * 590 + Math.sin(T * 2.2) * 14 * noite
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 0, top: 230, width: 620, height: 850, opacity: l1 * 0.75, background: 'radial-gradient(circle at 45% 70%, rgba(255,205,90,0.85) 0%, rgba(255,215,120,0.35) 45%, rgba(255,225,150,0) 72%)' }} />
      <Desenho>
        {noite > 0 ? <path d={`M ${borda} -20 ${Array.from({ length: 12 }, (_, i) => `L ${borda + (i % 2 ? 22 : -18)} ${i * 100}`).join(' ')} L 1960 1120 L 1960 -20 Z`} fill={identidade.paleta.apoio ?? '#1B1F4B'} stroke="#111" strokeWidth={8} strokeLinejoin="round" /> : null}
        <path d={`M 560 ${1100 - est * 210} L 1360 ${1100 - est * 210} L 1410 1110 L 510 1110 Z`} fill="#C9CCD4" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={590} y={150} w={740} h={730} transform={`translateY(${(1 - entra) * 1000 + (1 - est) * 50}px)`} filtro={`grayscale(${pedra * 0.92}) contrast(${1 + pedra * 0.12}) brightness(${1 + pedra * 0.12})`} />
      <Desenho>
        {[80, 215, 350, 480, 1440, 1570, 1705, 1840].map((x, i) => {
          const esq = i < 4, s = P((campos.tempoEstatua ?? 0.4) + 0.5 + (i % 4) * 0.08, 0.5, quica), some = esq ? 0 : P(t2 - 0.25 + (i % 4) * 0.05, 0.45, suave)
          const pula = Math.abs(Math.sin(Math.max(0, T - ti) * 6 + i * 0.4)) * (16 * lanca * (1 - larga) + 18 * (esq ? l1 : 0))
          return (
            <g key={x}>
              {s > 0 && some < 1 ? <g transform={`translate(${x} ${1130 + (1 - s) * 420 - pula + some * 420})`}>
                <path d="M 46 40 L 46 -250 M 46 -300 L 32 -246 L 60 -246 Z" transform={`translate(0 ${-lanca * 70 + larga * 480})`} stroke="#111" fill="#D5DAE4" strokeWidth={10} strokeLinejoin="round" />
                <Boneco x={0} y={0} s={1.05} cor={esq && l1 > 0.5 ? '#7A4E0C' : '#2A3568'} pose={lanca > 0.4 ? 'bracos' : 'pe'} />
              </g> : null}
              {!esq && l2 > 0 ? <g transform={`translate(${x} ${1085 + (1 - P(t2 + (i % 4) * 0.07, 0.45, quica)) * 420}) scale(-1 1)`}><Boneco x={0} y={0} s={1.12} cor="#0D0B1C" pose="joelho" giro={Math.sin(T * 1.8 + i) * 4}><circle cx={14} cy={-128} r={25} fill="none" stroke={i % 2 ? OURO : ROXO} strokeWidth={5} /></Boneco></g> : null}
            </g>
          )
        })}
      </Desenho>
      <Texto x={290} y={600} tam={92} o={l1} dy={(1 - l1) * 60}>{campos.lado1}</Texto>
      <Texto x={1635} y={600} tam={92} o={l2} dy={(1 - l2) * 60} claro>{campos.lado2}</Texto>
    </Pagina>
  )
}
