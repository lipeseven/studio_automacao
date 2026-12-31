import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Desenho, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Lata com prazo de validade',
  descricao: 'Uma lata de conserva com uma palavra no rótulo pousa ao lado do quadro e recebe a etiqueta de validade; o nome da pessoa entra sob a arte, gente se junta em volta da lata e ela começa a estufar. Para acordos e uniões que já nascem com data para acabar.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte'), ...cam(), rotulo: txt('Palavra na lata'), tempoLata: num('A lata pousa em (s)', 0.5), validade: txt('Etiqueta: primeira linha', 'validade:'), prazo: txt('Etiqueta: segunda linha', 'curta'), tempoValidade: num('A etiqueta bate em (s)', 1.6),
    nome: txt('Nome sob a arte'), tempoNome: num('Nome entra em (s)', 3.2), tempoGente: num('As pessoas se juntam em (s)', 4), tempoEstufa: num('A lata estufa em (s)', 5.3),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLata ?? 0.5, tv = campos.tempoValidade ?? 1.6, tg = campos.tempoGente ?? 4
  const entra = P(0, 0.5, quica), pousa = P(tl - 0.25, 0.25, cai), bate = P(tv, 0.18, cai), nome = P(campos.tempoNome ?? 3.2, 0.35, quica), estufa = P(campos.tempoEstufa ?? 5.3, 0.6)
  const k = Math.max(0, T - tl), amassa = k > 0 ? Math.exp(-k * 7) * Math.sin(k * 24) * 0.07 : 0
  const cheia = estufa * (22 + Math.sin(T * 9) * 7)
  const lado = `M -225 -270 Q ${-225 - cheia * 1.7} 0 -225 270 Q 0 336 225 270 Q ${225 + cheia * 1.7} 0 225 -270 Z`
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={960} y={165} w={800} h={710} transform={`translateX(${(1 - entra) * 1050}px)`} />
      <Texto x={1360} y={945} tam={92} o={nome} dy={(1 - nome) * 70}>{campos.nome}</Texto>
      {pousa > 0 ? (
        <div style={{ position: 'absolute', left: 500, top: 880, width: 0, height: 0, transform: `translate(${abalo(tv + 0.18, 11)}px, ${(1 - pousa) * -1200}px) rotate(${estufa * Math.sin(T * 21) * 1.6}deg) scale(${1 + amassa}, ${1 - amassa})` }}>
          <svg width={10} height={10} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <g transform="translate(0 -300)" stroke="#111" strokeWidth={10} strokeLinejoin="round">
              <path d={lado} fill="#C4CEDA" />
              <path d={`M ${-226 - cheia * 0.8} -172 Q 0 -112 ${226 + cheia * 0.8} -172 L ${226 + cheia * 0.8} 176 Q 0 240 ${-226 - cheia * 0.8} 176 Z`} fill="#2F8FD0" />
              <path d={`M ${-226 - cheia * 0.8} -140 Q 0 -80 ${226 + cheia * 0.8} -140`} fill="none" stroke="#fff" strokeWidth={9} />
              <ellipse cx={0} cy={-270} rx={225} ry={56} fill="#E3E9F0" />
              <path d={`M -170 -272 Q 0 ${-238 - cheia * 3.4} 170 -272 Q 0 -230 -170 -272 Z`} fill="#AEB9C8" strokeWidth={7} />
              <ellipse cx={0} cy={-292 - cheia * 1.1} rx={40} ry={15} fill="none" strokeWidth={9} />
            </g>
          </svg>
          <Texto x={0} y={-318} tam={118} claro>{campos.rotulo}</Texto>
          {bate > 0 ? (
            <div style={{ position: 'absolute', left: 40, top: -168, transform: `translate(-50%, -50%) rotate(-6deg) scale(${2.1 - 1.1 * bate})`, opacity: Math.min(1, bate * 2), background: '#FFE58A', border: '7px solid #111', padding: '8px 34px 14px', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 700, lineHeight: 1.2, color: '#111' }}>
              <div style={{ fontSize: 58 }}>{campos.validade}</div><div style={{ fontSize: 82 }}>{campos.prazo}</div>
            </div>
          ) : null}
        </div>
      ) : null}
      <Desenho>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const m = i % 2 ? 1 : -1, q = P(tg + i * 0.13, 0.75, suave), alvo = 500 + m * (120 + Math.floor(i / 2) * 135)
          if (q <= 0) return null
          const anda = q < 1 ? Math.sin(T * 16 + i) * 26 : 0
          return <Boneco key={i} x={alvo + m * (1 - q) * (m < 0 ? 700 : 1500)} y={1062 - Math.abs(anda) * 0.3 - (q >= 1 ? Math.abs(Math.sin(T * 6 + i)) * 7 : 0)} s={0.78} cor={i % 3 ? '#4B2C66' : '#2B2D3A'} passo={anda} pose={q >= 1 ? 'bracos' : 'pe'} />
        })}
      </Desenho>
    </Pagina>
  )
}
