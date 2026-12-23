import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, CORACAO, Desenho, Estrela, Menina, mix, Monte, num, pag, Pagina, pousa, Pt, Quadro, quica, Risca, suave, Traco, useArte, useCena, VERMELHO } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Coração inteiro',
  descricao: 'Constelações em forma de gente sobem do cume com um coração no peito; depois a seta da menina para a montanha murcha, a da montanha para a menina também, e a montanha se afasta. Para escolhas que não são de verdade.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoEstrelas: num('As constelações sobem em (s)', 1.08), tempoCoracao: num('Os corações acendem em (s)', 2.46), tempoSeta1: num('Seta da menina em (s)', 3.8), tempoNega1: num('A seta da menina cai em (s)', 4.46), tempoSeta2: num('Seta da montanha em (s)', 6.42), tempoNega2: num('A seta da montanha cai em (s)', 7.04) },
}

const CORPO: Pt[] = [[0, -78], [0, -40], [-52, -66], [50, -74], [0, 14], [-32, 78], [34, 76]]
const LIGA = [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [4, 6]]
const LUGAR: Pt[] = [[375, 330], [610, 232], [850, 330]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEstrelas ?? 1.08, n1 = campos.tempoNega1 ?? 4.46, n2 = campos.tempoNega2 ?? 7.04
  const monte = P(0.05, 0.55, quica), men = P(0.35, 0.45, quica), triste = P(n1 + 0.1, 0.6, suave), afasta = P(n2 + 0.1, 0.9, suave), nao = Math.sin(P(n2, 0.8) * Math.PI * 5) * (1 - P(n2, 0.8)) * 16
  const seta = (d: string, ponta: string, t0: number | undefined, tn: number, pivo: string) => {
    const q = P(t0, tn - (t0 ?? 0), suave), murcha = P(tn, 0.7, cai)
    return q > 0 && murcha < 1 ? <g transform={`translate(0 ${murcha * 260}) rotate(${murcha * 46} ${pivo})`} opacity={1 - murcha * murcha}><Risca d={d} q={q} w={15} /><Risca d={ponta} q={P(tn - 0.14, 0.14)} w={15} /></g> : null
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[50, 986]} ate={[1130, 982]} q={P(0, 0.4)} s={3} />
        <g transform={`translate(${640 + nao + afasta * 60} ${982 + (1 - monte) * 700}) scale(0.87) rotate(${afasta * 3})`}><Monte cor={afasta > 0 ? '#343A5A' : '#3A4163'} /></g>
        <rect x={0} y={992} width={1160} height={100} fill={identidade.paleta.fundo ?? '#fff'} />
        {LUGAR.map(([lx, ly], i) => {
          const q = P(te + i * 0.28, 0.85, pousa), cor = P((campos.tempoCoracao ?? 2.46) + i * 0.14, 0.35, quica), linhas = P(te + i * 0.28 + 0.4, 0.5)
          return q > 0 ? (
            <g key={i} transform={`translate(${mix(640, lx, q)} ${mix(520, ly, q) + Math.sin(T * 1.8 + i * 2) * 7}) scale(${1.02 * q})`}>
              {LIGA.map(([m, n], k) => <Risca key={k} d={`M ${CORPO[m][0]} ${CORPO[m][1]} L ${CORPO[n][0]} ${CORPO[n][1]}`} q={linhas} w={6} />)}
              {CORPO.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y}) scale(${(k ? 0.36 : 0.56) * (1 + 0.12 * Math.sin(T * 5 + k + i))})`}><Estrela /></g>)}
              {cor > 0 ? <path d={CORACAO} transform={`translate(0 -20) scale(${0.68 * cor * (1 + 0.08 * Math.sin(T * 7))})`} fill={VERMELHO} stroke="#111" strokeWidth={6} strokeLinejoin="round" /> : null}
            </g>
          ) : null
        })}
        {seta('M 190 800 Q 270 660 420 690', 'M 372 650 L 424 690 L 374 730', campos.tempoSeta1 ?? 3.8, n1, '190 800')}
        {seta('M 560 560 Q 330 520 200 730', 'M 192 668 L 198 734 L 256 706', campos.tempoSeta2 ?? 6.42, n2, '560 560')}
        <Menina x={130} y={980 + (1 - men) * 400} s={0.92} sy={0.92 - triste * 0.06} giro={triste * 9 + Math.sin(T * 2) * 1.5} linha="#fff" pose={T > te && T < n1 ? 'bracos' : 'pe'} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1200} y={195} w={610} h={780} transform={`translateY(${(1 - P(0, 0.75, pousa)) * -1050 + Math.sin(T * 1.5) * 6}px) rotate(${-Math.sin(P(campos.tempoSeta1, 0.8) * Math.PI) * 2}deg)`} />
    </Pagina>
  )
}
