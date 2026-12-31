import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Filme, PARADO, Pagina, Quadro, Tentaculo, Texto, Traco, Volta, cam, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Morder ou entender',
  descricao: 'Página branca: um vídeo limpo com uma palavra que é comida a mordidas; o quadro do personagem cai por cima, outra palavra toma o lugar e um tentáculo começa a marcar uma pessoa como peça de estudo, que pede a primeira opção.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), tempoVideo: num('O vídeo começa a tocar em (s)', 0),
    palavra1: txt('Palavra que é mordida'), tempoPalavra1: num('Palavra 1 em (s)', 4.1), tempoMorde: num('A palavra é mordida em (s)', 4.7),
    ...cam(), tempoTroca: num('O personagem cai sobre o vídeo em (s)', 5.52), palavra2: txt('Palavra do personagem'), tempoPalavra2: num('Palavra 2 em (s)', 6.28),
    pessoa: txt('Nome da pessoa', 'você'), tempoPessoa: num('A pessoa aparece em (s)', 7.98), tempoMarcas: num('O tentáculo marca a pessoa em (s)', 8.54), fala: txt('Fala da pessoa'), tempoFala: num('Fala em (s)', 9.08),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTroca ?? 5.52, tm = campos.tempoMorde ?? 4.7, tp = campos.tempoPessoa ?? 7.98, tk = campos.tempoMarcas ?? 8.54
  const cobre = P(tt, 0.3, solta), vai = P(tp - 0.5, 0.6, suave), W = 1100, H = 619
  const x = mix(410, 90, vai), p1 = P(campos.tempoPalavra1, 0.3, quica), cai1 = P(tt, 0.7, suave), p2 = P(campos.tempoPalavra2, 0.35, quica)
  const sobe = P(tp, 0.45, quica), marca = P(tk, 0.45), fala = P(campos.tempoFala, 0.35, quica), treme = T > tk ? Math.sin(T * 55) * 4 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={960} y={915} tam={150} o={p1 * (1 - cai1)} esc={mix(1.5, 1, p1)} dy={cai1 * 150}>{campos.palavra1}</Texto>
      <Desenho>
        {T < tt + 0.7 ? [[1245, 868, 58], [1262, 950, 62], [1168, 985, 52], [1150, 850, 48], [1090, 930, 60]].map(([bx, by, r], i) => {
          const m = P(tm + i * 0.13, 0.1, solta)
          return m > 0 ? <circle key={i} cx={bx} cy={by + cai1 * 150} r={r * m} fill="#fff" /> : null
        }) : null}
      </Desenho>
      {T < tt + 0.45 ? <Quadro a={PARADO} x={410} y={165} w={W} h={H} dentro={<Filme src={campos.video} inicio={campos.videoInicio} de={campos.tempoVideo ?? 0} fps={fps} a={PARADO} />} /> : null}
      {T >= tt ? <Quadro src={campos.imagem} a={a} x={x} y={165} w={W} h={H} transform={`translate(0, ${(1 - cobre) * -820 + abalo(tt + 0.28, 12)}px)`} /> : null}
      <Texto x={x + W / 2} y={915} tam={150} o={p2} dy={(1 - p2) * 80}>{campos.palavra2}</Texto>
      <Desenho>
        {T >= tp ? (
          <>
            <g transform={`translate(${treme} ${(1 - sobe) * 620})`}>
              <Boneco x={1560} y={1010} s={2.15} pose={T > tk ? 'bracos' : 'pe'} />
              {[800, 880].map((y, i) => <path key={y} d={`M 1455 ${y} L ${1455 + 210 * P(tk + 0.12 + i * 0.14, 0.3)} ${y - 6}`} stroke="#fff" strokeWidth={8} strokeDasharray="20 15" strokeLinecap="round" opacity={marca} />)}
              <Volta x={1560} y={640} r={78} q={P(tk + 0.05, 0.4)} s={4} cor="#C04DFF" w={9} />
            </g>
            <Tentaculo p={[[1150, 560], [1290, 380], [1330, 820], [1440, 735]]} q={P(tk - 0.2, 0.45, solta)} w={58} T={T} />
            <Traco de={[1750, 590]} ate={[1750, 1010]} q={marca} s={6} w={7} />{[590, 730, 870, 1010].map((y, i) => <Traco key={y} de={[1728, y]} ate={[1774, y]} q={P(tk + 0.1 + i * 0.08, 0.15)} s={i} w={7} />)}
            {fala > 0 ? <g transform={`translate(1520 280) scale(${fala}) translate(-1520 -280)`} strokeLinejoin="round"><path d="M 1215 200 Q 1520 168 1828 202 Q 1866 280 1826 356 Q 1720 372 1652 370 L 1616 446 L 1578 372 Q 1380 376 1216 358 Q 1176 280 1215 200 Z" fill="#fff" stroke="#111" strokeWidth={8} /></g> : null}
          </>
        ) : null}
      </Desenho>
      <Texto x={1560} y={490} tam={96} o={sobe * (1 - P((campos.tempoFala ?? 9.08) - 0.15, 0.3))}>{campos.pessoa}</Texto>
      <Texto x={1520} y={282} tam={58} o={fala} esc={fala}>{campos.fala}</Texto>
    </Pagina>
  )
}
