import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AMBAR, cai, cam, Desenho, Midia, mix, num, pag, Pagina, quica, SANGUE, solta, Solto, suave, Talho, Texto, txt, useArte, useCena, type C } from './base'

export const meta: MetaDaPeca = {
  nome: 'Bote que rasga a tela',
  descricao: 'Arte em tela cheia que escurece; olhos acendem no escuro, saltam e três garras rasgam a imagem, que sangra. Depois a arte se parte nas linhas do corte, os pedaços caem e o atacante aparece solto na página, com o nome. Para ataque surpresa com revelação.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    imagem2: { tipo: 'imagem', rotulo: 'Quem atacou (recorte de fundo branco)', padrao: '' },
    nome: txt('Nome de quem atacou'),
    textoAntes: txt('Palavra da cena anterior que ainda sai'), tamanhoAntes: num('Tamanho dessa palavra (px)', 170),
    alvoX: num('Garras: posição X na tela (px)', 1360), olhosX: num('Olhos: posição X na tela (px)', 400), olhosY: num('Olhos: posição Y na tela (px)', 430),
    tempoEscuro: num('Escurece em (s)', 1.4), tempoOlhos: num('Olhos acendem em (s)', 2.8), tempoBote: num('Bote em (s)', 3.4),
    tempoSangue: num('Sangra em (s)', 4.64), tempoRasga: num('A arte se parte em (s)', 6.46), tempoNome: num('Nome entra em (s)', 7.56),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tb = campos.tempoBote ?? 3.4, tr = campos.tempoRasga ?? 6.46, bate = tb + 0.16
  const ax = campos.alvoX ?? 1360, ox = campos.olhosX ?? 400, oy = campos.olhosY ?? 430
  const escuro = P(campos.tempoEscuro, 1, suave), abre = P(campos.tempoOlhos, 0.3), salta = P(tb, 0.18, cai)
  const golpe = abalo(bate, 24, 6), clarao = T >= bate ? Math.exp(-(T - bate) * 9) : 0
  const talhos = [-230, 0, 230].map((d) => ax + d)
  const f = (x: number, y: number) => x + (540 - y) * 0.3 // linha inclinada do corte
  const bordas = [-900, ...talhos, 2900]
  const pisca = Math.abs(((T - (campos.tempoOlhos ?? 2.8)) % 0.5) - 0.38) < 0.05 && salta === 0 ? 0.15 : 1
  const partiu = T >= tr
  const cena = (
    <>
      <Midia src={campos.imagem} a={a} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${(ax / 1920) * 100}% 45%, rgba(8,4,16,0) 18%, rgba(8,4,16,0.9) 62%)`, opacity: escuro * (1 - P(bate, 0.5) * 0.45) }} />
    </>
  )
  const surge = P(tr + 0.12, 0.5, quica), nome = P(campos.tempoNome, 0.35, quica)

  return (
    <AbsoluteFill style={{ background: '#fff', overflow: 'hidden' }}>
      {partiu ? (
        <Pagina campos={campos} identidade={identidade} T={T}>
          <Solto src={campos.imagem2} x={960} y={985} h={800} esc={mix(0.72, 1, surge) + Math.sin(T * 2.4) * 0.006} giro={(1 - surge) * -7} />
          <Texto x={1570} y={560} tam={150} o={nome} esc={mix(1.5, 1, nome)}>{campos.nome}</Texto>
          <Desenho>
            {[0, 1, 2].map((i) => <Talho key={i} de={[1430 + i * 105, 660]} ate={[1390 + i * 105, 800]} q={P((campos.tempoNome ?? 7.56) + 0.12 + i * 0.05, 0.18)} w={26} s={i + 4} cor={ABISMO} o={1 - P((campos.tempoNome ?? 7.56) + 0.36, 0.3)} />)}
          </Desenho>
        </Pagina>
      ) : null}
      {!partiu ? <AbsoluteFill style={{ transform: `translate(${golpe}px, ${golpe * 0.6}px) scale(${1 + Math.min(1, Math.abs(golpe) / 6) * 0.03})` }}>{cena}</AbsoluteFill> : [0, 1, 2, 3].map((k) => {
        const p = P(tr + [0.12, 0, 0.05, 0.1][k], 0.62, cai)
        if (p >= 1) return null
        const e = bordas[k], d = bordas[k + 1]
        return <AbsoluteFill key={k} style={{ clipPath: `polygon(${f(e, -30)}px -30px, ${f(d, -30)}px -30px, ${f(d, 1110)}px 1110px, ${f(e, 1110)}px 1110px)`, transform: `translate(${(k - 1.5) * 120 * p}px, ${p * 1500}px) rotate(${(k - 1.5) * 9 * p}deg)`, transformOrigin: `${(Math.max(0, e) + Math.min(1920, d)) / 2}px 540px` }}>{cena}</AbsoluteFill>
      })}
      <Desenho>
        {!partiu || P(tr, 0.2) < 1 ? talhos.map((x, i) => {
          const q = P(bate + i * 0.04, 0.16), sai = 1 - P(tr, 0.2), y0 = 130 + i * 30, y1 = 900 - i * 45
          return (
            <g key={x} opacity={sai}>
              {[0.35, 0.55, 0.74].map((u, j) => {
                const cresce = P((campos.tempoSangue ?? 4.64) + j * 0.12 + i * 0.07, 1.1, solta), y = mix(y0, y1, u), gx = f(x, y), h = cresce * (120 + ((i * 3 + j) % 4) * 45)
                return h > 2 ? <path key={u} d={`M ${gx - 15} ${y} Q ${gx - 8} ${y + h * 0.4} ${gx - 8} ${y + h * 0.75} Q ${gx - 19} ${y + h} ${gx} ${y + h + 16} Q ${gx + 19} ${y + h} ${gx + 8} ${y + h * 0.75} Q ${gx + 8} ${y + h * 0.4} ${gx + 15} ${y} Z`} fill={SANGUE} stroke="#111" strokeWidth={5} strokeLinejoin="round" /> : null
              })}
              <Talho de={[f(x, y0), y0]} ate={[f(x, y1), y1]} q={q} w={54} s={i + 1} />
            </g>
          )
        }) : null}
        {abre > 0 && salta < 1 ? (
          <g transform={`translate(${mix(ox, ax, salta)} ${mix(oy, 470, salta)}) scale(${mix(1, 3.4, salta)})`} opacity={1 - salta * 0.4}>
            {[-1, 1].map((k) => (
              <g key={k} transform={`translate(${k * 62} 0) rotate(${k * 14}) scale(1 ${abre * pisca})`}>
                <path d="M -40 0 Q 0 -36 40 0 Q 0 26 -40 0 Z" fill={AMBAR} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
                <ellipse rx={6} ry={19} cy={-3} fill="#111" />
              </g>
            ))}
          </g>
        ) : null}
      </Desenho>
      {clarao > 0.02 && !partiu ? <AbsoluteFill style={{ background: '#fff', opacity: clarao * 0.5 }} /> : null}
      <Texto x={960} y={880} tam={campos.tamanhoAntes ?? 170} claro o={campos.textoAntes ? 1 - P(0, 0.8, suave) : 0} dy={P(0, 0.8, suave) * 60}>{campos.textoAntes}</Texto>
    </AbsoluteFill>
  )
}
