import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Desenho, Texto, cai, contorno, mix, num, quica, rnd, solta, txt, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Duas lâminas, duas palavras',
  descricao: 'Tela preta: uma imagem com duas armas, uma acima da outra, é separada ao meio. A de cima entra com a primeira palavra; a de baixo desliza depois, as duas se chocam com faísca e a segunda palavra fica vermelha na fala.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Imagem com as duas armas (fundo preto)', padrao: '' },
    proporcao: num('Proporção da imagem (largura / altura)', 2.8),
    palavra1: txt('Primeira palavra'), tempo1: num('Palavra 1 entra em (s)', 1.6),
    tempoSegunda: num('Segunda arma entra em (s)', 2.2),
    tempoChoque: num('Choque em (s)', 3.2),
    palavra2: txt('Segunda palavra'), tempo2: num('Palavra 2 entra em (s)', 4),
  },
}

const W = 1720

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const h = W / (campos.proporcao ?? 2.8), m = h / 2
  const tc = campos.tempoChoque ?? 3.2
  const e1 = P(0, 0.75), e2 = P(campos.tempoSegunda, 0.5)
  const bate = P(tc, 0.18, cai), volta = P(tc + 0.18, 0.9, quica), junto = bate * (1 - volta * 0.55)
  const p1 = P(campos.tempo1, 0.35, quica), p2 = P(campos.tempo2, 0.3, quica)
  const ti = tc + 0.18, tr = abalo(ti, 16)
  const deriva = Math.sin(T * 1.3) * 8
  const metade = (baixo: boolean, x: number, y: number, giro: number, o: number) => (
    <div style={{ position: 'absolute', left: 100, top: y, width: W, height: m, overflow: 'hidden', opacity: o, transform: `translateX(${x}px) rotate(${giro}deg)`, mixBlendMode: 'lighten' }}>
      {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 0, top: baixo ? -m : 0, width: W, height: h }} /> : null}
    </div>
  )
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${tr}px, ${tr * 0.6}px)` }}>
        {metade(false, (1 - e1) * 1900, 70 + deriva + junto * 105, junto * 5, 1)}
        {metade(true, (1 - e2) * -1900, 480 - deriva - junto * 95, junto * -5, 1)}
        <Brilho x={960} y={440} r={420} o={T > ti ? Math.exp(-(T - ti) * 3.2) * 1.2 : 0} cor="255,90,80" />
        <Desenho>
          {T > ti ? Array.from({ length: 22 }, (_, i) => {
            const q = solta(Math.min(1, (T - ti) / (0.5 + rnd(i) * 0.5)))
            const g = rnd(i + 5) * Math.PI * 2, r = q * (220 + rnd(i + 8) * 430)
            const x = 960 + Math.cos(g) * r, y = 440 + Math.sin(g) * r * 0.7 + q * q * 130
            return q < 1 ? <path key={i} d={`M ${x} ${y} l ${-Math.cos(g) * 34 * (1 - q)} ${-Math.sin(g) * 34 * (1 - q)}`} stroke={i % 3 ? '#FFD9A0' : '#fff'} strokeWidth={7} strokeLinecap="round" opacity={1 - q} /> : null
          }) : null}
        </Desenho>
      </AbsoluteFill>
      <Texto claro x={560} y={920} tam={150} o={p1} dy={(1 - p1) * 70}>{campos.palavra1}</Texto>
      {campos.palavra2 && p2 > 0 ? (
        <div style={{ position: 'absolute', left: 1330, top: 920, transform: `translate(-50%, -50%) scale(${mix(1.6, 1, p2)})`, opacity: Math.min(1, p2), fontSize: 180, lineHeight: 1.2, fontWeight: 700, whiteSpace: 'nowrap', color: identidade.paleta.destaque ?? '#E3172D', textShadow: contorno(6) }}>{campos.palavra2}</div>
      ) : null}
    </AbsoluteFill>
  )
}
