import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Chifruda, CORACAO, Desenho, Filme, LILAS, mix, num, pag, Pagina, pousa, Quadro, quica, rnd, suave, Texto, Traco, txt, useArte, useCena, VERMELHO } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Corpo próprio',
  descricao: 'Ao lado do vídeo, uma figura de luz dispensa o corpo que se oferece, larga a casca brilhante aos pedaços e cai no chão de carne e osso, com o coração batendo. Para quem abre mão da imortalidade.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Vídeo'), videoInicio: num('Início no vídeo (s)', 0), tempoOferece: num('O corpo se oferece em (s)', 0.3), tempoDispensa: num('É dispensado em (s)', 1), tempoLarga: num('A casca se solta em (s)', 2), tempoCorpo: num('Cai no chão em (s)', 3.58), texto: txt('Texto embaixo', 'carne e sangue'), tempoTexto: num('Texto e coração em (s)', 3.94) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCorpo ?? 3.58, tl = campos.tempoLarga ?? 2
  const vem = P(0, 0.8, pousa), oferece = P(campos.tempoOferece, 0.45, quica), sai = P((campos.tempoDispensa ?? 1) + 0.15, 0.6, suave), nega = P(campos.tempoDispensa, 0.5), larga = P(tl, tc - tl, suave), cai = P(tc, 0.28, (t) => t * t), bate = tc + 0.28, cor = P(tc - 0.3, 0.6), coracao = P(campos.tempoTexto, 0.35, quica)
  const pulso = 1 + 0.16 * Math.max(0, Math.sin(T * 9)) * coracao
  const x = 400, y = mix(mix(-120, 820, vem) + Math.sin(T * 2.2) * 14 * (1 - cai), 910, cai)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[80, 916]} ate={[830, 912]} q={P(0, 0.4)} s={7} />
        {oferece > 0 && sai < 1 ? <Boneco x={690 + sai * 60} y={mix(1300, 910, oferece) + sai * 520} s={1.7} cor="#B9BDC9" linha="#111" pose="bracos" giro={Math.sin(T * 5) * 3 + sai * 14} /> : null}
        <g opacity={1 - larga}>
          <circle cx={x} cy={y - 210} r={250 + Math.sin(T * 3) * 10} fill="#FFF3C9" /><circle cx={x} cy={y - 210} r={200} fill="#FFE28A" />
        </g>
        {larga > 0 && larga < 1 ? Array.from({ length: 16 }, (_, i) => {
          const g = (i / 16) * 6.28, q = Math.min(1, Math.max(0, larga * 1.5 - rnd(i) * 0.5)), r = 235 + q * 90
          return <path key={i} d="M -30 -18 L 26 -30 L 34 16 L -12 30 Z" transform={`translate(${x + Math.cos(g) * r} ${y - 210 + Math.sin(g) * r - q * q * 520}) rotate(${i * 40 + q * 300}) scale(${0.7 + rnd(i + 4) * 0.7})`} fill="#FFE28A" stroke="#111" strokeWidth={5} strokeLinejoin="round" opacity={Math.min(1, larga * 8) * (1 - q)} />
        }) : null}
        <Chifruda x={x + Math.sin(nega * Math.PI * 4) * 16 * (1 - nega)} y={y} s={2} sy={2 * (1 - 0.16 * Math.sin(P(bate, 0.35) * Math.PI))} cor="#FFFBEA" linha="#111" o={1 - cor} pose={larga > 0.1 && cai < 1 ? 'bracos' : 'pe'} />
        <Chifruda x={x} y={y} s={2} sy={2 * (1 - 0.16 * Math.sin(P(bate, 0.35) * Math.PI))} cor={LILAS} linha="#111" o={cor} pose={larga > 0.1 && cai < 1 ? 'bracos' : 'pe'}>
          {coracao > 0 ? <path d={CORACAO} transform={`translate(0 -86) scale(${0.62 * coracao * pulso})`} fill={VERMELHO} stroke="#111" strokeWidth={6} strokeLinejoin="round" /> : null}
        </Chifruda>
        {[-1, 1].map((k) => { const q = P(bate, 0.5); return q > 0 && q < 1 ? <path key={k} d={`M ${x + k * (90 + q * 130)} 905 q ${k * 30} -46 ${k * 70} -12`} stroke="#111" strokeWidth={12} fill="none" strokeLinecap="round" opacity={1 - q} /> : null })}
      </Desenho>
      <Quadro a={a} x={890} y={225} w={910} h={650} transform={`translate(${(1 - P(0, 0.55, quica)) * 1050}px, ${abalo(bate, 16)}px) rotate(${Math.sin(T * 1.2) * 0.5}deg)`} dentro={<Filme src={campos.imagem} a={a} inicio={campos.videoInicio} fps={fps} />} />
      <Texto x={960} y={990} tam={100} o={coracao} dy={(1 - coracao) * 90}>{campos.texto}</Texto>
    </Pagina>
  )
}
