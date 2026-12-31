import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Tela, Texto, Traco, cam, mix, num, quica, rnd, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Água que sobe na cena',
  descricao: 'Arte em tela cheia: uma palavra é riscada e perdoada, outra entra, a câmera vai ao rosto com um rótulo e, no fim, um lago sobe e deixa o personagem com água pela cintura, com o nome do lugar boiando.',
  motor: 'remotion',
  campos: {
    ...cam(),
    palavra1: txt('Palavra riscada'), tempoPalavra1: num('Palavra riscada entra em (s)', 0.4), tempoRisca: num('É riscada em (s)', 0.85),
    palavra2: txt('Palavra 2'), tempoPalavra2: num('Palavra 2 em (s)', 1.5), tempoSaem: num('As duas saem em (s)', 2.9),
    rotulo: txt('Rótulo do personagem'), tempoRotulo: num('Rótulo em (s)', 3.8), tempoAgua: num('A água sobe em (s)', 4.8), nivel: num('Altura final da água (0 = alto, 1 = pé)', 0.56),
    lugar: txt('Nome do lugar'), tempoLugar: num('Nome do lugar em (s)', 5.4),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const p1 = P(campos.tempoPalavra1, 0.35, quica), r = P(campos.tempoRisca, 0.35), p2 = P(campos.tempoPalavra2, 0.4, quica), some = P(campos.tempoSaem, 0.7, suave)
  const rot = P(campos.tempoRotulo, 0.4, quica), agua = P(campos.tempoAgua, 0.95, quica), sai = P(campos.tempoAgua, 0.7, suave), l = P(campos.tempoLugar, 0.45, quica)
  const nivel = mix(1190, 1080 * (campos.nivel ?? 0.56), agua)
  const onda = (dy: number, f: number, v: number) => { let d = `M -20 1120 L -20 ${nivel + dy}`; for (let x = 0; x <= 1960; x += 40) d += ` L ${x} ${(nivel + dy + Math.sin(x * f + T * v) * 15 + Math.sin(x * f * 2.3 - T * v * 0.7) * 7).toFixed(1)}`; return `${d} L 1960 1120 Z` }
  return (
    <Tela src={campos.imagem} a={a} dy={Math.sin(T * 2.2) * 8 * agua}>
      <Texto x={480} y={360} tam={170} claro o={p1 * (1 - some)} dy={(1 - p1) * -100 - some * 50} giro={r * -4}>{campos.palavra1}</Texto>
      <Desenho><g opacity={1 - some}><Traco de={[285, 395]} ate={[690, 325]} q={r * 2} s={2} cor="#D62828" w={22} /><Traco de={[690, 385]} ate={[295, 345]} q={r * 2 - 1} s={6} cor="#D62828" w={22} /></g></Desenho>
      <Texto x={560} y={610} tam={104} claro o={p2 * (1 - some)} dy={(1 - p2) * 80 - some * 50}>{campos.palavra2}</Texto>
      <Texto x={560} y={880} tam={150} claro o={rot * (1 - sai)} dy={(1 - rot) * 90 + sai * 60}>{campos.rotulo}</Texto>
      {agua > 0 ? (
        <Desenho>
          <path d={onda(-26, 0.0062, 2.4)} fill="#2E7C86" opacity={0.55} />
          <path d={onda(0, 0.0074, -3)} fill="#12444F" opacity={0.86} stroke="#CFEFF2" strokeWidth={8} />
          {Array.from({ length: 14 }, (_, i) => { const c = (T * (0.35 + rnd(i) * 0.4) + rnd(i + 5)) % 1; return <circle key={i} cx={rnd(i + 11) * 1920 + Math.sin(T * 3 + i) * 10} cy={mix(1090, nivel + 40, c)} r={6 + rnd(i + 2) * 12} fill="none" stroke="#BFE6EA" strokeWidth={4} opacity={0.7 * (1 - c)} /> })}
        </Desenho>
      ) : null}
      <Texto x={760} y={nivel + 215 + Math.sin(T * 3) * 10} tam={190} claro o={l} dy={(1 - l) * 160} giro={Math.sin(T * 2.4) * 1.6}>{campos.lugar}</Texto>
    </Tela>
  )
}
