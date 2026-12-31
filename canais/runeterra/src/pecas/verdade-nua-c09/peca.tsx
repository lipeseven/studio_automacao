import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, ROXO, Risca, Texto, cam, limita, mix, num, pag, quica, rabisco, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'
import { Boneco } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Verdade descoberta e vitória quase cheia',
  descricao: 'Página branca: uma folha com o nome da fonte e a arte; ao lado, alguém puxa o pano que cobria uma palavra e, embaixo, uma barra enche até faltar um fio para o fim. Para segredos revelados sem medo por quem se acha com o jogo ganho.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), fonte: txt('Nome da fonte na folha', 'Biografia'), tempoFonte: num('A folha se escreve em (s)', 0.4), quem: txt('Quem puxa o pano'), tempoQuem: num('A pessoa chega em (s)', 1.74), palavra: txt('Palavra coberta'), tempoRevela: num('O pano voa em (s)', 2.8), barra: txt('Nome da barra'), tempoBarra: num('A barra enche em (s)', 5), tempoQuase: num('A barra para quase cheia em (s)', 5.96) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRevela ?? 2.8, tb = campos.tempoBarra ?? 5, tq = campos.tempoQuase ?? 5.96
  const entra = P(0, 0.45, quica), escreve = P(campos.tempoFonte, 0.9, suave), pano = P(0.35, 0.45, quica), chega = P(campos.tempoQuem, 0.55, solta), puxa = P(tr - 0.22, 0.24, suave), voa = P(tr, 0.7, solta), pal = P(tr, 0.4, quica)
  const caixa = P(tb - 0.35, 0.35, quica), enche = P(tb, Math.max(0.3, tq - tb), suave) * 0.955, tensa = P(tq, 0.2), bx = 960, bw = 800
  const nervo = Math.sin(T * 9) * 5
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '450px 640px', transform: `translateY(${(1 - entra) * 1050}px) rotate(${-2 + Math.sin(T * 1.5) * 0.5}deg)` }}>
        <Desenho><path d="M 150 232 L 752 226 L 758 1026 L 144 1030 Z" fill="#F4EAD2" stroke="#111" strokeWidth={9} strokeLinejoin="round" /></Desenho>
        <Texto x={450} y={295} tam={82} o={P(campos.tempoFonte, 0.3)}>{campos.fonte}</Texto>
        <Quadro src={campos.imagem} a={a} x={200} y={365} w={500} h={440} />
        <Desenho>{[0, 1, 2].map((i) => <Risca key={i} d={rabisco(205, 868 + i * 52, i === 2 ? 300 : 470, i + 2)} q={limita(escreve * 3 - i)} cor="#6A5A48" w={7} />)}</Desenho>
      </div>
      <Desenho>{pal > 0 ? Array.from({ length: 9 }, (_, i) => { const g = Math.PI * (1 + i / 8), q = P(tr + 0.05, 0.5), d = 330 + q * 90; return <path key={i} d={`M ${1290 + Math.cos(g) * d * 1.05} ${430 + Math.sin(g) * d * 0.5} l ${Math.cos(g) * 56} ${Math.sin(g) * 40}`} stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={1 - P(tr + 0.7, 0.6)} /> }) : null}</Desenho>
      <Texto x={1290} y={445} tam={150} o={pal} esc={mix(0.7, 1, pal)} giro={Math.sin(T * 1.7) * 0.8}>{campos.palavra}</Texto>
      <Desenho>
        {pano > 0 && voa < 1 ? <g transform={`translate(${puxa * 40 + voa * 900} ${(1 - pano) * -700 - Math.sin(voa * Math.PI) * 260}) rotate(${voa * 46} 1290 440)`} opacity={1 - P(tr + 0.45, 0.25)} stroke="#111" strokeWidth={10} strokeLinejoin="round">
          <path d={`M 962 346 Q 1120 ${304 + nervo} 1290 328 T 1620 338 Q ${1652 + puxa * 60} 450 ${1634 + puxa * 80} 566 Q 1580 536 1530 570 T 1420 562 T 1300 574 T 1180 558 T 1070 574 T 950 556 Q 936 440 962 346 Z`} fill={ROXO} />
          <path d="M 1060 370 Q 1040 470 1064 536 M 1230 352 Q 1246 450 1226 540 M 1430 358 Q 1410 460 1440 536 M 1560 366 Q 1576 450 1556 530" fill="none" stroke="#5B2A9A" strokeWidth={9} strokeLinecap="round" />
        </g> : null}
        <Boneco x={mix(2060, 1765, chega)} y={690} s={-1.25} sy={1.25} cor="#7C5230" passo={chega < 1 ? Math.sin(T * 12) * 22 : 0} giro={puxa * (1 - P(tr + 0.3, 0.4)) * 12} pose={pal > 0 ? 'bracos' : 'pe'} />
        {caixa > 0 ? <g transform={`translate(${tensa * Math.sin(T * 40) * 2.5} ${(1 - caixa) * 260})`} strokeLinejoin="round">
          <path d={`M ${bx} 884 L ${bx + bw} 878 L ${bx + bw + 4} 992 L ${bx - 4} 996 Z`} fill="#fff" stroke="#111" strokeWidth={10} />
          {enche > 0 ? <path d={`M ${bx + 13} 897 L ${bx + 13 + (bw - 26) * enche} 892 q 8 24 -2 46 q 10 22 0 42 L ${bx + 10} 983 Z`} fill={ROXO} /> : null}
          <path d={`M ${bx + 34} 916 L ${bx + 34 + (bw - 90) * enche} 912`} stroke="#CDA6FF" strokeWidth={12} strokeLinecap="round" opacity={enche > 0.05 ? 1 : 0} />
        </g> : null}
      </Desenho>
      <Texto x={1765} y={738} tam={66} o={P((campos.tempoQuem ?? 1.74) + 0.1, 0.3)}>{campos.quem}</Texto>
      <Texto x={bx + bw / 2} y={822} tam={92} o={caixa} dy={(1 - caixa) * 260}>{campos.barra}</Texto>
    </Pagina>
  )
}
