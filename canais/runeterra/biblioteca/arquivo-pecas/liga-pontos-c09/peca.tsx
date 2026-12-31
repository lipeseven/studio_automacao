import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, OURO, pag, Pagina, Pt, Quadro, quica, Risca, solta, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Ligue os pontos',
  descricao: 'Pontos numerados são ligados à mão até formar um sol, que acende com a palavra da resposta; dele sai um raio que ilumina o quadro escuro do personagem. Para deduções e ligações entre histórias.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), lugar: txt('Pista escrita no alto'), tempoLugar: num('Pista entra em (s)', 0.66), tempoLiga: num('Liga os pontos em (s)', 1.24), resposta: txt('Resposta'), tempoResposta: num('Resposta entra em (s)', 2.62), tempoRaio: num('O raio sai em (s)', 4.12), nome: txt('Nome no quadro'), tempoNome: num('O quadro acende em (s)', 4.58) },
}

const PONTOS: Pt[] = Array.from({ length: 12 }, (_, i) => { const g = (i / 12) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 158 : 262; return [520 + Math.cos(g) * r, 585 + Math.sin(g) * r] })

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLiga ?? 1.24, tr = campos.tempoResposta ?? 2.62, tn = campos.tempoNome ?? 4.58, raio = campos.tempoRaio ?? 4.12
  const lugar = P(campos.tempoLugar ?? 0.66, 0.4, quica), acende = P(tr, 0.35, quica), k = P(raio, Math.max(0.15, tn - raio), suave), luz = P(tn, 0.3), passo = Math.max(0.05, (tr - tl - 0.25) / 12)
  const gira = Math.sin(T * 1.3) * 3, pulsa = 1 + acende * (0.03 + Math.sin(T * 6) * 0.025) + abalo(tr, 0.05)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={540} y={225} tam={92} o={lugar} dy={(1 - lugar) * 70}>{campos.lugar}</Texto>
      <Desenho>
        <g transform={`translate(520 585) rotate(${gira}) scale(${pulsa}) translate(-520 -585)`}>
          <polygon points={PONTOS.map((p) => p.join(',')).join(' ')} fill={OURO} opacity={Math.min(1, acende)} />
          {PONTOS.map((p, i) => <Traco key={i} de={p} ate={PONTOS[(i + 1) % 12]} s={i + 2} q={P(tl + i * passo, passo * 1.15, solta)} w={13} />)}
          {PONTOS.map(([x, y], i) => { const q = P(i * 0.045, 0.3, quica), g = (i / 12) * Math.PI * 2 - Math.PI / 2, f = i % 2 ? -46 : 50; return <g key={i} transform={`translate(${x} ${y}) scale(${q * (1 + Math.max(0, abalo(tl + i * passo, 0.5)))})`}><circle r={16} fill="#111" /><text x={Math.cos(g) * f} y={Math.sin(g) * f + 14} textAnchor="middle" fontSize={42} fontWeight={700} fill="#111" opacity={1 - Math.min(1, acende)} style={{ fontFamily: 'inherit' }}>{i + 1}</text></g> })}
          <circle cx={520} cy={585} r={70 * acende} fill="#FFF3C0" stroke="#111" strokeWidth={9} opacity={Math.min(1, acende * 3)} />
        </g>
        <Risca d="M 600 590 Q 840 430 1090 560" q={k} cor="#111" w={52} o={1 - luz * 0.99} /><Risca d="M 600 590 Q 840 430 1090 560" q={k} cor={OURO} w={34} o={1 - luz * 0.99} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1050} y={160} w={730} h={800} filtro={`brightness(${mix(0.2, 1, luz)}) saturate(${mix(0.2, 1.1, luz)})`} transform={`translateX(${abalo(tn, 18)}px) rotate(${Math.sin(T * 1.1) * 0.7}deg) scale(${1 + Math.max(0, luz * (1 - P(tn + 0.1, 0.5))) * 0.05})`}
        dentro={<div style={{ position: 'absolute', inset: 0, background: '#FFE79A', opacity: luz * (1 - P(tn + 0.05, 0.45)) * 0.8 }} />} />
      <Texto x={520} y={960} tam={124} o={acende} dy={(1 - acende) * 110}>{campos.resposta}</Texto>
      <Texto x={1415} y={870} tam={130} claro o={luz} dy={(1 - P(tn, 0.4, quica)) * 110}>{campos.nome}</Texto>
    </Pagina>
  )
}
