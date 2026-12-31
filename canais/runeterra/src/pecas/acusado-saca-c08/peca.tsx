import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Pagina, Quadro, Risca, Texto, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Acusado saca a arma',
  descricao: 'Página branca: gente comemora em volta do quadro do personagem; na acusação, papéis chovem de todos os lados e cobrem o quadro, até um golpe de espada cortar todos ao meio.',
  motor: 'remotion',
  campos: {
    ...pag,
    ...cam('', 'Arte do personagem'),
    rotulo: txt('Quem é (embaixo do quadro)'), tempoRotulo: num('Texto entra em (s)', 1.4),
    palavra: txt('Texto dos papéis', 'CRIME'),
    tempoRespeito: num('Pessoas aparecem em (s)', 2.7),
    tempoAcusa: num('Papéis começam em (s)', 4.2),
    tempoGolpe: num('Golpe corta os papéis em (s)', 7.2),
  },
}

const X = 560, Y = 165, W = 800, H = 660
const GENTE = [140, 290, 440, 1480, 1630, 1780]
const PAPEIS = [[640, 330, -9], [1240, 300, 8], [930, 700, -4], [1260, 610, -7], [660, 640, 7], [940, 260, 5], [950, 480, -6]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAcusa ?? 4.2, tg = campos.tempoGolpe ?? 7.2
  const entra = P(0, 0.5, quica), n = P(campos.tempoRotulo, 0.35, quica)
  const vira = P(ta, 0.4, suave), golpe = P(tg, 0.16), some = P(tg + 0.3, 0.6), foge = P(tg + 0.05, 0.9, solta)
  // Cada papel que bate empurra o quadro um pouco; ele sempre volta ao lugar.
  const tranco = PAPEIS.reduce((s, _, i) => s + abalo(ta + i * 0.3 + 0.22, i % 2 ? 7 : -7, 11), 0)
  const pulo = Math.sin(P(tg, 0.55) * Math.PI) * 0.06
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {GENTE.map((x, i) => {
          const e = P((campos.tempoRespeito ?? 2.7) + (i % 3) * 0.08, 0.5, quica)
          if (e <= 0) return null
          const lado = x < 960 ? 1 : -1
          return <Boneco key={x} x={x + lado * vira * 34 - lado * foge * 720} y={985 + (1 - e) * 420 - Math.abs(Math.sin(T * 7 + i)) * 22 * (1 - vira)} s={1.45 - (i % 2) * 0.17} pose="bracos" giro={lado * (vira * 13 - foge * 40)} />
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translate(${tranco}px, ${(1 - entra) * 1000}px) scale(${1 + pulo})`} />
      <Texto x={960} y={900} tam={92} o={n} dy={(1 - n) * 50}>{campos.rotulo}</Texto>
      {PAPEIS.map(([x, y, g], i) => {
        const t0 = ta + i * 0.3
        const e = P(t0, 0.24, solta)
        if (e <= 0) return null
        const ang = rnd(i + 2) * Math.PI * 2
        const q = Math.max(0, T - tg - 0.08)
        return [0, 1].map((m) => (
          <div key={`${i}-${m}`} style={{
            position: 'absolute', left: x - 165, top: y - 95, width: 330, height: 190,
            clipPath: m ? 'polygon(101% -1%, 101% 101%, -1% 101%, -1% 78%)' : 'polygon(-1% -1%, 101% -1%, -1% 78%)',
            transform: `translate(${Math.cos(ang) * (1 - e) * 1500 + (m ? 1 : -1) * q * (260 + rnd(i) * 220)}px, ${Math.sin(ang) * (1 - e) * 1100 - q * 330 * (1 - m) + q * q * 1700}px) rotate(${g + (1 - e) * 60 + (m ? 1 : -1) * q * 130}deg)`,
          }}>
            <div style={{ position: 'absolute', inset: 4, background: '#FFF9E8', border: '6px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 78, lineHeight: 1.25, fontWeight: 700, color: '#111' }}>{campos.palavra ?? 'CRIME'}</div>
          </div>
        ))
      })}
      {golpe > 0 && some < 1 ? (
        <Desenho>
          <Risca q={golpe} w={mix(46, 6, some)} o={1 - some} d="M 1560 130 Q 1010 430 330 930" />
          <Risca q={golpe} w={mix(26, 2, some)} o={1 - some} cor="#BFE6FF" d="M 1560 130 Q 1010 430 330 930" />
        </Desenho>
      ) : null}
    </Pagina>
  )
}
