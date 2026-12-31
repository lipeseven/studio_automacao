import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, OURO, Olhos, Texto, Topo, num, pag, quica, rnd, solta, suave, txt, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Luz na cara',
  descricao: 'A página está escura e cheia de bichos dormindo; uma fresta os incomoda, a cordinha da lâmpada é puxada e a página inteira acende na cara de um meme solto, com um despertador tocando ao lado. Para reações de quem é acordado à força.',
  motor: 'remotion',
  campos: {
    ...pag, meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.78),
    tempoFresta: num('A fresta de luz abre em (s)', 1.08), tempoReage: num('Os olhos abrem irritados em (s)', 3.2), tempoLuz: num('A luz acende em (s)', 4.78), tempoCara: num('O meme salta para a frente em (s)', 5.6), hora: txt('Hora no despertador', '3:00'), tempoHora: num('O despertador cai em (s)', 6.14),
  },
}

const LX = 1560, LY = 270
const BICHOS = [[330, 420, 1.5], [640, 700, 2], [930, 380, 1.2], [1180, 800, 1.7], [300, 860, 1.2], [1500, 640, 1.4], [1730, 890, 1.6], [820, 950, 1.1]]

export function Peca({ campos, identidade, fps }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const tl = campos.tempoLuz ?? 4.78, tr = campos.tempoReage ?? 3.2, tc = campos.tempoCara ?? 5.6, th = campos.tempoHora ?? 6.14
  const fresta = P(campos.tempoFresta, 0.6, suave), acende = P(tl, 0.28, solta), puxa = P(tl - 0.14, 0.12) * (1 - P(tl + 0.02, 0.3, quica)), meme = P(tl + 0.06, 0.4, quica), cara = P(tc, 0.35, quica), rel = P(th, 0.4, quica)
  const W = 1040, H = W / (campos.proporcaoMeme || 1.78), toca = rel >= 1 || T > th + 0.2 ? Math.sin(T * 55) * 5 : 0
  const lampada = (acesa: boolean) => (
    <g stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" transform={`rotate(${Math.sin(T * 1.8) * 2} ${LX} -200)`}>
      <path d={`M ${LX} -200 L ${LX} 130`} stroke={acesa ? '#111' : '#8C7AA8'} />
      <path d={`M ${LX + 42} 200 L ${LX + 46} ${390 + puxa * 50}`} stroke={acesa ? '#111' : '#8C7AA8'} strokeWidth={5} /><circle cx={LX + 46} cy={400 + puxa * 50} r={12} fill={OURO} />
      <circle cx={LX} cy={LY - 30} r={44} fill={acesa ? '#FFE98A' : '#57486E'} />
      <path d={`M ${LX - 34} 130 Q ${LX} 116 ${LX + 34} 130 L ${LX + 122} 232 Q ${LX} 250 ${LX - 122} 232 Z`} fill="#8E4BE0" />
      {acesa ? [-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M ${LX + i * 52} ${318 + (2 - Math.abs(i)) * 12} l ${i * 16} ${42 + Math.sin(T * 7 + i) * 7}`} stroke={OURO} strokeWidth={12} />) : null}
    </g>
  )
  return (
    <AbsoluteFill style={{ background: ABISMO, overflow: 'hidden' }}>
      {fresta > 0 ? <div style={{ position: 'absolute', left: 1838 - fresta * 26, top: -20, width: 10 + fresta * 52, height: 1120, background: '#FFF6D2', opacity: fresta, boxShadow: `0 0 ${90 * fresta}px ${40 * fresta}px rgba(255,240,190,0.35)` }} /> : null}
      <Desenho>
        {BICHOS.map(([x, y, s], i) => {
          const abre = P(tr + rnd(i) * 0.35, 0.18, quica), foge = P(campos.tempoFresta, 0.5, quica) * -16, sopro = Math.sin(T * 1.6 + i) * 7
          return (
            <g key={i} transform={`translate(${foge + Math.sin(T * 40 + i) * 3 * abre} ${sopro})`}>
              <g opacity={1 - Math.min(1, abre * 2)} fill="none" stroke="#9A7CC9" strokeWidth={7} strokeLinecap="round"><path d={`M ${x - 46 * s} ${y} q ${19 * s} ${15 * s} ${38 * s} 0 M ${x + 8 * s} ${y} q ${19 * s} ${15 * s} ${38 * s} 0`} /></g>
              <Olhos x={x} y={y} s={s} q={abre * (0.55 + 0.1 * Math.sin(T * 9 + i))} />
            </g>
          )
        })}
        {lampada(false)}
      </Desenho>
      <Topo campos={campos} claro />
      {acende > 0 ? (
        <div style={{ position: 'absolute', inset: 0, background: identidade.paleta.fundo ?? '#fff', clipPath: `circle(${acende * 2300}px at ${LX}px ${LY}px)` }}>
          <Desenho>{lampada(true)}</Desenho>
          {campos.meme ? <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 740 - W / 2, top: 610 - H / 2, width: W, height: H, transform: `translate(${abalo(tc, 20, 4)}px, ${(1 - meme) * 900}px) rotate(${-3 + cara * 2 + Math.sin(T * 34) * 0.6 * cara}deg) scale(${0.86 + cara * 0.28})` }} /> : null}
          {rel > 0 ? (
            <div style={{ position: 'absolute', inset: 0, transform: `translate(${toca}px, ${(1 - rel) * -900}px) rotate(${toca * 0.12}deg)` }}>
              <Desenho>
                <g transform="translate(1600 790)" stroke="#111" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round">
                  <path d="M -92 132 L -128 186 M 92 132 L 128 186" strokeWidth={22} /><path d="M -156 -78 Q -150 -176 -52 -160 Z M 156 -78 Q 150 -176 52 -160 Z" fill={OURO} />
                  <path d="M -168 0 Q -166 -164 2 -168 Q 168 -160 166 4 Q 160 164 -2 166 Q -164 160 -168 0 Z" fill="#D64B7F" /><path d="M -134 0 Q -130 -130 2 -134 Q 134 -128 132 2 Q 128 130 0 132 Q -130 128 -134 0 Z" fill="#FFF9EA" />
                  {[-1, 1].map((l) => <path key={l} d={`M ${l * 206} -96 q ${l * 26} 34 ${l * 6} 78`} fill="none" strokeWidth={9} />)}
                </g>
              </Desenho>
              <Texto x={1600} y={792} tam={92}>{campos.hora}</Texto>
            </div>
          ) : null}
          <Topo campos={campos} />
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
