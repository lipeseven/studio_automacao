import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Corrente, Desenho, mix, num, OURO, pag, Pagina, Quadro, quica, solta, suave, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro usado como canhão',
  descricao: 'Correntes prendem o quadro, puxam-no até ele mirar para o lado e o disparo sai dele com coice. Para quem é preso e usado como arma.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), videoInicio: num('Início no vídeo (s)', 0), tempoPrende: num('Correntes prendem em (s)', 0.18), tempoMira: num('Miram em (s)', 1.3), tempoDispara: num('Dispara em (s)', 1.86) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tp = campos.tempoPrende ?? 0.18, tm = campos.tempoMira ?? 1.3, td = campos.tempoDispara ?? 1.86
  const prende = P(tp, 0.35, solta), mira = P(tm, 0.4, quica), tiro = P(td, 0.16, solta), coice = P(td, 0.07) * (1 - P(td + 0.07, 0.45, suave))
  const luta = prende * (1 - mira) * Math.sin(T * 21) * 9, giro = luta * 0.22 - mira * 9, dx = luta - mira * 60 - coice * 95, dy = abalo(tp + 0.3, 12) + mira * 30
  const cy = 560 + dy
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Corrente de={[-60, 360]} ate={[380 + dx, 420 + dy]} q={prende} arco={(1 - mira) * 14} />
        <Corrente de={[-60, 1010]} ate={[390 + dx, 800 + dy]} q={prende} arco={(1 - mira) * 14} />
        <Corrente de={[760, 1140]} ate={[830 + dx, 860 + dy]} q={prende} />
        {tiro > 0 ? [[230, OURO, 0.5], [140, '#FFE79A', 0.9], [64, '#fff', 1]].map(([w, c, o], i) => <path key={i} d={`M ${1130 + dx} ${cy - 90} L ${mix(1130, 2150, tiro)} ${mix(cy - 90, 290, tiro)}`} stroke={c as string} strokeWidth={(w as number) * (0.9 + Math.sin(T * 50 + i) * 0.1)} opacity={o as number} strokeLinecap="round" />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} x={320} y={280} w={940} h={590} transform={`translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(${1 - mira * 0.04 + coice * 0.03})`} />
      <Desenho>
        <Corrente de={[400 + dx, 330 + dy]} ate={[1190 + dx, 850 + dy + giro * 5]} q={P(tp + 0.25, 0.35)} arco={20} />
        <Corrente de={[1190 + dx, 310 + dy + giro * 10]} ate={[400 + dx, 860 + dy]} q={P(tp + 0.4, 0.35)} arco={20} />
        {tiro > 0 ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = P(td + i * 0.02, 0.5), g = -0.9 + i * 0.26; return <circle key={i} cx={1260 + dx + Math.cos(g) * k * 330} cy={cy - 80 + Math.sin(g) * k * 330} r={26 * (1 - k)} fill={OURO} stroke="#111" strokeWidth={5} /> }) : null}
      </Desenho>
    </Pagina>
  )
}
