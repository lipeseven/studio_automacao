import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Corrente, Desenho, mix, num, pag, Pagina, Pt, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Rompe as correntes',
  descricao: 'O quadro força quatro correntes esticadas até elas arrebentarem e, na palavra, cresce até tomar a tela; a segunda palavra vem com um clarão. Para libertação e vingança.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), palavra1: txt('Palavra 1'), tempoPalavra1: num('Rompe em (s)', 0.94), palavra2: txt('Palavra 2'), tempoPalavra2: num('Clarão em (s)', 1.86), luzX: num('Clarão X na tela (0 a 1)', 0.32), luzY: num('Clarão Y na tela (0 a 1)', 0.5) },
}

const CANTOS: [Pt, Pt][] = [[[-60, 330], [470, 240]], [[1980, 250], [1450, 240]], [[-60, 1040], [470, 860]], [[1980, 1060], [1450, 860]]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const t1 = campos.tempoPalavra1 ?? 0.94, t2 = campos.tempoPalavra2 ?? 1.86
  const g = P(t1, 0.5, suave), f = Math.max(0, T - t1), forca = Math.min(1, T / Math.max(0.1, t1)) * (1 - g), p1 = P(t1, 0.35, quica), p2 = P(t2, 0.35, quica)
  const treme = Math.sin(T * 55) * 9 * forca, giro = Math.sin(T * 17) * 2.2 * forca
  return (
    <Pagina campos={campos} identidade={identidade} T={T} some={Math.min(1, g * 2.2)}>
      <Quadro src={campos.imagem} a={a} x={mix(460, 0, g)} y={mix(200, 0, g)} w={mix(1000, 1920, g)} h={mix(690, 1080, g)} raio={10 * (1 - g)} borda={1 - g} transform={`translate(${treme + abalo(t1, 10) * (1 - g)}px, ${treme * 0.5}px) rotate(${giro}deg)`} />
      <Desenho>
        {f < 1.1 ? CANTOS.map(([de, ate], i) => {
          const sx = Math.sign(de[0] - 960), sy = i < 2 ? -1 : 1
          if (f <= 0) return <Corrente key={i} de={de} ate={[ate[0] + treme, ate[1] + treme * 0.5]} q={1} arco={(1 - forca) * 24} />
          return <g key={i} transform={`translate(${sx * f * 900} ${sy * f * 260 + f * f * 900})`} opacity={Math.max(0, 1 - f * 0.9)}><Corrente de={de} ate={[mix(de[0], ate[0], 0.62), mix(de[1], ate[1], 0.62) + f * 260]} q={1} arco={f * 90} /></g>
        }) : null}
        {f > 0 && f < 1 ? Array.from({ length: 14 }, (_, i) => { const n = CANTOS[i % 4][1], d = Math.sign(n[0] - 960); return <ellipse key={i} cx={n[0] + d * f * (200 + rnd(i) * 700)} cy={n[1] + (rnd(i + 9) - 0.6) * f * 1100 + f * f * 900} rx={24} ry={13} transform={`rotate(${f * 600 * (rnd(i) - 0.5)} ${n[0]} ${n[1]})`} fill="none" stroke="#B9BECB" strokeWidth={11} opacity={1 - f} /> }) : null}
      </Desenho>
      <Brilho x={(campos.luzX ?? 0.32) * 1920} y={(campos.luzY ?? 0.5) * 1080} r={mix(200, 900, P(t2, 0.3))} o={P(t2, 0.1) * (1 - P(t2 + 0.15, 0.6) * 0.7)} />
      <Texto x={960} y={810} tam={150} claro o={p1} esc={0.6 + p1 * 0.4} dy={-p2 * 30}>{campos.palavra1}</Texto>
      <Texto x={960} y={945} tam={176} claro o={p2} esc={1.5 - p2 * 0.5} dx={abalo(t2, 14)}>{campos.palavra2}</Texto>
    </Pagina>
  )
}
