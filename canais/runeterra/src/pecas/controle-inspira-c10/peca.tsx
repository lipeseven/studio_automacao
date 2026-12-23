import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Desenho, naTela, num, pousa, quica, rnd, Tela, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Solta os fios',
  descricao: 'Tela cheia: uma palavra pendurada por fios de marionete despenca quando os fios se rompem, e outra sobe com a luz que sai das mãos do personagem. Para trocar o mando pelo exemplo.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.778), luzX: num('Mãos X', 0.645), luzY: num('Mãos Y', 0.36), antes: txt('Palavra pendurada', 'controle'), tempoAntes: num('Palavra pendurada em (s)', 0.36), tempoRompe: num('Os fios se rompem em (s)', 0.86), depois: txt('Palavra que sobe', 'inspiração'), tempoDepois: num('Palavra que sobe em (s)', 1.1) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [lx, ly] = naTela(a, campos.proporcao ?? 1.778)(campos.luzX ?? 0.645, campos.luzY ?? 0.36)
  const fios = P(0.02, 0.35, quica), entra = P(campos.tempoAntes, 0.3, quica), rompe = P(campos.tempoRompe, 0.75, cai), some = P(campos.tempoRompe, 0.3), sobe = P(campos.tempoDepois, 0.6, pousa)
  const gira = Math.sin(T * 6) * 2.5 * (1 - some)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${0.85 + 0.25 * sobe})`}>
      <Desenho>{[210, 380, 550, 700].map((x, i) => <path key={i} d={`M ${x} -20 Q ${x + some * (i % 2 ? 60 : -60)} ${120 - some * 40} ${x + gira * 3 + some * (i % 2 ? 90 : -90)} ${-20 + fios * 300 - some * 230}`} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" />)}</Desenho>
      <Texto x={455} y={345} tam={142} claro o={entra} dy={(1 - entra) * -300 + rompe * 950} giro={gira + rompe * 34}>{campos.antes}</Texto>
      <Brilho x={lx} y={ly} r={150 + sobe * 420} o={0.25 + sobe * 0.55 + 0.05 * Math.sin(T * 7)} cor="255,196,90" />
      <Desenho>{Array.from({ length: 30 }, (_, i) => { const t = (T * (0.4 + rnd(i) * 0.5) + rnd(i + 40)) % 1; return <circle key={i} cx={lx + (rnd(i + 3) - 0.5) * (300 + 1500 * sobe)} cy={ly + 420 - t * 900} r={3 + rnd(i + 9) * 7} fill="#FFE2A0" opacity={Math.sin(t * Math.PI) * (0.25 + 0.75 * sobe)} /> })}</Desenho>
      <Texto x={490} y={590} tam={146} claro o={sobe} dy={(1 - sobe) * 420}>{campos.depois}</Texto>
    </Tela>
  )
}
