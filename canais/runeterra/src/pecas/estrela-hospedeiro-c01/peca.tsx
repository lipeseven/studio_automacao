import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, Elmo, Estrela, mix, num, OURO, pag, Pagina, pousa, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Estrela que ganha corpo',
  descricao: 'Um letreiro largo desce do alto e solta uma estrela, de onde saem dois símbolos (elmo e balança) com as ideias que ela representa; depois um mortal sobe num quadro, a estrela desce e se encaixa nele, e a arte ganha cor. Para explicar Aspecto e hospedeiro.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Letreiro'), ...cam('2', 'Mortal'),
    rotulo: txt('Nome da estrela'), tempoRotulo: num('A estrela sai do letreiro em (s)', 1.62),
    ideia1: txt('Ideia do elmo'), tempoIdeia1: num('Elmo em (s)', 4.06), ideia2: txt('Ideia da balança'), tempoIdeia2: num('Balança em (s)', 4.82),
    tempoMortal: num('O mortal sobe em (s)', 5.52), tempoUne: num('A estrela desce e se une em (s)', 7.4), rotulo2: txt('Nome sobre o mortal'), tempoRotulo2: num('Nome do mortal em (s)', 7.76), fecho: txt('Palavra final'), tempoFecho: num('Palavra final em (s)', 8.58),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tr = campos.tempoRotulo ?? 1.62, t1 = campos.tempoIdeia1 ?? 4.06, t2 = campos.tempoIdeia2 ?? 4.82, tm = campos.tempoMortal ?? 5.52, tu = campos.tempoUne ?? 7.4
  const faixa = P(0, 0.85, pousa), nasce = P(tr - 0.45, 0.9, pousa), rot = P(tr, 0.4, quica), volta = P(tm, 0.8, suave), sobe = P(tm, 0.5, quica), une = P(tu - 0.15, 0.6, suave), luz = P(tu + 0.35, 0.5), m = P(campos.tempoRotulo2 ?? 7.76, 0.4, quica), f = P(campos.tempoFecho ?? 8.58, 0.45, quica)
  const ey = mix(mix(mix(230, 545, nasce), 428, volta), 730, une) + Math.sin(T * 2.2) * 9 * (1 - une)
  const encaixe = T > tu + 0.4 ? Math.exp(-(T - tu - 0.4) * 5) * Math.sin((T - tu - 0.4) * 24) : 0
  const ideia = (t: number, lado: number, texto: string, desenho: React.ReactNode) => {
    const q = P(t - 0.12, 0.7, pousa), x = mix(960, 960 + lado * 540, q), y = mix(545, 575, q) - volta * 900
    return q > 0 ? { linha: <Risca key={lado} d={`M ${960 + lado * 80} 545 Q ${960 + lado * 230} ${490 + Math.sin(T * 2) * 14} ${960 + lado * 385} 560`} q={P(t - 0.1, 0.4) * (1 - P(tm, 0.3))} w={9} />, corpo: <g key={lado} transform={`translate(${x} ${y + Math.sin(T * 2 + lado) * 9}) rotate(${Math.sin(T * 1.6 + lado) * 3}) scale(${0.3 + 0.7 * q})`}>{desenho}</g>, nome: <Texto key={lado} x={960 + lado * 540} y={790 - volta * 900} tam={104} o={P(t, 0.35)} dy={(1 - P(t, 0.4, quica)) * -70}>{texto}</Texto> } : null
  }
  const pende = Math.sin(T * 2.4) * 9
  const i1 = ideia(t1, -1, campos.ideia1, <g transform="scale(1.12)"><Elmo /></g>)
  const i2 = ideia(t2, 1, campos.ideia2, (
    <g fill="none" stroke="#111" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round">
      <path d="M 0 -110 L 0 96 M -62 108 Q 0 78 62 108" />
      <g transform={`translate(0 -96) rotate(${pende})`}><path d="M -124 0 L 124 0" /></g>
      {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 122} ${-96 + k * pende * 2.1})`}><path d="M 0 0 L -44 92 M 0 0 L 44 92" strokeWidth={6} /><path d="M -56 92 Q 0 146 56 92 Z" fill={OURO} /></g>)}
      <circle cy={-112} r={14} fill={OURO} />
    </g>
  ))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>{i1?.linha}{i2?.linha}{i1?.corpo}{i2?.corpo}</Desenho>
      {i1?.nome}{i2?.nome}
      <Quadro src={campos.imagem2} a={b} x={590} y={520} w={740} h={440} transform={`translateY(${(1 - sobe) * 640 + encaixe * 22}px)`} filtro={`sepia(${luz * 0.8}) saturate(${1 + luz * 1.7}) brightness(${0.82 + luz * 0.3})`}
        dentro={<Brilho x={370} y={210} r={430} o={luz * (0.42 + 0.1 * Math.sin(T * 6))} />} />
      <Quadro src={campos.imagem} a={a} x={250} y={150} w={1420} h={194} transform={`translateY(${(faixa - 1) * 420 + Math.sin(T * 1.5) * 4}px)`}
        dentro={<div style={{ position: 'absolute', top: 0, bottom: 0, width: 200, left: ((T * 430) % 2400) - 300, transform: 'skewX(-20deg)', background: 'linear-gradient(90deg, rgba(255,240,190,0), rgba(255,240,190,0.4), rgba(255,240,190,0))' }} />} />
      {nasce > 0 ? <Desenho><g transform={`translate(960 ${ey}) rotate(${Math.sin(T * 1.8) * 8}) scale(${nasce * mix(mix(1.9, 1.55, volta), 0.6, une) * (1 + Math.sin(T * 5) * 0.03)})`} opacity={1 - P(tu + 0.4, 0.25)}><Estrela /></g></Desenho> : null}
      <Texto x={960} y={715 - volta * 500} tam={96} o={rot * (1 - P(tm, 0.6))} dy={(1 - rot) * -80}>{campos.rotulo}</Texto>
      <Texto x={960} y={892} tam={96} claro o={m} dy={(1 - m) * 90}>{campos.rotulo2}</Texto>
      <Texto x={960} y={1016} tam={92} o={f} dy={(1 - f) * 90}>{campos.fecho}</Texto>
    </Pagina>
  )
}
