import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, mix, num, pag, Pagina, pousa, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { imagem } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Pior que demônio',
  descricao: 'O retrato ganha chifres desenhados à mão que furam o quadro; então um meme solto entra, empurra o demônio para o lado e um sinal de menor decide quem é pior, enquanto os chifres murcham. Para comparação irônica entre dois vilões.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), chifreX: num('Meio da cabeça na arte: X (0 a 1)', 0.51), chifreY: num('Alto da cabeça na arte: Y (0 a 1)', 0.04), olhoY: num('Olhos na arte: Y (0 a 1)', 0.2),
    legenda1: txt('Legenda do retrato'), tempoChifres: num('Chifres nascem e legenda entra em (s)', 1.86),
    meme: imagem('Meme'), proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 0.7645), tempoMeme: num('O meme empurra o retrato em (s)', 2.62),
    tempoSinal: num('O sinal de menor é riscado em (s)', 3.8), legenda2: txt('Legenda do meme'), tempoLegenda2: num('Legenda do meme entra em (s)', 4.9),
  },
}

const L = 640, X = 640, Y = 275

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.05)
  const tc = campos.tempoChifres ?? 1.86, tm = campos.tempoMeme ?? 2.62, ts = campos.tempoSinal ?? 3.8, tl = campos.tempoLegenda2 ?? 4.9
  const chega = P(0, 0.45, quica), nasce = P(tc, 0.4, quica), entra = P(tm, 0.5, pousa), vai = P(tm + 0.1, 0.5, quica), murcha = P(ts + 0.1, 0.7, suave), leg = P(tl, 0.35, quica)
  // Ponto da arte (quadrada) dentro do quadro, seguindo o zoom.
  const [fx, fy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const em = (u: number, v: number) => [X + (fx + (u - fx) * a.z) * L, Y + (fy + (v - fy) * a.z) * L]
  const [cx, cy] = em(campos.chifreX ?? 0.51, campos.chifreY ?? 0.04), [ox, oy] = em(campos.chifreX ?? 0.51, campos.olhoY ?? 0.2)
  const H = 735, W = H * (campos.proporcaoMeme || 0.7645)
  const medo = murcha * Math.sin(T * 34) * 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '960px 595px', transform: `translate(${mix(0, -500, vai) + medo}px, ${(1 - chega) * 1000}px) rotate(${-4 * vai + abalo(tc, 1.5)}deg) scale(${mix(1, 0.84, vai)})` }}>
        <Quadro src={campos.imagem} a={a} x={X} y={Y} w={L} h={L} dentro={<>
          {[-1, 1].map((l) => <Brilho key={l} x={ox - X + l * 0.047 * L * a.z} y={oy - Y} r={62} o={nasce * (1 - murcha) * (0.8 + 0.2 * Math.sin(T * 9))} cor="255,60,30" />)}
        </>} />
        <Desenho>
          {[-1, 1].map((l) => nasce > 0 ? (
            <g key={l} transform={`translate(${cx + l * 62} ${cy + 14}) scale(${l * nasce} ${nasce}) rotate(${murcha * 82 + Math.sin(T * 3) * 2})`}>
              <path d="M -30 8 Q -20 -58 34 -74 Q 66 -92 62 -142 Q 112 -76 74 -30 Q 48 -2 26 12 Q -2 24 -30 8 Z" fill="#B3202C" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
              <path d="M 10 -34 L 28 -8 M 42 -58 L 62 -34" stroke="#111" strokeWidth={6} strokeLinecap="round" />
            </g>
          ) : null)}
        </Desenho>
        <Texto x={960} y={Y + L + 70} tam={92} o={P(tc, 0.3)} dy={(1 - P(tc, 0.35, quica)) * 50}>{campos.legenda1}</Texto>
      </div>
      {entra > 0 && campos.meme ? (
        <div style={{ position: 'absolute', left: 1410 - W / 2, top: 165, width: W, height: H, transformOrigin: '50% 100%', transform: `translateX(${(1 - entra) * 1100}px) rotate(${Math.sin(T * 2.6) * 1.1}deg) scale(${1 + P(tl, 0.3, quica) * 0.03 + Math.sin(T * 5.2) * 0.006})` }}>
          <Img src={staticFile(campos.meme)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
      ) : null}
      <Desenho>
        <Traco de={[1012, 455]} ate={[862, 560]} q={P(ts, 0.18)} s={4} w={24} />
        <Traco de={[858, 556]} ate={[1018, 668]} q={P(ts + 0.18, 0.18)} s={9} w={24} />
      </Desenho>
      <Texto x={1410} y={978} tam={84} o={leg} dy={(1 - leg) * 60} esc={0.8 + leg * 0.2}>{campos.legenda2}</Texto>
    </Pagina>
  )
}
