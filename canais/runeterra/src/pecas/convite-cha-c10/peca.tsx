import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, Menina, mix, num, pag, Pagina, Quadro, quica, rnd, suave, Traco, useArte, useCena, VERDE } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Convite para o chá',
  descricao: 'O gelo dos braços de uma menina racha e cai, uma placa de caveira avisa do perigo e uma xícara fumegante chega deslizando e empurra a placa para fora. Para quem cuida, avisa e acolhe.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoCura: num('O gelo racha em (s)', 0.84), tempoSolta: num('O gelo cai em (s)', 1.48), tempoPlaca: num('A placa aparece em (s)', 2.94), tempoMorte: num('A placa treme em (s)', 4.54), tempoConvida: num('A xícara chega em (s)', 5.3), tempoCha: num('O vapor sobe em (s)', 6.24) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSolta ?? 1.48, tv = campos.tempoConvida ?? 5.3
  const chega = P(0, 0.5, quica), men = P(0.15, 0.45, quica), racha = P(campos.tempoCura, 0.5), solto = P(ts, 0.6, cai), alivio = P(ts, 0.45, quica), placa = P(campos.tempoPlaca, 0.45, quica), medo = P(campos.tempoMorte, 0.3) * (1 - P(tv, 0.3)), xic = P(tv, 0.8, quica), foge = P(tv + 0.3, 0.6, suave), cha = P(campos.tempoCha, 0.5)
  const frio = (1 - alivio) * Math.sin(T * 42) * 5
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[1040, 968]} ate={[1870, 964]} q={P(0, 0.4)} s={9} />
        <g transform={`translate(${1735 + foge * 420} ${962 + (1 - placa) * 700}) rotate(${Math.sin(T * 26) * 3 * medo + foge * 40 + 3})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -13 0 L -10 -400 L 12 -400 L 13 0 Z" fill="#6B4A2C" /><path d="M -118 -560 L 112 -574 L 124 -346 L -110 -336 Z" fill="#A8743C" />
          <g transform={`translate(4 -462) scale(${1 + medo * 0.14})`} fill="#fff"><path d="M -34 30 L -34 58 L 34 58 L 34 30 Z" /><circle r={56} cy={-8} /><circle cx={-21} cy={-6} r={13} fill="#111" /><circle cx={21} cy={-6} r={13} fill="#111" /><path d="M -12 34 V 58 M 12 34 V 58" strokeWidth={7} /></g>
        </g>
        <Menina x={1440 + frio - placa * 30 - medo * 34 - xic * 10} y={960 + (1 - men) * 620 - Math.sin(alivio * Math.PI) * 34} s={1.95} linha="#111" giro={-medo * 7 - cha * 5}>
          {[-1, 1].map((k) => <g key={k} opacity={1 - solto} transform={`translate(${k * (34 + solto * 46)} ${-84 + solto * 90}) rotate(${k * (14 + solto * 80)})`} stroke="#111" strokeWidth={4} strokeLinejoin="round">
            <path d="M -21 -36 L 14 -42 L 25 8 L 12 40 L -18 36 L -26 0 Z" fill="#A9E3FF" opacity={0.92} /><path d="M -12 -24 L -4 -6" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
            <path d="M 0 -40 L 8 -18 L -6 0 L 10 16 L 0 37" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - racha} fill="none" strokeWidth={5} opacity={racha > 0 ? 1 : 0} />
          </g>)}
        </Menina>
        {Array.from({ length: 12 }, (_, i) => { const q = P((campos.tempoCura ?? 0.84) + i * 0.04, 0.65, suave); return q > 0 && q < 1 ? <path key={i} d="M -18 0 H 18 M 0 -18 V 18" transform={`translate(${mix(990, 1440 + (rnd(i) - 0.5) * 220, q)} ${mix(520, 790, q) - Math.sin(q * Math.PI) * (90 + rnd(i + 3) * 160)}) rotate(${q * 90})`} stroke={VERDE} strokeWidth={13} strokeLinecap="round" opacity={Math.min(1, (1 - q) * 4)} /> : null })}
        {xic > 0 ? <g transform={`translate(${mix(620, 1690, xic)} 958) rotate(${(1 - Math.min(1, xic)) * -10})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M 92 -128 Q 168 -130 150 -70 Q 134 -24 72 -34" fill="none" strokeWidth={22} /><path d="M 92 -128 Q 168 -130 150 -70 Q 134 -24 72 -34" fill="none" stroke="#F3D9FF" strokeWidth={8} />
          <path d="M -108 -160 L 108 -160 Q 104 -20 40 -8 L -40 -8 Q -104 -20 -108 -160 Z" fill="#F3D9FF" /><ellipse cy={-160} rx={108} ry={24} fill="#C9772E" /><path d="M -140 0 Q 0 26 140 0 Q 0 -18 -140 0 Z" fill="#F3D9FF" />
          {[-44, 0, 44].map((k, i) => <path key={k} d={`M ${k} -200 q ${26 + Math.sin(T * 4 + i) * 10} -46 0 -84 q ${-28 + Math.sin(T * 3 + i) * 10} -40 0 -80`} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - P(tv + 0.5 + i * 0.1, 0.5)} stroke="#9AA0AC" strokeWidth={12} fill="none" strokeLinecap="round" opacity={P(tv + 0.5 + i * 0.1, 0.1) * (0.6 + 0.4 * cha)} />)}
        </g> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={120} y={235} w={860} h={700} transform={`translateX(${(1 - chega) * -1050}px) rotate(${abalo(campos.tempoCura, 2, 6) + Math.sin(P(tv, 0.5) * Math.PI) * 3}deg)`} />
    </Pagina>
  )
}
