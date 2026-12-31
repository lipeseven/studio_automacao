import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Olhos, Seta, Tela, Texto, cam, limita, mix, naTela, num, quica, rnd, suave, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Afoga na bebida, escoa no rumor',
  descricao: 'Tela cheia: a bebida sobe até cobrir a arte, com canecas boiando; quando o rumor chega ela escoa e revela a figura de quem se fala, com nome e seta; depois o chão escurece e olhos se abrem embaixo. Para quem sai do fundo do poço por causa de uma pista.',
  motor: 'remotion',
  campos: { ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778), tempoAfoga: num('A bebida cobre tudo em (s)', 1.22), tempoEscoa: num('A bebida escoa em (s)', 2.26), nome: txt('Nome da figura'), alvoX: num('Figura: X na arte (0 a 1)', 0.5), alvoY: num('Figura: Y na arte (0 a 1)', 0.4), tempoNome: num('Nome em (s)', 3.66), tempoOlhos: num('Olhos embaixo da terra em (s)', 4.64), tempoSobe: num('A escuridão sobe em (s)', 6.48) },
}

const Caneca = ({ x, y, giro, s }: { x: number; y: number; giro: number; s: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
    <path d="M 56 -40 Q 122 -44 116 10 Q 112 54 52 44" fill="none" strokeWidth={26} /><path d="M 56 -40 Q 122 -44 116 10 Q 112 54 52 44" fill="none" stroke="#A66A34" strokeWidth={11} />
    <path d="M -66 -72 L 66 -72 L 58 76 L -58 76 Z" fill="#A66A34" /><path d="M -64 -34 L 64 -34 M -60 38 L 60 38" stroke="#D9DDE4" strokeWidth={12} />
    <path d="M -76 -66 Q -70 -108 -30 -98 Q 0 -128 28 -98 Q 74 -108 76 -66 Q 40 -50 0 -64 Q -40 -48 -76 -66 Z" fill="#FFF6DC" />
  </g>
)

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEscoa ?? 2.26, sobe = P(0, (campos.tempoAfoga ?? 1.22) + 0.5, suave), escoa = P(te, 1.15, suave)
  const nivel = mix(mix(760, -130, sobe), 1280, escoa), bebado = sobe * (1 - escoa)
  const onda = (x: number) => nivel + Math.sin(x / 170 + T * 3) * 20 + Math.sin(x / 90 - T * 2.1) * 10
  let d = 'M -40 1200 '
  for (let x = -40; x <= 1960; x += 40) d += `L ${x} ${onda(x).toFixed(1)} `
  const [ax, ay] = naTela(a, campos.proporcaoArte || 1.7778)(campos.alvoX ?? 0.5, campos.alvoY ?? 0.4), nome = P(campos.tempoNome, 0.4, quica)
  const to = campos.tempoOlhos ?? 4.64, terra = P(to, 0.7, suave), morde = P(campos.tempoSobe, 0.7, suave), yt = 1130 - terra * 250 - morde * 210
  let chao = 'M -40 1300 '
  for (let i = 0; i <= 26; i++) chao += `L ${-40 + i * 80} ${(yt + (rnd(i + 3) - 0.5) * 80 + Math.sin(T * 2 + i) * 6).toFixed(1)} `
  return (
    <Tela src={campos.imagem} a={a} filtro={`blur(${(bebado * 7).toFixed(2)}px)`}>
      <Desenho>
        {escoa < 1 ? <>
          <path d={`${d}L 1960 1200 Z`} fill="#C9811E" opacity={0.88} /><path d={d.replace('M -40 1200 L', 'M')} fill="none" stroke="#FFF6DC" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
          {Array.from({ length: 26 }, (_, i) => { const u = (T * (0.3 + rnd(i) * 0.4) + rnd(i + 50)) % 1, x = rnd(i + 90) * 1920, y = 1100 - u * 1150; return y > onda(x) + 30 ? <circle key={i} cx={x + Math.sin(T * 3 + i) * 14} cy={y} r={8 + rnd(i + 7) * 16} fill="none" stroke="#FFE3A3" strokeWidth={5} /> : null })}
          {[[330, 1.2, 0], [1010, 1.5, 0.45], [1610, 1.25, 0.8]].map(([x, s, t0], i) => { const c = P(t0, 0.5, quica), afunda = Math.max(0, 210 - nivel); return <Caneca key={x} x={x + Math.sin(T * 1.3 + i) * 30} y={mix(-260, onda(x) + 10 + afunda * (1.1 + i * 0.45), c)} giro={Math.sin(T * 1.8 + i * 2) * 20 + i * 14 - 14} s={s} /> })}
        </> : null}
        <Seta de={[ax + 330, ay - 60]} ate={[ax + 105, ay - 6]} q={P((campos.tempoNome ?? 3.66) + 0.12, 0.4)} s={4} />
        {terra > 0 ? <>
          <path d={`${chao}L 2060 1300 Z`} fill={ABISMO} stroke="#000" strokeWidth={14} strokeLinejoin="round" />
          {Array.from({ length: 11 }, (_, i) => { const x = 110 + i * 172 + (rnd(i) - 0.5) * 60, y = yt + 120 + rnd(i + 20) * 90 + morde * (i % 2) * 130, pisca = Math.sin(T * 2.3 + i * 1.9) > 0.96 ? 0.1 : 1; return <Olhos key={i} x={x} y={y} s={0.85 + rnd(i + 30) * 0.6 + morde * 0.35} q={P(to + 0.25 + rnd(i + 40) * 0.9, 0.25) * pisca} cor={i % 3 ? '#D6469B' : '#B77BFF'} /> })}
        </> : null}
      </Desenho>
      <Texto x={ax + 590} y={ay - 90} tam={118} claro o={nome} esc={mix(1.4, 1, limita(nome))}>{campos.nome}</Texto>
    </Tela>
  )
}
