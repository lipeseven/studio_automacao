import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, mix, num, pag, Pagina, Pt, Quadro, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'A luz apaga e vira monstro',
  descricao: 'O quadro de alguém vai para o centro enquanto riscos de contagem marcam os anos dos dois lados; a luz em volta da pessoa míngua e apaga, olhos vermelhos se abrem no escuro e o quadro cresce até a tela cheia com o monstro. Para quedas e transformações sombrias.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem era'), nome: txt('Nome de quem era'), ...cam('2', 'No que virou'), ...cam('3', 'Quadro vizinho que sai (opcional)'),
    tempoContagem: num('Os riscos de contagem começam em (s)', 0.5), tempoMingua: num('A luz começa a minguar em (s)', 2.4), tempoApaga: num('A luz apaga em (s)', 3), tempoOlhos: num('Os olhos se abrem em (s)', 4), tempoVira: num('O monstro toma a tela em (s)', 4.5),
  },
}

const GRUPOS: Pt[] = [[130, 300], [330, 480], [130, 690], [1430, 300], [1630, 480], [1430, 690]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const tc = campos.tempoContagem ?? 0.5, tm = campos.tempoMingua ?? 2.4, ta = campos.tempoApaga ?? 3, to = campos.tempoOlhos ?? 4, tv = campos.tempoVira ?? 4.5
  const centro = P(0, 0.6, suave), mingua = P(tm, Math.max(0.2, ta - tm), suave), apaga = P(ta, 0.35), abre = P(to, 0.3), g = P(tv, 0.5, suave), vira = P(tv, 0.35)
  const x = mix(mix(170, 565, centro), 0, g), w = mix(790, 1920, g), h = mix(780, 1080, g), y = mix(150, 0, g)
  const pisca = T < ta ? 1 - 0.35 * Math.max(0, Math.sin(T * 31)) * mingua : 1
  const olho = (lado: number) => <path d={`M ${lado * 34} 14 L ${lado * 150} -44 Q ${lado * 128} 30 ${lado * 34} 14 Z`} fill="#FF2338" />
  return (
    <Pagina campos={campos} identidade={identidade} T={T} some={Math.min(1, g * 2)}>
      <Desenho>
        <g opacity={1 - P(ta, 0.7, suave)}>
          {GRUPOS.map(([gx, gy], i) => [0, 1, 2, 3, 4].map((k) => {
            const q = P(tc + i * 0.3 + k * 0.055, 0.1)
            return <Traco key={`${i}${k}`} de={k < 4 ? [gx + k * 38, gy] : [gx - 26, gy + 108]} ate={k < 4 ? [gx + k * 38 - 6, gy + 130] : [gx + 142, gy + 22]} q={q} s={i * 5 + k + 1} w={11} />
          }))}
        </g>
      </Desenho>
      {campos.imagem3 && centro < 1 ? <Quadro src={campos.imagem3} a={c} x={960 + centro * 1050} y={150} w={790} h={780} /> : null}
      <Quadro src={campos.imagem} a={a} x={x} y={y} w={w} h={h} raio={10 * (1 - g)} borda={1 - g} transform={`translate(${abalo(ta, 7)}px, 0)`} filtro={`grayscale(${apaga}) brightness(${((1 + 0.1 * (1 - mingua)) * pisca * (1 - mingua * 0.35) * (1 - apaga * 0.9)).toFixed(3)})`} dentro={<>
        <Brilho x={w / 2} y={h * 0.5} r={(560 - mingua * 400) * (1 + Math.sin(T * 4) * 0.04)} o={(0.42 * (1 - apaga)) * pisca} />
        <div style={{ position: 'absolute', inset: 0, opacity: vira }}><Quadro src={campos.imagem2} a={b} x={0} y={0} w={w} h={h} borda={0} raio={0} /></div>
        {abre > 0 && vira < 1 ? <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><g transform={`translate(${w / 2} ${h * 0.38}) scale(${1 + g * 0.8} ${abre * (1 + g * 0.8)})`} opacity={1 - vira} style={{ filter: 'drop-shadow(0 0 22px #FF2338)' }}>{olho(-1)}{olho(1)}</g></svg> : null}
      </>} />
      <Texto x={mix(565, 960, centro)} y={985} tam={56} o={1 - P(ta, 0.7, suave)}>{campos.nome}</Texto>
    </Pagina>
  )
}
