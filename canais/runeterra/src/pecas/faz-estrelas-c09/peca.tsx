import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, Estrela, mix, naTela, num, pousa, quica, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Fazendo estrelas',
  descricao: 'Cinemática em tela cheia: um sopro de luz atravessa o céu e, depois, estrelas saem uma a uma da mão do personagem e vão ocupar o lugar delas. Para criadores e origens cósmicas.',
  motor: 'remotion',
  campos: {
    ...cam(), videoInicio: num('Início no vídeo (s)', 0), palavra: txt('Rótulo'), tempoPalavra: num('Rótulo entra em (s)', 0.4), tempoSai: num('Rótulo sai em (s)', 2.4),
    maoX: num('Mão X (0 a 1 da arte)', 0.335), maoY: num('Mão Y (0 a 1 da arte)', 0.385), bocaX: num('Boca X (0 a 1 da arte)', 0.76), bocaY: num('Boca Y (0 a 1 da arte)', 0.45),
    tempoSopro: num('Sopro em (s)', 2.67), tempoEstrelas: num('Estrelas saem em (s)', 4.99),
  },
}

const LUGARES = [[1010, 210], [260, 190], [1180, 480], [1730, 250], [820, 150], [1320, 170], [140, 520], [1040, 760], [1560, 860], [620, 90], [1800, 620], [380, 900]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const p = naTela(a, 16 / 9), [mx, my] = p(campos.maoX ?? 0.335, campos.maoY ?? 0.385), [bx, by] = p(campos.bocaX ?? 0.76, campos.bocaY ?? 0.45)
  const ts = campos.tempoSopro ?? 2.67, te = campos.tempoEstrelas ?? 4.99
  const nome = P(campos.tempoPalavra ?? 0.4, 0.7, pousa), sai = P(campos.tempoSai ?? 2.4, 0.8)
  return (
    <Tela src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps}>
      {[0, 0.16, 0.34].map((d) => { const q = P(ts + d, 1.7); return q > 0 && q < 1 ? <div key={d} style={{ position: 'absolute', left: bx - q * 1700, top: by - q * 1700, width: q * 3400, height: q * 3400, borderRadius: '50%', border: `${mix(26, 4, q)}px solid rgba(190,215,255,${0.75 * (1 - q)})`, boxShadow: `0 0 60px rgba(120,160,255,${0.8 * (1 - q)})` }} /> : null })}
      <Brilho x={mx} y={my} r={420 + Math.sin(T * 5) * 30} o={P(te - 0.2, 0.4) * 0.55} />
      {LUGARES.map(([x, y], i) => {
        // As duas primeiras nascem do sopro; as outras, da mão.
        const t0 = i < 3 ? ts + 0.35 + i * 0.32 : te + (i - 3) * 0.11, q = P(t0, 0.75, pousa)
        if (q <= 0) return null
        const [ox, oy] = i < 3 ? [bx, by] : [mx, my], X = mix(ox, x, q), Y = mix(oy, y, q) - Math.sin(q * Math.PI) * 130, brilho = 0.8 + 0.2 * Math.sin(T * 6 + i * 2)
        return (
          <React.Fragment key={i}>
            <Brilho x={X} y={Y} r={120 * brilho} o={0.8} cor={i % 3 ? '150,190,255' : '255,214,110'} />
            <Desenho><g transform={`translate(${X} ${Y}) rotate(${(1 - q) * 300 + Math.sin(T * 2 + i) * 10}) scale(${mix(0.2, 0.62 + (i % 3) * 0.16, P(t0, 0.6, quica)) * brilho})`}><Estrela cor={i % 3 ? '#EAF2FF' : '#FFD96B'} /></g></Desenho>
          </React.Fragment>
        )
      })}
      <Texto x={960} y={950} tam={118} claro o={nome * (1 - sai)} dy={(nome - 1) * 170 - sai * 50}>{campos.palavra}</Texto>
    </Tela>
  )
}
