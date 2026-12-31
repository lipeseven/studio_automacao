import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Filme, PARADO, Pagina, Quadro, Risca, Texto, cam, limita, mix, num, pag, quica, rabisco, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Uma palavra só',
  descricao: 'Página branca: um vídeo limpo de quem fala, o retrato redondo de quem ouve e um balão que se enche de linhas ilegíveis; na virada, as linhas caem do balão, ele fica vazio e nasce nele uma palavra só, que faz o ouvinte recuar. Para falas curtas que dizem tudo.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo de quem fala', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0),
    ...cam('', 'Quem ouve'), nome: txt('Nome de quem ouve'), tempoOuve: num('Quem ouve chega em (s)', 1.2),
    tempoBalao: num('O balão abre em (s)', 3.22), nota: txt('Nota pequena'), tempoNota: num('Nota em (s)', 4.14), tempoLimpa: num('As linhas caem em (s)', 6.02),
    palavra: txt('A palavra'), tempoPalavra: num('A palavra em (s)', 7.16),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0)
  const tb = campos.tempoBalao ?? 3.22, tl = campos.tempoLimpa ?? 6.02, tp = campos.tempoPalavra ?? 7.16
  const entra = P(0, 0.5, quica), ouve = P(campos.tempoOuve, 0.55, quica), b = P(tb, 0.45, quica), nota = P(campos.tempoNota, 0.35, quica), p = P(tp, 0.32, quica)
  const vai = P(tb - 0.35, 0.6, suave), W = mix(1240, 1000, vai), H = (W * 9) / 16, vx = mix(150, 90, vai)
  const ox = 1590, oy = mix(470, 815, vai), pulsa = 1 + p * 0.05 + Math.sin(T * 2.6) * 0.008
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro a={PARADO} x={vx} y={235} w={W} h={H} transform={`translate(${(1 - entra) * -1500}px, 0) rotate(${(1 - entra) * -5}deg)`} dentro={<Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={PARADO} />} />
      <Quadro redondo src={campos.imagem} a={a} x={ox - 155} y={oy - 155} w={310} h={310} transform={`translate(${(1 - ouve) * 700 + abalo(tp + 0.05, 24, 4) + p * 26}px, 0) rotate(${(1 - ouve) * 140 + p * 7}deg)`} />
      <Texto x={ox} y={oy + 205} tam={74} o={ouve}>{campos.nome}</Texto>
      {b > 0 ? (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '1080px 600px', transform: `scale(${b * pulsa})` }}>
          <Desenho>
            <path d="M 1170 232 Q 1500 186 1830 226 Q 1880 400 1834 566 Q 1560 596 1262 580 Q 1190 640 1082 652 Q 1150 610 1168 566 Q 1126 400 1170 232 Z" fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
            {[0, 1, 2, 3].map((i) => {
              const cai = limita((T - tl - i * 0.09) / 0.7), larg = [560, 520, 580, 330][i]
              return cai < 1 ? <g key={i} transform={`translate(${1220 + (rnd(i) - 0.5) * 160 * cai} ${cai * cai * 700}) rotate(${(rnd(i + 2) - 0.5) * 46 * cai} 280 400)`} opacity={1 - cai * cai}><Risca d={rabisco(0, 312 + i * 76, larg, i + 2)} q={P(tb + 0.35 + i * 0.5, 0.55, (t) => t)} cor="#5D5646" w={9} /></g> : null
            })}
          </Desenho>
          <Texto x={1500} y={394} tam={270} o={p} esc={0.35 + 0.65 * p} giro={-3 + Math.sin(T * 3) * 1.2}>{campos.palavra}</Texto>
        </div>
      ) : null}
      <Texto x={vx + W / 2} y={880} tam={78} o={nota} dy={(1 - nota) * 60}>{campos.nota}</Texto>
    </Pagina>
  )
}
