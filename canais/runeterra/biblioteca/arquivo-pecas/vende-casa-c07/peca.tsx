import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Casa, Desenho, mix, num, pag, Pagina, quica, Quadro, Risca, suave, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'A casa pela busca',
  descricao: 'Um homem vende a casa, que vai embora e vira moedas; as moedas viram cavaleiros que marcham até a montanha; ele envelhece esperando, e a única coisa achada cresce do pé do monte até a tela cheia. Para buscas que custam uma vida.',
  motor: 'remotion',
  campos: { ...pag, ...arte, placa: txt('Placa na casa'), tempoVende: num('A placa cai em (s)', 1.27), tempoCasa: num('A casa vai embora em (s)', 2.03), tempoCavaleiros: num('Os cavaleiros marcham em (s)', 2.91), tempoVelho: num('Ele envelhece em (s)', 5.31), tempoAcha: num('A imagem cresce em (s)', 6.17), tempoCirculo: num('O círculo à mão em (s)', 7.25), circuloX: num('Círculo, X (0 a 1)', 0.55), circuloY: num('Círculo, Y (0 a 1)', 0.54) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVende ?? 1.27, tc = campos.tempoCasa ?? 2.03, tk = campos.tempoCavaleiros ?? 2.91, to = campos.tempoVelho ?? 5.31
  const entra = P(0, 0.5, quica), placa = P(tv, 0.35, quica), vai = P(tc, 0.7, cai), velho = P(to - 0.5, 0.9, suave), cresce = P(campos.tempoAcha, 1, suave)
  const w = mix(0, 1944, cresce), h = mix(0, 1104, cresce), cx = mix(1560, 960, cresce), cy = mix(960, 540, cresce), ex = (campos.circuloX ?? 0.55) * 1920, ey = (campos.circuloY ?? 0.54) * 1080
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(0 ${(1 - P(0.15, 0.6, quica)) * 700})`}>
          <path d="M 1180 1012 L 1330 760 L 1390 790 L 1530 430 L 1590 500 L 1680 330 L 1800 620 L 1850 590 L 1960 820 L 1960 1012 Z" fill="#59607A" stroke="#111" strokeWidth={11} strokeLinejoin="round" />
          <path d="M 1530 430 L 1590 500 L 1680 330 L 1752 504 L 1700 480 L 1660 560 L 1600 520 L 1540 590 L 1488 548 Z" fill="#fff" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
        </g>
        <Traco de={[-20, 1012]} ate={[1940, 1008]} q={1} s={5} />
        {vai < 1 ? <g transform={`translate(${-vai * 760} ${-vai * 90 + abalo(tv, 6)}) rotate(${-vai * 12} 390 1010)`}>
          <Casa x={390} y={1010} s={1.9 * entra} giro={vai > 0 ? Math.sin(T * 30) * 2 : 0} />
          {placa > 0 ? <g transform={`translate(400 ${880 - (1 - placa) * 300}) rotate(${-7 + abalo(tv + 0.2, 6)})`}><path d="M -190 -56 L 186 -62 L 192 54 L -186 60 Z" fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" /><text textAnchor="middle" y={24} fontSize={70} fontWeight={700} fill="#111">{campos.placa}</text></g> : null}
        </g> : null}
        {Array.from({ length: 9 }, (_, i) => { const q = P(tc + 0.15 + i * 0.07, 0.6, suave), vira = P(tk + (i % 5) * 0.12, 0.25); return q > 0 && vira < 1 ? <g key={i} transform={`translate(${mix(300, 800 + (i % 3) * 26, q)} ${mix(860, 760 - (i % 4) * 26, q) - Math.sin(q * Math.PI) * 230}) scale(${(0.3 + 0.7 * Math.abs(Math.cos(T * 9 + i))) * (1 - vira)} ${1 - vira})`}><circle r={29} fill="#FFC23D" stroke="#111" strokeWidth={7} /></g> : null })}
        {[0, 1, 2, 3, 4].map((i) => { const t0 = tk + i * 0.12, n = P(t0, 0.35, quica), m = P(t0 + 0.2, 2.6, (t) => t), anda = m > 0 && m < 1; return n > 0 && m < 1 ? <Boneco key={i} x={900 + m * (640 + i * 20) - i * 30} y={1010 - (anda ? Math.abs(Math.sin(T * 9 + i)) * 12 : 0)} s={(1.12 - m * 0.72) * n} cor="#3E5C86" passo={anda ? Math.sin(T * 9 + i) * 26 || 1 : 0} giro={5}><path d="M -30 -164 Q -30 -204 0 -204 Q 32 -204 30 -160 L 6 -168 Z" fill="#C5CAD4" stroke="#111" strokeWidth={5} /><path d="M 40 10 L 48 -260 L 58 -228 M 48 -250 L 104 -232 L 50 -206" stroke="#111" strokeWidth={9} fill="#FFC23D" strokeLinejoin="round" strokeLinecap="round" /></Boneco> : null })}
        <Boneco x={740} y={1010 + (1 - entra) * 420} s={1.55 - velho * 0.2} cor="#6A2E3E" giro={velho * 13 + Math.sin(T * (3 - velho * 1.6)) * 2}>
          <path d={`M -28 -182 Q -20 -214 6 -210 Q 32 -206 28 -176 Q 6 -196 -28 -182 Z`} fill={velho > 0 ? `rgb(${mix(74, 240, velho)},${mix(48, 240, velho)},${mix(30, 240, velho)})` : '#4A301E'} stroke="#111" strokeWidth={4} />
          <path d={`M -4 -160 Q 14 ${-158 + velho * 56} 28 -160 Q 12 -150 -4 -160 Z`} fill="#F0F0F0" stroke="#111" strokeWidth={velho * 4} opacity={velho} />
          <path d={`M 42 -66 L 58 ${-66 + velho * 78}`} stroke="#6B4A2C" strokeWidth={11} strokeLinecap="round" opacity={velho} />
        </Boneco>
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, zIndex: 2 }}>
        {cresce > 0 ? <Quadro src={campos.imagem} a={a} x={cx - w / 2} y={cy - h / 2} w={w} h={h} transform={`rotate(${(1 - cresce) * -8}deg)`} /> : null}
        {cresce >= 1 ? <Desenho><Risca d={`M ${ex - 40} ${ey - 390} C ${ex + 420} ${ey - 420} ${ex + 740} ${ey - 220} ${ex + 700} ${ey + 60} C ${ex + 640} ${ey + 380} ${ex - 120} ${ey + 440} ${ex - 470} ${ey + 290} C ${ex - 800} ${ey + 120} ${ex - 700} ${ey - 300} ${ex + 60} ${ey - 410}`} q={P(campos.tempoCirculo, 0.75, suave)} cor="#D62828" w={15} /></Desenho> : null}
      </div>
    </Pagina>
  )
}
