import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OlhoFenda, Tela, Texto, Traco, cam, mix, naTela, num, quica, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Portal que vira olho incomodado',
  descricao: 'Arte de um portal redondo em tela cheia: a câmera recua, olhos se abrem no escuro em volta, e pálpebras pesadas descem sobre o portal, que vira um olho irritado encarando a palavra que o incomoda, até riscá-la.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.846), portalX: num('Portal: X na arte (0 a 1)', 0.45), portalY: num('Portal: Y na arte (0 a 1)', 0.45),
    tempoOlhos: num('Olhos em volta se abrem em (s)', 0.88), nome: txt('Nome'), tempoNome: num('Nome em (s)', 1.38), tempoNomeSai: num('Nome sai em (s)', 2.6),
    tempoIncomoda: num('As pálpebras descem em (s)', 3.34), alvo: txt('O que incomoda'), tempoAlvo: num('O que incomoda aparece em (s)', 5.56), tempoRisca: num('É riscado em (s)', 5.92),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5), [px, py] = naTela(a, campos.proporcaoArte || 1.846)(campos.portalX ?? 0.45, campos.portalY ?? 0.45)
  const ti = campos.tempoIncomoda ?? 3.34, tr = campos.tempoRisca ?? 5.92
  const bravo = P(ti, 0.7, quica), aperta = P(tr, 0.25, solta), pisca = Math.max(0, 1 - Math.abs(T - ti - 1.35) / 0.12)
  const vao = mix(mix(760, 235, bravo), 150, aperta) * (1 - pisca) + Math.sin(T * 2) * 5, tique = abalo(ti + 0.5, 10, 3) + abalo(tr, 16)
  const nome = P(campos.tempoNome, 0.4, quica), nomeSai = P(campos.tempoNomeSai, 0.75, suave), alvo = P(campos.tempoAlvo, 0.3, quica)
  const canto = mix(900, vao * 0.17, Math.min(1, bravo)) // os cantos descem de fora da tela junto com o meio
  const palpebra = (s: number) => `M -100 ${540 + s * 1200} L -100 ${py + s * canto} Q ${px - 420} ${py + s * vao * (s < 0 ? 0.75 : 1.1)} ${px} ${py + s * vao * (s < 0 ? 0.92 : 1.2)} Q ${px + 420} ${py + s * vao * 1.05} 2020 ${py + s * canto} L 2020 ${540 + s * 1200} Z`
  return (
    <Tela src={campos.imagem} a={a} dx={tique} dy={Math.sin(T * 0.9) * 6}>
      <Desenho>
        {bravo > 0 ? [-1, 1].map((s) => <path key={s} d={palpebra(s)} fill="#0C0620" stroke="#000" strokeWidth={16} strokeLinejoin="round" />) : null}
        {bravo > 0 ? <path d={`M ${px - 640} ${py - vao * 0.95 - 90} Q ${px - 200} ${py - vao * 1.2 - 60} ${px + 60} ${py - vao * 1.05 - 40 + bravo * 30}`} fill="none" stroke="#3B1E63" strokeWidth={26} strokeLinecap="round" opacity={bravo} /> : null}
        {[[210, 190, 92], [1690, 210, 112], [1610, 700, 84], [250, 760, 104], [960, 110, 62], [1800, 480, 58]].map(([x, y, r], i) => {
          const pq = Math.sin(T * 1.7 + i * 2.3) > 0.985 ? 0.15 : 1
          return <OlhoFenda key={i} x={x} y={y} r={r} o={P((campos.tempoOlhos ?? 0.88) + i * 0.14, 0.15)} abre={P((campos.tempoOlhos ?? 0.88) + i * 0.14, 0.4, quica) * mix(1, 0.5, bravo) * pq} olhar={(960 - x) / 900} giro={bravo * (x < 960 ? 13 : -13)} />
        })}
      </Desenho>
      <Texto x={960} y={930} tam={156} claro o={nome * (1 - nomeSai)} dy={(1 - nome) * 90 + nomeSai * 60}>{campos.nome}</Texto>
      <Texto x={960} y={940} tam={140} claro o={alvo} esc={mix(0.5, 1, alvo) * (1 - aperta * 0.08)} dx={abalo(tr, 18)}>{campos.alvo}</Texto>
      <Desenho><Traco de={[540, 968]} ate={[1390, 912]} q={P(tr, 0.22)} s={8} w={34} /><Traco de={[540, 968]} ate={[1390, 912]} q={P(tr, 0.22)} s={8} w={20} cor="#D62828" /><Traco de={[1370, 965]} ate={[570, 925]} q={P(tr + 0.2, 0.22)} s={12} w={20} cor="#D62828" /></Desenho>
    </Tela>
  )
}
