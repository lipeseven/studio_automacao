import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OlhoFenda, Pagina, Tentaculo, Texto, borrao, cam, caminho, limita, mix, num, pag, quebra, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Matéria moldada em criaturas',
  descricao: 'Página branca: tentáculos arrancam um bolo de matéria do chão, apertam e arremessam pedaços que viram, um a um, as criaturas de uma prancha de desenhos; no fim sobram um olho e um ouvido.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Prancha de criaturas (fundo branco)'),
    tempoPega: num('Os tentáculos pegam em (s)', 0.82), materia: txt('Texto no chão (use | para quebrar)'), tempoMateria: num('Texto no chão em (s)', 1.3), tempoMolda: num('Aperta em (s)', 2.76), tempoCriaturas: num('Os pedaços voam em (s)', 3.1),
    palavra1: txt('Palavra do olho', 'olhos'), tempoPalavra1: num('Olho em (s)', 4.54), palavra2: txt('Palavra do ouvido', 'ouvidos'), tempoPalavra2: num('Ouvido em (s)', 5.02),
  },
}

const X = 650, Y = 150, W = 1230, H = 895
const CEL = [0.23, 0.5, 0.79].flatMap((v) => [0.165, 0.37, 0.57, 0.79].map((u) => [u * W, v * H]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tg = campos.tempoPega ?? 0.82, tm = campos.tempoMolda ?? 2.76, tc = campos.tempoCriaturas ?? 3.1, fim = tc + 11 * 0.085 + 0.3
  const chega = P(0.15, tg - 0.15, solta), sobe = P(tg, 0.9, quica), larga = P(fim, 0.5, suave)
  const bx = 330, by = mix(850, 500, sobe), aperto = T > tm ? Math.sin((T - tm) * 17) * Math.exp(-(T - tm) * 1.6) : 0, sobra = 1 - limita((T - tc) / (fim - tc))
  const rx = 128 * (1 - aperto * 0.3) * Math.sqrt(sobra), ry = 118 * (1 + aperto * 0.34) * Math.sqrt(sobra)
  const o1 = P(campos.tempoPalavra1, 0.35, quica), o2 = P(campos.tempoPalavra2, 0.35, quica), mat = P(campos.tempoMateria, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          {CEL.map(([cx, cy], i) => {
            const q = P(tc + i * 0.085 + 0.28, 0.4, solta)
            return q > 0 ? <Img key={i} src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', clipPath: `circle(${q * 330}px at ${cx}px ${cy}px)` }} /> : null
          })}
        </div>
      </div>
      <Desenho>
        <path d="M -20 1100 L -20 906 Q 90 850 190 872 Q 330 940 470 870 Q 560 852 630 930 L 660 1100 Z" fill="#8A5A34" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        <path d="M -20 906 Q 90 850 190 872 Q 214 886 236 896 M 424 894 Q 520 846 630 930" stroke="#5E9A45" strokeWidth={24} fill="none" strokeLinecap="round" />
        <Tentaculo p={[[-70, 420], [60, 300], [40, by], [bx - Math.max(60, rx) - 22, by]]} q={chega * (1 - larga)} w={66} T={T} />
        <Tentaculo p={[[640, -80], [700, 260], [640, by], [bx + Math.max(60, rx) + 22, by]]} q={chega * (1 - larga)} w={66} T={T + 2} />
        {sobra > 0 && T > 0 ? <g><path d={caminho(borrao(bx, by, rx, ry, 7, 0.22, 30, T * 3))} fill="#9A6A3C" stroke="#111" strokeWidth={9} strokeLinejoin="round" />{[0, 1, 2, 3].map((i) => <circle key={i} cx={bx + (rnd(i) - 0.5) * rx} cy={by + (rnd(i + 9) - 0.5) * ry} r={12 * sobra} fill={i % 2 ? '#5E9A45' : '#6B4424'} />)}</g> : null}
        {CEL.map(([cx, cy], i) => {
          const u = limita((T - tc - i * 0.085) / 0.34)
          return u > 0 && u < 1 ? <path key={i} d={caminho(borrao(mix(bx, X + cx, u), mix(by, Y + cy, u) - Math.sin(u * Math.PI) * 170, 38 + u * 14, 34 + u * 10, i, 0.3, 14))} fill={u > 0.5 ? '#4B4B4F' : '#9A6A3C'} stroke="#111" strokeWidth={7} strokeLinejoin="round" /> : null
        })}
        {o1 > 0 ? <OlhoFenda x={190} y={490} r={135} abre={o1} olhar={Math.sin(T * 3) * 0.7} /> : null}
        {o2 > 0 ? <g transform={`translate(480 490) scale(${1.15 * o2}) rotate(${Math.sin(T * 9) * 4})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round"><path d="M -36 64 Q -86 -84 8 -100 Q 92 -92 72 -10 Q 58 30 26 48 Q 14 96 -18 94 Q -42 88 -36 64 Z" fill="#8E4BE0" /><path d="M -18 -30 Q 4 -72 40 -44 Q 52 -10 18 6 Q -8 20 2 46" fill="none" stroke="#3A0F5C" /></g> : null}
      </Desenho>
      <Texto x={320} y={985} tam={62} claro o={mat} esc={mix(1.4, 1, mat)}>{quebra(campos.materia)}</Texto>
      <Texto x={190} y={660} tam={84} o={o1} dy={(1 - o1) * 50}>{campos.palavra1}</Texto>
      <Texto x={480} y={660} tam={84} o={o2} dy={(1 - o2) * 50}>{campos.palavra2}</Texto>
    </Pagina>
  )
}
