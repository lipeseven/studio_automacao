import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { cam, Desenho, mix, num, pag, Pagina, Quadro, quica, solta, suave, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Garra que abre o segundo quadro',
  descricao: 'Um quadro largo é empurrado para o lado enquanto três cortes de garra rasgam a página; os cortes se alargam até virar o quadro do segundo personagem. Uma legenda para cada um. Para comparar dois seres parecidos com motivos diferentes.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Primeiro'), ...cam('2', 'Segundo'),
    tempoMorde: num('O primeiro mastiga em (s)', 3.24), texto1: txt('Legenda do primeiro'), tempoTexto1: num('Legenda do primeiro em (s)', 3.54),
    tempoCorta: num('As garras cortam em (s)', 4.52), texto2: txt('Legenda do segundo'), tempoTexto2: num('Legenda do segundo em (s)', 6), tempoCresce: num('O segundo cresce em (s)', 6.46),
    tamanho: num('Tamanho das legendas (px)', 80),
  },
}

const X = 985, Y = 165, W = 785, H = 700, INCL = 130

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tc = campos.tempoCorta ?? 4.52, tm = campos.tempoMorde ?? 3.24, tam = campos.tamanho ?? 80
  const cede = P(tc, 0.5, quica), abre = P(tc + 0.3, 0.45, suave), cresce = P(campos.tempoCresce, 0.45, quica)
  const morde = T > tm && T < tm + 1.1 ? Math.sin(((T - tm) / 1.1) * Math.PI) * Math.sin((T - tm) * 17) : 0
  const treme = abalo(tc, 12)
  const x1 = mix(330, 150, cede), w1 = mix(1260, 785, cede)
  const faixa = (k: number) => {
    const r = P(tc + k * 0.05, 0.2, solta), hw = mix(9 + r * 16, W / 6 + INCL + 45, abre), c = (W * (k + 0.5)) / 3
    const y0 = -20, y1 = y0 + (H + 40) * r, em = (y: number) => c + INCL * (1 - (2 * y) / H)
    return r > 0 ? `M ${em(y0) - hw} ${y0} L ${em(y0) + hw} ${y0} L ${em(y1) + hw * mix(0.7, 1, abre)} ${y1} L ${em(y1) - hw * mix(0.7, 1, abre)} ${y1} Z` : ''
  }
  const corte = [0, 1, 2].map(faixa).filter(Boolean).join(' ')
  const t1 = P(campos.tempoTexto1, 0.35, quica), t2 = P(campos.tempoTexto2, 0.35, quica)

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={x1} y={Y} w={w1} h={H} origem="50% 100%" transform={`translateX(${treme}px) rotate(${morde * 1.3 - Math.sin(cede * Math.PI) * 3}deg) scale(1 ${1 + morde * 0.025})`} />
      <Texto x={x1 + w1 / 2} y={945} tam={tam} o={t1} dy={(1 - t1) * 50}>{campos.texto1}</Texto>
      {corte ? (
        <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, transform: `scale(${1 + cresce * 0.045})`, transformOrigin: '50% 100%' }}>
          {abre < 1 ? <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d={corte} fill="#111" stroke="#111" strokeWidth={16} strokeLinejoin="round" opacity={1 - abre} /></svg> : null}
          <div style={{ position: 'absolute', inset: 0, clipPath: abre < 1 ? `path('${corte}')` : undefined }}>
            <Quadro src={campos.imagem2} a={b} x={0} y={0} w={W} h={H} />
          </div>
        </div>
      ) : null}
      <Texto x={X + W / 2} y={945} tam={tam} o={t2} dy={(1 - t2) * 50} esc={1 + cresce * 0.08}>{campos.texto2}</Texto>
      <Desenho>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const p = P(tc + 0.06, 0.6); return p > 0 && p < 1 ? <path key={i} d="M 0 0 L 26 9 L 8 28 Z" fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" opacity={1 - p} transform={`translate(${X + 90 + i * 88 + (i - 3.5) * p * 60} ${Y + 120 + ((i * 3) % 5) * 110 - Math.sin(p * Math.PI) * 90 + p * 130}) rotate(${p * 300 + i * 40})`} /> : null })}
      </Desenho>
    </Pagina>
  )
}
