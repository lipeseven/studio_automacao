import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, naTela, num, Onda, suave, Tela, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Lágrima no silêncio',
  descricao: 'Close em tela cheia que perde a cor: uma lágrima desce pelo rosto, cai e faz a linha reta do som ondular uma vez só antes de voltar ao silêncio. Para choro calado.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.693), olhoX: num('Olho X na arte', 0.572), olhoY: num('Olho Y na arte', 0.205), queixoX: num('Fim do rosto X na arte', 0.566), queixoY: num('Fim do rosto Y na arte', 0.262), tempoLagrima: num('A lágrima nasce em (s)', 0.4), tempoCai: num('A gota cai em (s)', 1.06) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), em = naTela(a, campos.proporcao ?? 1.693)
  const o = em(campos.olhoX ?? 0.572, campos.olhoY ?? 0.205), q = em(campos.queixoX ?? 0.566, campos.queixoY ?? 0.262)
  const tc = campos.tempoCai ?? 1.06, tl = campos.tempoLagrima ?? 0.4, desce = P(tl, Math.max(0.2, tc - tl), suave), queda = P(tc, 0.42, cai), Y = 900, t = T - tc - 0.42
  const x = mix(o[0], q[0], desce), y = mix(mix(o[1], q[1], desce), Y, queda), cor = P(0, 1.2, suave)
  const forca = (u: number) => { if (t <= 0) return 0; const d = Math.abs(u * 1920 - q[0]) / 1920; return 95 * Math.exp(-t * 2.6) * Math.exp(-Math.pow((d - t * 0.42) * 9, 2)) }
  return (
    <Tela src={campos.imagem} a={a} filtro={`saturate(${1 - cor * 0.75}) brightness(${1 - cor * 0.18})`}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(5,8,25,0) 30%, rgba(5,8,25,0.85) 100%)', opacity: 0.4 + cor * 0.6 }} />
      <Desenho>
        {desce > 0 ? <path d={`M ${o[0]} ${o[1]} Q ${mix(o[0], q[0], 0.5) + 9} ${mix(o[1], q[1], 0.5)} ${mix(o[0], q[0], desce)} ${mix(o[1], q[1], desce)}`} stroke="#D9ECFF" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.65} /> : null}
        {desce > 0 && queda < 1 ? <g transform={`translate(${x} ${y}) scale(${0.75 + desce * 0.35} ${0.75 + desce * 0.35 + queda * 0.4})`}><path d="M 0 -30 Q 22 2 14 16 Q 0 32 -14 16 Q -22 2 0 -30 Z" fill="#D9ECFF" stroke="#5E8FC9" strokeWidth={4} /><circle cx={-5} cy={12} r={4} fill="#fff" /></g> : null}
        <Onda y={Y} T={T} forca={forca} />
      </Desenho>
    </Tela>
  )
}
