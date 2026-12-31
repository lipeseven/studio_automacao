import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Camelo, Casa, Desenho, Mae, Menina, Pagina, Quadro, Risca, Traco, cam, num, pag, quica, rnd, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Deus que se põe no lugar das coisas',
  descricao: 'Página branca: a figura fica numa faixa no alto e, embaixo, o mundo é desenhado (casas, camelo, gente); cada coisa é apagada a riscos, sobra só um lugar tracejado, e em cada lugar surge a cara da própria figura. Para quem destrói e se coloca no lugar.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Figura na faixa'), zoomRosto: num('Zoom do rosto nos círculos', 2.4), rostoX: num('Rosto na arte: X (0 a 1)', 0.5), rostoY: num('Rosto na arte: Y (0 a 1)', 0.1), tempoMundo: num('O mundo se desenha em (s)', 0.52), tempoApaga: num('Começa a apagar em (s)', 4.1), tempoTroca: num('Começa a se colocar no lugar em (s)', 5.9) },
}

const XS = [300, 630, 960, 1290, 1620], BASE = 985, CY = 868

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const tm = campos.tempoMundo ?? 0.52, ta = campos.tempoApaga ?? 4.1, tt = campos.tempoTroca ?? 5.9, entra = P(0, 0.45, quica)
  const rosto = { z: campos.zoomRosto ?? 2.4, origem: `${(campos.rostoX ?? 0.5) * 100}% ${(campos.rostoY ?? 0.1) * 100}%` }
  const coisa = (i: number) => {
    if (i === 0) return <Casa x={XS[0]} y={BASE} s={0.9} />
    if (i === 1) return <Camelo x={XS[1]} y={BASE} s={1.15} T={T} anda={false} />
    if (i === 2) return <Mae x={XS[2]} y={BASE} s={1.15} giro={Math.sin(T * 2) * 2} />
    if (i === 3) return <Casa x={XS[3]} y={BASE} s={0.82} cor="#CF9552" />
    return <Menina x={XS[4]} y={BASE - Math.abs(Math.sin(T * 5)) * 16} s={1} />
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={250} y={150} w={1420} h={520} transform={`translateY(${(1 - entra) * -900}px)`} />
      <Desenho>
        <path d="M -40 992 Q 300 968 700 986 T 1400 982 T 1960 988 L 1960 1130 L -40 1130 Z" fill={AREIA} opacity={P(0.1, 0.4)} /><Traco de={[-30, 990]} ate={[1950, 988]} q={P(0.1, 0.6)} s={4} w={9} />
        {XS.map((x, i) => {
          const nasce = P(tm + i * 0.22, 0.42, quica), t = ta + i * 0.24, risca = P(t, 0.34, suave), some = P(t + 0.26, 0.16), vazio = P(t + 0.32, 0.2) * (1 - P(tt + i * 0.3, 0.2))
          return (
            <g key={x}>
              {some < 1 && nasce > 0 ? <g opacity={1 - some} transform={`translate(${x} ${BASE}) scale(${nasce}) translate(${-x} ${-BASE})`}>{coisa(i)}</g> : null}
              {risca > 0 && some < 1 ? <Risca d={`M ${x - 150} 735 L ${x + 150} 765 L ${x - 150} 820 L ${x + 150} 850 L ${x - 150} 905 L ${x + 150} 935 L ${x - 130} 980`} q={risca} cor="#fff" w={66} o={1 - some} /> : null}
              {risca > 0 && T < t + 1 ? Array.from({ length: 6 }, (_, k) => { const u = (T - t) / 1; return <circle key={k} cx={x + (rnd(k + i * 7) - 0.5) * 260 + u * 40} cy={860 + (rnd(k + i) - 0.5) * 160 + u * u * 110} r={10 * (1 - u)} fill="#B9A98C" /> }) : null}
              {vazio > 0 ? <circle cx={x} cy={CY} r={112} fill="none" stroke="#111" strokeWidth={7} strokeDasharray="24 19" opacity={vazio} transform={`rotate(${T * 12} ${x} ${CY})`} /> : null}
            </g>
          )
        })}
      </Desenho>
      {XS.map((x, i) => { const q = P(tt + i * 0.3, 0.38, quica); return q > 0 ? <Quadro key={x} src={campos.imagem} a={rosto} x={x - 122} y={CY - 122} w={244} h={244} redondo transform={`translateY(${Math.sin(T * 2.4 + i) * 4 + abalo(tt + i * 0.3 + 0.1, 8)}px) scale(${q})`} /> : null })}
    </Pagina>
  )
}
