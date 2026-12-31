import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, naTela, num, pousa, Risca, suave, Tela, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Olhos riscados',
  descricao: 'Arte em tela cheia: a câmera fecha nos olhos do personagem e um rabisco preto à mão os cobre; a cena escurece e aparece o que ele não consegue ver. Para quem é cego para alguma coisa.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Proporção da arte (largura ÷ altura)', 1.778), olhosX: num('Olhos na arte, X (0 a 1)', 0.5), olhosY: num('Olhos na arte, Y (0 a 1)', 0.3), larguraRisco: num('Largura do rabisco (px sem zoom)', 160), tempoRisca: num('O rabisco começa em (s)', 2.1), texto: txt('O que ele não vê'), tempoTexto: num('Texto entra em (s)', 3.9), textoY: num('Altura do texto na tela (0 a 1)', 0.84), tamanho: num('Tamanho do texto (px)', 150) },
}

// Rabisco em vaivém, com curva e altura irregulares.
const rabisco = (w: number, h: number, voltas: number, s: number) => {
  let d = `M ${-w / 2 - 6} ${-h * 0.2}`
  for (let i = 1; i <= voltas; i++) {
    const k = i % 2 ? 1 : -1, r = Math.sin(i * 7.3 + s), x = k * (w / 2 + r * w * 0.07), y = -h / 2 + (i / voltas) * h + Math.sin(i * 3.1 + s) * h * 0.13
    d += ` Q ${(r * w * 0.2).toFixed(1)} ${(y - h * 0.24).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRisca ?? 2.1, w = campos.larguraRisco ?? 160
  const q1 = P(tr, 0.62, suave), q2 = P(tr + 0.45, 0.5, suave), escuro = P(tr + 0.2, 0.8, suave), e = campos.texto ? P(campos.tempoTexto, 0.4, pousa) : 0
  const dx = abalo(tr, 7, 4)
  const [x, y] = naTela(a, campos.proporcao ?? 1.778)(campos.olhosX ?? 0.5, campos.olhosY ?? 0.3)
  return (
    <Tela src={campos.imagem} a={a} dx={dx} filtro={`brightness(${1 - 0.42 * escuro}) saturate(${1 - 0.45 * escuro})`}>
      <Desenho><g transform={`translate(${x + dx} ${y}) scale(${a.z}) rotate(-3)`}>
        <Risca d={rabisco(w, w * 0.24, 7, 1)} q={q1} w={w * 0.1} />
        <Risca d={rabisco(w * 1.08, w * 0.28, 6, 4)} q={q2} w={w * 0.085} />
      </g></Desenho>
      <Texto x={960} y={(campos.textoY ?? 0.84) * 1080} tam={campos.tamanho ?? 150} claro o={e} dy={(1 - e) * 70}>{campos.texto}</Texto>
    </Tela>
  )
}
