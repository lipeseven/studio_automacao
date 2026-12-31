import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, cam, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Duas contas em aberto',
  descricao: 'Página branca em zigue-zague: um GIF solto com o seu bilhete e, na segunda pergunta, uma arte em quadro com outro bilhete do lado oposto; no fim os dois bilhetes são circulados à mão.',
  motor: 'remotion',
  campos: {
    ...pag,
    gif: { tipo: 'imagem', rotulo: 'GIF do primeiro assunto', padrao: '' },
    bilhete1: txt('Bilhete 1'), tempoBilhete1: num('Bilhete 1 entra em (s)', 1.7),
    tempoSegunda: num('Segunda arte entra em (s)', 4),
    ...cam('', 'Arte do segundo assunto'),
    bilhete2: txt('Bilhete 2'), tempoBilhete2: num('Bilhete 2 entra em (s)', 4.6),
    tempoCirculo: num('Círculos à mão em (s)', 7.2),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSegunda ?? 4, tc = campos.tempoCirculo ?? 7.2
  const e1 = P(0, 0.5, quica), e2 = P(ts, 0.5, quica)
  const b1 = P(campos.tempoBilhete1, 0.5, quica), b2 = P(campos.tempoBilhete2, 0.5, quica)
  // Sozinho, o primeiro par fica no meio da página; quando o segundo chega, sobe para dar lugar.
  const sobe = P(ts, 0.55, suave)
  const y1 = mix(330, 165, sobe)
  const bilhete = (t: string, x: number, y: number, e: number, giro: number, de: number, tq: number) => e > 0 ? (
    <div style={{ position: 'absolute', left: x, top: y, width: 640, height: 250, transform: `translateX(${(1 - e) * de}px) rotate(${giro + Math.sin(T * 2.2 + x) * 1.2 + abalo(tq, 3)}deg)`, transformOrigin: '50% 0%' }}>
      <div style={{ position: 'absolute', inset: 0, background: '#FFF6CF', border: '6px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 88, lineHeight: 1.25, fontWeight: 700, color: '#111', whiteSpace: 'nowrap' }}>{t}</div>
      <div style={{ position: 'absolute', left: 302, top: -18, width: 36, height: 36, borderRadius: '50%', background: '#17132B', border: '5px solid #111' }} />
    </div>
  ) : null
  const circulo = (x: number, y: number, t0: number) => <g transform={`translate(${x} ${y})`}><Risca q={P(t0, 0.45, suave)} w={13} cor="#D62828" d="M -250 -86 Q 40 -168 280 -84 Q 392 0 270 92 Q 20 168 -262 96 Q -396 14 -276 -78 Q -130 -146 60 -138" /></g>
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {campos.gif ? <Img src={staticFile(campos.gif)} style={{ position: 'absolute', left: 230, top: y1, width: 860, height: 366, objectFit: 'cover', transform: `translateY(${(1 - e1) * 900}px)` }} /> : null}
      {bilhete(campos.bilhete1, 1170, y1 + 60, b1, 4, 1000, tc)}
      <Quadro src={campos.imagem} a={a} x={960} y={600} w={860} h={390} transform={`translateX(${(1 - e2) * 1100}px)`} />
      {bilhete(campos.bilhete2, 190, 670, b2, -4, -1000, tc + 0.35)}
      <Desenho>{circulo(1490, y1 + 186, tc)}{circulo(510, 796, tc + 0.35)}</Desenho>
    </Pagina>
  )
}
