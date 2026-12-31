import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { Boneco, C, cam, Desenho, Espada, num, OURO, pag, Pagina, quica, Quadro, ROXO, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Acordo e bifurcação com boneco à frente',
  descricao: 'Dois anéis se entrelaçam num acordo e um caminho desenhado se divide: embaixo a espada, em cima o quadro de quem salva. Um condenado anda, se arrepende e sobe, passando na frente do quadro. Para tréguas com condição.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Quem recupera', padrao: '' }, ...cam(), acordo: txt('Palavra do acordo'), tempoAcordo: num('Os anéis se unem em (s)', 3), condicao: txt('Condição'), tempoCondicao: num('O arrependido muda de cor em (s)', 4.4), tempoSobe: num('Ele sobe até o quadro em (s)', 6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAcordo ?? 3, tc = campos.tempoCondicao ?? 4.4
  const entra = P(0, 0.5, quica), aprox = P(0.4, Math.max(0.6, ta - 0.4), suave), une = P(ta, 0.4, quica), rota = P(ta + 0.3, 0.8), anda = P(ta + 0.5, Math.max(0.4, tc - ta - 0.3), suave), muda = P(tc, 0.5), sobe = P(campos.tempoSobe, 1.3, suave), cond = P(tc, 0.4, quica)
  const px = 150 + anda * 560 + sobe * 390, py = 960 - Math.sin(sobe * Math.PI * 0.5) * 200, andando = (anda > 0 && anda < 1) || (sobe > 0 && sobe < 1)
  const gira = Math.sin(T * 2) * 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g fill="none" strokeWidth={34}>
          {[-1, 1].map((m) => { const x = 560 + m * (64 + (1 - aprox) * 330 - (1 - une) * -40); return <g key={m} transform={`translate(${x} ${350 + m * gira})`}><circle r={104 * entra} stroke="#111" strokeWidth={48} /><circle r={104 * entra} stroke={m < 0 ? OURO : ROXO} /></g> })}
          {/* Trecho do anel dourado que passa por cima: é o que entrelaça os dois. */}
          <path d="M 523 250 A 104 104 0 0 1 588 301" transform={`translate(${-(1 - aprox) * 330} ${-gira})`} stroke={OURO} opacity={une} />
        </g>
        <path opacity={rota > 0 ? 1 : 0} d={caminhoDoTraco([90, 990], [740, 990], 2, rota)} stroke="#111" strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d="M 740 990 Q 900 960 960 850 Q 1010 770 1120 768" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(ta + 0.9, 0.6)} opacity={rota > 0.9 ? 1 : 0} stroke={muda > 0.3 ? '#E0A21A' : '#111'} strokeWidth={13 + muda * 7} fill="none" strokeLinecap="round" />
        <path d="M 740 990 Q 1080 1008 1360 990" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(ta + 0.9, 0.6)} opacity={rota > 0.9 ? 1 - muda * 0.6 : 0} stroke="#111" strokeWidth={13} fill="none" strokeLinecap="round" />
        <g transform={`translate(1470 ${990 + (1 - P(ta + 1.2, 0.4, quica)) * 300}) rotate(90) scale(0.66)`} opacity={1 - muda * 0.55}><Espada cor="#D5DAE4" /></g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1060} y={150} w={700} h={560} transform={`translateX(${(1 - entra) * 1000}px) scale(${1 + 0.035 * P((campos.tempoSobe ?? 6) + 1, 0.4, quica)})`} />
      {/* O boneco fica num desenho próprio, depois do quadro, para passar na frente da arte e da borda. */}
      <Desenho>
        <Boneco x={px} y={py + 22} s={0.95} cor={muda > 0.5 ? '#C98A1E' : '#6A6A74'} passo={andando ? Math.sin(T * 13) * 26 || 1 : 0} giro={andando ? 6 : 0} pose={muda > 0.5 && !andando ? 'bracos' : 'pe'} o={rota} />
      </Desenho>
      <Texto x={560} y={555} tam={104} o={une} dy={(1 - une) * 50}>{campos.acordo}</Texto>
      <Texto x={520} y={735} tam={62} o={cond} dy={(1 - cond) * 40}>{campos.condicao}</Texto>
    </Pagina>
  )
}
