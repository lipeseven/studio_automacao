import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Casa, Desenho, Espada, num, OURO, pag, Pagina, quica, Quadro, Risca, ROXO, suave, Texto, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Se ela aparecer',
  descricao: 'Uma palavra é ligada por seta ao quadro no alto; embaixo, uma figura se esconde atrás de um muro. Quando ela dá um passo para fora, o quadro desce com espadas sobre as casas, que tremem, até ela recuar. Para hipóteses com consequência.',
  motor: 'remotion',
  campos: { ...pag, ...arte, palavra: txt('Palavra ligada ao quadro'), tempoPalavra: num('A palavra entra em (s)', 1.13), tempoSeta: num('A seta aponta em (s)', 1.87), tempoSegura: num('Ela se esconde em (s)', 3.39), tempoAparece: num('Ela dá um passo em (s)', 4.49), tempoVolta: num('O quadro desce em (s)', 5.65), tempoReino: num('As casas tremem em (s)', 6.55), tempoJulga: num('As espadas descem em (s)', 7.71), tempoRecua: num('Ela recua em (s)', 8.19) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSegura ?? 3.39, tv = campos.tempoVolta ?? 5.65, tr = campos.tempoReino ?? 6.55
  const entra = P(0, 0.7), pal = P(campos.tempoPalavra, 0.45, quica) - P(ts - 0.5, 0.8, suave), seta = P(campos.tempoSeta, 0.5, suave), someSeta = P(ts - 0.5, 0.8), recua = P(campos.tempoRecua, 0.45, suave)
  const surge = P(ts - 0.7, 0.5, quica), sai = P(campos.tempoAparece, 0.5, quica) * (1 - recua), desce = P(tv, 0.6, quica) * (1 - recua * 0.45), medo = P(tr, 0.3) * (1 - recua * 0.7), esp = P(campos.tempoJulga, 0.35, cai) * (1 - recua * 0.6)
  const dy = (1 - entra) * -800 + desce * 130 + Math.sin(T * 2) * 6
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[-20, 1040]} ate={[1940, 1036]} q={1} s={3} />
        {desce > 0 ? <path d={`M 1120 ${560 + desce * 130} L 1740 ${560 + desce * 130} L 1900 1036 L 940 1036 Z`} fill="rgba(255,194,61,0.32)" opacity={desce} /> : null}
        {[1050, 1290, 1540, 1780].map((x, i) => <Casa key={x} x={x + Math.sin(T * 40 + i * 2) * 5 * medo} y={1036} s={(0.72 + (i % 2) * 0.16) * P(0.3 + i * 0.08, 0.45, quica)} giro={Math.sin(T * 33 + i) * 3 * medo} />)}
        {[1170, 1420, 1665].map((x, i) => medo > 0 ? <Boneco key={x} x={x + Math.sin(T * 30 + i) * 4} y={1040} s={0.62 * medo} cor={['#6B5A48', '#4B5560', '#8A6A4A'][i]} pose="bracos" /> : null)}
        {[1230, 1430, 1630].map((x, i) => esp > 0 ? <g key={x} transform={`translate(${x} ${430 + desce * 130 + esp * (120 + (i % 2) * 34)}) rotate(${180 + (i - 1) * -5}) scale(0.46)`}><Espada /></g> : null)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1050} y={150} w={760} h={430} transform={`translateY(${dy + abalo(tv + 0.3, 10)}px) rotate(${Math.sin(T * 1.1) * 0.5}deg)`} filtro={`brightness(${1 + desce * 0.14})`} />
      <Desenho>
        <g opacity={1 - someSeta}><Risca d="M 720 350 Q 830 280 900 330 T 1020 340" q={seta} w={15} /><Risca d="M 972 292 Q 1010 320 1026 342 Q 996 368 968 392" q={P((campos.tempoSeta ?? 1.87) + 0.4, 0.2)} w={15} /></g>
        {surge > 0 ? <g transform={`translate(${330 + sai * 330} ${1034 + (1 - surge) * 300})`}><Boneco x={0} y={0} s={1.6} cor="#3A1758" asas={ROXO} abre={0.3 + sai * 0.55} giro={-10 + sai * 16 + Math.sin(T * 2.4) * 2}>{[-2, 14].map((d) => <ellipse key={d} cx={d} cy={-174} rx={5} ry={4 + sai * 2} fill="#E58BFF" />)}</Boneco></g> : null}
        <path d="M 60 1036 L 64 800 L 118 800 L 118 768 L 190 768 L 190 800 L 262 800 L 262 768 L 334 768 L 334 800 L 398 800 L 396 1036 Z" transform={`translate(0 ${(1 - P(ts - 0.9, 0.5, quica)) * 320})`} fill="#CFC9BD" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
        {sai > 0.5 && recua < 0.5 ? <g stroke={OURO} strokeWidth={12} strokeLinecap="round">{[0, 1, 2].map((i) => <path key={i} d={`M ${760 + i * 26} ${700 + i * 56} l ${44 + Math.sin(T * 12) * 8} ${-34 + i * 26}`} stroke="#111" />)}</g> : null}
      </Desenho>
      <Texto x={510} y={360} tam={180} o={pal} dy={(1 - Math.min(1, pal)) * 50}>{campos.palavra}</Texto>
    </Pagina>
  )
}
