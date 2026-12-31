import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Balao, Coracao, Desenho, Mae, Menina, Pagina, Quadro, Traco, cam, limita, mix, num, pag, quica, suave, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Chama a família',
  descricao: 'Página branca: risquinhos de contagem mostram um hábito que se repete; o balão de fala do personagem os empurra para fora e, dentro dele, a esposa e a filha aparecem quando são chamadas, com o lugar do nome em branco. Para quem lembra por quem luta.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoRiscos: num('Riscos de contagem em (s)', 0.34), tempoBalao: num('O balão abre em (s)', 2.66), tempoEsposa: num('A esposa aparece em (s)', 3.3), tempoFilha: num('A filha aparece em (s)', 3.94), tempoNome: num('Os nomes em branco em (s)', 4.4), tempoLembra: num('Coração em (s)', 5.24) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRiscos ?? 0.34, tb = campos.tempoBalao ?? 2.66, entra = P(0, 0.45, quica), bal = P(tb, 0.5, quica), sai = P(tb - 0.1, 0.55, suave)
  const mae = P(campos.tempoEsposa, 0.45, quica), filha = P(campos.tempoFilha, 0.45, quica), nome = P(campos.tempoNome, 0.4, quica), lembra = P(campos.tempoLembra, 0.4, quica)
  const passo = (tb - tr - 0.4) / 10, fala = T > tb && T < tb + 2 ? Math.abs(Math.sin(T * 9)) * 8 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1120} y={200} w={700} h={720} transform={`translate(${(1 - entra) * 900}px, ${-fala}px) rotate(${1.2 + Math.sin(T * 1.6) * 0.5}deg)`} />
      <Desenho>
        <g transform={`translate(${-sai * 1200} 0) rotate(${-sai * 14} 560 560)`}>
          {[0, 1].map((g) => Array.from({ length: 5 }, (_, i) => {
            const q = limita((T - tr - (g * 5 + i) * passo) / 0.16), x = 250 + g * 400 + i * 62
            const [de, ate]: [Pt, Pt] = i < 4 ? [[x, 420], [x - 8, 700]] : [[210 + g * 400, 650], [490 + g * 400, 470]]
            return <Traco key={`${g}${i}`} de={de} ate={ate} q={q} s={g * 9 + i + 1} w={20} />
          }))}
        </g>
        <Balao x={110} y={240} w={910} h={600} tx={900} ponta={[1090, 930]} q={bal}>
          <g transform={`translate(0 ${-lembra * 14})`}>
            {mae > 0 ? <Mae x={390} y={720} s={1.65 * mae} giro={Math.sin(T * 2.2) * 2.5} /> : null}
            {filha > 0 ? <Menina x={720} y={720 - Math.abs(Math.sin(T * 5)) * 14} s={1.15 * filha} pose="bracos" giro={Math.sin(T * 4) * 4} /> : null}
          </g>
          {nome > 0 ? [390, 720].map((x) => <path key={x} transform={`translate(${x} 772) scale(${nome})`} d="M -120 -30 L 120 -33 L 122 32 L -121 30 Z" fill="#fff" stroke="#111" strokeWidth={7} strokeDasharray="20 16" strokeDashoffset={-T * 30} strokeLinecap="round" />) : null}
          <Coracao x={560} y={400} s={lembra * (0.8 + Math.sin(T * 9) * 0.06)} />
        </Balao>
        {/* Fio que liga o coração do balão ao peito de quem chama. */}
        {lembra > 0 ? <path d="M 640 400 Q 900 300 1240 560" fill="none" stroke="#C8324A" strokeWidth={9} strokeLinecap="round" strokeDasharray="4 28" strokeDashoffset={-T * 110} opacity={mix(0, 1, limita(lembra))} /> : null}
      </Desenho>
    </Pagina>
  )
}
