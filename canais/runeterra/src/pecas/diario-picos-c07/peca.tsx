import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, ASA, Boneco, C, Desenho, LivroAberto, num, pag, Pagina, PAPEL, quica, Quadro, Risca, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Diário dos picos',
  descricao: 'Diário aberto com a arte colada na página esquerda e um esboço que se desenha na direita: uma sentinela vê algo alado subir a montanha. Depois as folhas viram em branco enquanto os anos contam. Para pistas que esfriam.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoSentinela: num('A sentinela é desenhada em (s)', 1.34), tempoVe: num('Ela vê a criatura em (s)', 2.22), tempoSobe: num('A criatura sobe em (s)', 3.34), tempoVira: num('As folhas viram em (s)', 4.78), anos: num('Anos contados', 200), prefixo: txt('Antes do número'), tempoAnos: num('Os anos contam em (s)', 5.54), nada: txt('Fecho'), tempoNada: num('O fecho entra em (s)', 6.86) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVira ?? 4.78, ts = campos.tempoSentinela ?? 1.34, abre = P(0, 0.55, quica), monta = P(0.5, 1, suave), sent = P(ts, 0.4, quica), ve = P(campos.tempoVe, 0.35, quica), sobe = P(campos.tempoSobe, 1.3, suave)
  const folhas = [0, 1, 2].map((i) => Math.cos(P(tv + i * 0.24, 0.42, suave) * Math.PI)), virou = folhas[0], conta = P(campos.tempoAnos, 1.2, suave), nada = P(campos.tempoNada, 0.5, quica)
  const cx = 1330 + sobe * 190 + Math.sin(T * 3) * 8, cy = 700 - sobe * 360
  const pagina = (c: number) => <g transform={`translate(960 0) scale(${c || 0.001} 1)`}><path d="M 0 162 Q 380 134 800 154 L 800 1026 Q 400 1004 0 1034 Z" fill={PAPEL} stroke="#111" strokeWidth={5} strokeLinejoin="round" /></g>
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><LivroAberto abre={abre} /></Desenho>
      <div style={{ position: 'absolute', inset: 0, opacity: P(0.3, 0.3) }}>
        <Quadro src={campos.imagem} a={a} x={230} y={270} w={660} h={620} transform={`rotate(${-3 + Math.sin(T * 1.3) * 0.6}deg)`} filtro="sepia(0.25)" />
        <div style={{ position: 'absolute', left: 480, top: 236, width: 170, height: 56, background: 'rgba(222,205,160,0.92)', border: '3px solid rgba(17,17,17,0.35)', transform: 'rotate(-6deg)' }} />
      </div>
      <Desenho>
        {virou > 0 && virou < 0.999 ? pagina(virou) : null}
        {virou > 0 ? (
          <g transform={`translate(960 0) scale(${virou} 1) translate(-960 0)`}>
            <Risca d="M 1010 940 L 1120 800 L 1160 820 L 1290 600 L 1340 640 L 1500 330 L 1560 420 L 1600 390 L 1740 720" q={monta} w={11} />
            <Risca d="M 1410 505 L 1450 470 L 1490 520 L 1530 460 L 1590 520 M 1190 780 L 1240 830 M 1380 700 L 1430 790 M 1570 590 L 1610 700" q={P(1, 0.7)} w={7} />
            {sent > 0 ? <g transform={`rotate(${ve * -6} 1110 960)`}><Boneco x={1110} y={968 + (1 - sent) * 60} s={0.95 * sent} cor="#C98A1E"><circle cx={-34} cy={-74} r={36} fill="#FFC23D" stroke="#111" strokeWidth={7} /><circle cx={-34} cy={-74} r={11} fill="#111" /><path d="M 44 14 L 50 -236 L 58 -206" stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" /></Boneco></g> : null}
            {ve > 0 ? <g stroke="#111" strokeWidth={13} strokeLinecap="round"><path d={`M 1130 ${720 - ve * 14} l 0 -50`} /><circle cx={1130} cy={746 - ve * 14} r={3} /></g> : null}
            {ve > 0 ? <g transform={`translate(${cx} ${cy}) scale(${0.75 * ve * (1 - sobe * 0.25)})`} fill="#111" stroke="#111" strokeWidth={5} strokeLinejoin="round">{[1, -1].map((k) => <path key={k} d={ASA} transform={`translate(0 70) scale(${k} ${0.62 + Math.sin(T * 9) * 0.34})`} fill="#fff" />)}<path d="M -20 90 L -16 -4 Q 0 -26 16 -4 L 20 90 Z" /><circle cy={-38} r={20} /></g> : null}
            {sobe > 0 ? <Risca d="M 1330 760 Q 1380 640 1440 560 T 1510 420" q={sobe} cor="#7A35BF" w={6} /> : null}
          </g>
        ) : null}
        {folhas.map((c, i) => (c < 0.999 && (i > 0 || c <= 0) ? <React.Fragment key={i}>{pagina(c)}</React.Fragment> : null))}
      </Desenho>
      <Texto x={1370} y={500} tam={62} o={P(campos.tempoAnos, 0.3)}>{campos.prefixo}</Texto>
      <Texto x={1370} y={620} tam={150} o={P(campos.tempoAnos, 0.3)} esc={1 + Math.sin(conta * Math.PI) * 0.12}>{`${Math.round(conta * (campos.anos ?? 200))} anos`}</Texto>
      <Texto x={560} y={600} tam={130} o={nada} dy={(1 - nada) * 50} giro={-4}>{campos.nada}</Texto>
    </Pagina>
  )
}
