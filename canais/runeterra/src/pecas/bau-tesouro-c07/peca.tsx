import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Coracao, Desenho, Mae, OURO, Pagina, Pai, Quadro, Texto, cam, limita, mix, num, pag, partes, quica, solta, suave, tempos, txt, useArte, useCena, X, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'O maior tesouro',
  descricao: 'Página branca: o quadro do personagem ganha um cargo novo por vez embaixo; ao lado, um explorador segue a trilha até um X, um baú salta da areia, se abre em luz e de dentro sai a pessoa amada. Para quem achou no amor o que procurava no mapa.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), cargos: txt('Cargos (separados por |)'), temposCargos: txt('Cargos entram em (s, separados por espaço)'), lugar: txt('Nome do lugar'), tempoLugar: num('Placa do lugar em (s)', 4.56), tempoAcha: num('O baú salta em (s)', 4.98), tempoAbre: num('O baú se abre em (s)', 6.82), tempoAmor: num('A pessoa sai do baú em (s)', 7.84), tempoCasa: num('Coração em (s)', 8.68) },
}

const CX = 1500, CHAO = 890

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const cs = partes(campos.cargos), ts = tempos(campos.temposCargos), tb = campos.tempoAcha ?? 4.98
  const pulo = ts.reduce((s, t) => s + (T > t && t > 0 ? Math.sin(limita((T - t) / 0.4) * Math.PI) : 0), 0)
  const anda = P(0.2, tb - 0.4, (t) => t), chega = anda < 1, placa = P(campos.tempoLugar, 0.4, quica)
  const bau = P(tb, 0.45, quica), abre = P(campos.tempoAbre, 0.5, quica), amor = P(campos.tempoAmor, 0.55, quica), cor = P(campos.tempoCasa, 0.4, quica), entra = P(0, 0.45, quica)
  const px = mix(740, 1190, anda), treme = abre === 0 && bau > 0 ? Math.sin(T * 40) * 2.2 * limita((T - tb - 0.5) / 1.2) : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={110} y={240} w={500} h={560} transform={`translate(${(1 - entra) * -800}px, ${-pulo * 42}px) rotate(${-1.5 + pulo * 3}deg)`} />
      {cs.map((c, i) => { const q = P(ts[i] ?? 0, 0.35, quica), sai = i + 1 < cs.length ? P((ts[i + 1] ?? 99) - 0.05, 0.6, suave) : 0; return <Texto key={i} x={360} y={890} tam={94} o={q * (1 - sai)} dy={(1 - q) * -70 + sai * 130} giro={sai * 14}>{c}</Texto> })}
      <Desenho>
        {/* Luz que sai do baú aberto. */}
        {abre > 0 ? Array.from({ length: 9 }, (_, i) => <path key={i} transform={`translate(${CX} ${CHAO - 130}) rotate(${-80 + i * 20 + Math.sin(T * 1.6 + i) * 3})`} d={`M -10 0 L -34 ${-430 * abre} L 34 ${-430 * abre} L 10 0 Z`} fill={OURO} opacity={0.42} />) : null}
        {amor > 0 ? <Mae x={CX} y={mix(1250, CHAO - 40, amor)} s={1.6} giro={Math.sin(T * 2.4) * 2} /> : null}
        <path d={`M 690 1140 Q 700 ${CHAO + 20} 900 ${CHAO} T 1500 ${CHAO - 6} T 1980 ${CHAO} L 1980 1140 Z`} fill={AREIA} stroke="#111" strokeWidth={8} />
        {Array.from({ length: 12 }, (_, i) => { const x = 770 + i * 50; return x < px + 60 ? <path key={i} d={`M ${x} ${CHAO + 58 + Math.sin(i) * 9} l 24 -3`} stroke="#8D6B3C" strokeWidth={10} strokeLinecap="round" /> : null })}
        {bau < 1 ? <g opacity={1 - bau}><X x={CX} y={CHAO + 50} r={46} q={P(Math.max(0, (campos.tempoLugar ?? 4.56) - 1.2), 0.5)} s={6} /></g> : null}
        {placa > 0 ? <g transform={`translate(1790 ${CHAO + 14}) scale(${placa}) rotate(4)`} stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -11 0 L -9 -250 L 11 -250 L 11 0 Z" fill="#7A4B22" /></g> : null}
        {bau > 0 ? (
          <g transform={`translate(${CX + treme} ${CHAO + 40 + (1 - bau) * 190}) rotate(${treme * 0.6}) scale(1.25)`} stroke="#111" strokeWidth={7} strokeLinejoin="round" opacity={limita(bau * 4)}>
            <g transform={`translate(-112 -124) rotate(${-abre * 72})`}><path d="M 0 0 Q 4 -72 60 -74 L 166 -74 Q 222 -72 224 0 Z" fill="#8A5426" /><path d="M 98 0 L 98 -74 L 126 -74 L 126 0 Z" fill={OURO} /></g>
            <path d="M -114 -124 L 114 -124 L 106 0 L -106 0 Z" fill="#9C6230" /><path d="M -110 -62 L 110 -62" fill="none" /><path d="M -14 -128 L 14 -128 L 14 -84 Q 0 -72 -14 -84 Z" fill={OURO} />
          </g>
        ) : null}
        <Pai x={px} y={CHAO + 24 - (cor > 0 ? Math.abs(Math.sin(T * 7)) * 24 : 0)} s={1.6} passo={chega ? Math.sin(T * 8.5) * 24 : 0} giro={abre * -5} pose={cor > 0 ? 'bracos' : 'pe'} />
        <Coracao x={1345} y={360} s={cor * (1.15 + Math.sin(T * 9) * 0.07)} />
      </Desenho>
      <Texto x={1770} y={620} tam={76} o={placa} esc={mix(1.5, 1, placa)} giro={4}>{campos.lugar}</Texto>
      {/* Poeira do salto do baú */}
      <Desenho>{bau > 0 && T < tb + 0.8 ? [-1, 1].map((k) => { const u = solta(limita((T - tb) / 0.8)); return <circle key={k} cx={CX + k * (120 + u * 150)} cy={CHAO + 30 - u * 40} r={46 * (1 - u)} fill="#F1D9AE" stroke="#111" strokeWidth={5} /> }) : null}</Desenho>
    </Pagina>
  )
}
