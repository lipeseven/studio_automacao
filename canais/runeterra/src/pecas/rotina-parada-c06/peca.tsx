import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Chama, Desenho, Tela, Texto, cam, mix, num, quica, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Rotina que parou',
  descricao: 'Arte em tela cheia que ganha sinais de vida comum, um por palavra: panela fumegando, roupa balançando no varal, lamparina acesa. Na última frase tudo congela, a cor vai embora e só a chama continua.',
  motor: 'remotion',
  campos: {
    ...cam(), tempoPanela: num('Panela em (s)', 0.02), tempoRoupa: num('Roupa no varal em (s)', 1.06), tempoLamparina: num('Lamparina em (s)', 2.22), tempoAcende: num('A lamparina acende em (s)', 2.6),
    tempoPara: num('Tudo para em (s)', 3.5), texto: txt('Frase final'), tempoTexto: num('Frase final em (s)', 3.5),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPara ?? 3.5, para = P(tp, 0.6, suave), V = T < tp ? T : tp + (1 - Math.exp(-(T - tp) * 3)) / 3 // o vento e o vapor param aos poucos
  const pan = P(campos.tempoPanela, 0.45, quica), lam = P(campos.tempoLamparina, 0.45, quica), fogo = P(campos.tempoAcende, 0.4, quica), tx = P(campos.tempoTexto, 0.5)
  const tr = campos.tempoRoupa ?? 1.06, corda = P(tr - 0.15, 0.4, quica), altura = (x: number) => 150 + Math.sin((x / 1920) * Math.PI) * 74
  const roupas = [
    { x: 420, c: '#C94F4F', d: 'M -62 0 L 62 0 L 118 62 L 82 104 L 62 80 L 66 236 L -66 236 L -62 80 L -82 104 L -118 62 Z' },
    { x: 760, c: '#F2E6C8', d: 'M -112 0 L 112 0 L 106 254 Q 40 240 0 256 Q -50 240 -106 252 Z' },
    { x: 1110, c: '#4F78B5', d: 'M -66 0 L 66 0 L 84 262 L 18 262 L 0 104 L -18 262 L -84 262 Z' },
    { x: 1440, c: '#E0A63C', d: 'M -62 0 L 62 0 L 118 62 L 82 104 L 62 80 L 66 206 L -66 206 L -62 80 L -82 104 L -118 62 Z' },
  ]
  return (
    <Tela src={campos.imagem} a={a} filtro={`saturate(${1 - para * 0.82}) brightness(${1 - para * 0.28})`}>
      <Desenho>
        <g style={{ filter: `saturate(${1 - para * 0.6})` }}>
          <path d={`M -20 ${150 - (1 - corda) * 260} Q 960 ${298 - (1 - corda) * 520} 1940 ${150 - (1 - corda) * 260}`} fill="none" stroke="#111" strokeWidth={13} /><path d={`M -20 ${150 - (1 - corda) * 260} Q 960 ${298 - (1 - corda) * 520} 1940 ${150 - (1 - corda) * 260}`} fill="none" stroke="#D9C39A" strokeWidth={5} />
          {roupas.map((r, i) => { const q = P(tr + i * 0.13, 0.4, quica); return q > 0 ? <g key={i} transform={`translate(${r.x} ${altura(r.x) - (1 - q) * 480}) rotate(${Math.sin(V * 2.6 + i * 0.9) * 8}) skewX(${Math.sin(V * 3.1 + i) * 6})`} stroke="#111" strokeWidth={9} strokeLinejoin="round"><path d={r.d} fill={r.c} /><path d="M -46 -18 L -42 22 M 46 -18 L 42 22" stroke="#111" strokeWidth={15} strokeLinecap="round" /></g> : null })}
          <g transform={`translate(400 ${900 + (1 - pan) * 620})`} stroke="#111" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round">
            <g stroke="none"><Chama x={-70} y={10} s={0.62} T={T} /><Chama x={0} y={16} s={0.78} T={T} i={1} /><Chama x={72} y={10} s={0.6} T={T} i={2} /></g>
            <path d="M -130 26 L 130 4 M -128 2 L 132 28" stroke="#111" strokeWidth={34} /><path d="M -130 26 L 130 4 M -128 2 L 132 28" stroke="#7A4B2A" strokeWidth={18} />
            <path d="M -176 -236 Q -196 -44 -84 -40 L 84 -40 Q 196 -44 176 -236 Z" fill="#3C3F4A" /><ellipse cy={-236} rx={182} ry={42} fill="#262830" /><ellipse cy={-232} rx={156} ry={30} fill="#D98A35" />
            {[-90, -20, 60, 110].map((x, i) => <circle key={x} cx={x} cy={-236 + (i % 2) * 8} r={15 + Math.sin(V * 9 + i * 2) * 7} fill="#F0B35E" strokeWidth={5} />)}
          </g>
          {pan > 0.5 ? [0, 1, 2, 3, 4].map((i) => { const u = (V * 0.55 + i / 5) % 1; return <path key={i} d={`M ${290 + i * 55} ${640 - u * 210} q ${26 + Math.sin(V * 3 + i) * 14} -36 0 -72 t 0 -72`} fill="none" stroke="#fff" strokeWidth={20} strokeLinecap="round" opacity={Math.sin(u * Math.PI) * 0.85 * (1 - para)} /> }) : null}
        </g>
        <g transform={`translate(1530 ${900 + (1 - lam) * 620})`} stroke="#111" strokeWidth={10} strokeLinejoin="round">
          <path d="M -150 30 L -140 -96 L 140 -96 L 150 30 Z" fill="#9A6B3E" /><path d="M -146 -34 L 146 -34" />
          <path d="M -72 -96 L -58 -132 L 58 -132 L 72 -96 Z" fill="#C9962E" /><path d="M -58 -132 Q -92 -240 -40 -310 L 40 -310 Q 92 -240 58 -132 Z" fill="#FFF3C9" fillOpacity={0.55} /><path d="M -52 -310 L -30 -350 L 30 -350 L 52 -310 Z" fill="#C9962E" /><path d="M -34 -350 Q 0 -420 34 -350" fill="none" />
          <g stroke="none"><Chama y={-150} s={0.72 * fogo} T={T} i={4} /></g>
        </g>
      </Desenho>
      <Brilho x={1530} y={690} r={330 + Math.sin(T * 11) * 14} o={fogo * (0.55 + 0.1 * Math.sin(T * 13))} cor="255,180,70" />
      <Texto x={960} y={1000} tam={112} claro o={tx} dy={mix(40, 0, tx)}>{campos.texto}</Texto>
    </Tela>
  )
}
