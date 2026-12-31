import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Tentaculo, Texto, Traco, cam, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'
import { Boneco, Casa } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Rouba o nome da cidade',
  descricao: 'Página branca: um tentáculo sai do quadro do personagem, arranca o nome da placa de uma cidade e o traz para baixo do quadro, onde ele muda de grafia; depois um sinal de igual o liga aos moradores. Para quem toma para si o nome ou a identidade de um lugar.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), nomeCidade: txt('Nome na placa'), nomeNovo: txt('Nome depois de roubado'), tempoPega: num('O tentáculo sai em (s)', 0.56), tempoPuxa: num('O nome é arrancado em (s)', 1.3), tempoChega: num('O nome chega em (s)', 1.95), tempoSentido: num('O quadro concorda em (s)', 3.58), tempoNome: num('O nome pulsa em (s)', 4.76), tempoIgual: num('O sinal de igual em (s)', 5.38), tempoMoradores: num('Os moradores aparecem em (s)', 6.2) },
}

const PLACA = [1390, 345], ALVO = [470, 905]
const CORES = ['#B3392F', '#3E7FA8', '#7C5230', '#8C2F4B', '#4F9A4A', '#D9A441']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPuxa ?? 1.3, tc = campos.tempoChega ?? 1.95, ts = campos.tempoSentido ?? 3.58
  const entra = P(0, 0.4, quica), cidade = P(0.12, 0.45, quica), braco = P(campos.tempoPega, Math.max(0.3, tp - (campos.tempoPega ?? 0.56)), suave), v = P(tp, Math.max(0.3, tc - tp), suave), muda = P(tc, 0.35, quica)
  const aceno = T > ts && T < ts + 0.9 ? Math.sin(((T - ts) / 0.45) * Math.PI) * 5 : 0, pulsa = Math.sin(Math.min(1, P(campos.tempoNome, 0.5, (t) => t)) * Math.PI) * 0.16, igual = P(campos.tempoIgual, 0.35, quica)
  const nx = mix(PLACA[0], ALVO[0], v), ny = mix(PLACA[1], ALVO[1], v) - Math.sin(v * Math.PI) * 60, treme = abalo(tp, 14)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${(1 - cidade) * 1000 + treme}px, 0)` }}>
        <Desenho>
          <path d="M 1000 790 Q 1200 768 1420 784 T 1890 778" fill="none" stroke="#111" strokeWidth={10} strokeLinecap="round" />
          <Casa x={1130} y={785} s={0.85} giro={-1} cor="#D9A566" /><Casa x={1665} y={782} s={0.95} giro={1.5} cor="#CF9552" /><Casa x={1400} y={788} s={1.05} cor="#E2B477" />
          <g stroke="#111" strokeWidth={9} strokeLinejoin="round"><path d="M 1130 420 L 1134 300 M 1650 420 L 1646 300" strokeWidth={16} /><path d="M 1096 258 L 1688 252 L 1682 438 L 1102 432 Z" fill="#E9CF9C" />
            {v > 0 ? <path d="M 1150 300 L 1632 296 L 1628 394 L 1154 392 Z" fill="#fff" strokeWidth={6} strokeDasharray="22 18" opacity={Math.min(1, v * 3)} /> : null}</g>
        </Desenho>
      </div>
      <Quadro src={campos.imagem} a={a} x={110} y={270} w={720} h={510} origem="50% 100%" transform={`translateX(${(1 - entra) * -1000}px) rotate(${Math.sin(T * 1.8) * 0.7 + aceno}deg) scale(${1 + muda * 0.03})`} />
      <Desenho>
        {braco > 0 && v < 1 ? <Tentaculo p={[[800, 600], [980, 700], [940, 330], [mix(1130, 640, v), mix(350, 800, v)]]} q={braco * (1 - P(tc - 0.12, 0.3))} w={74} T={T} /> : null}
        {igual > 0 ? <g opacity={Math.min(1, igual)}><Traco de={[868, 880]} ate={[996, 876]} q={igual} s={3} w={24} /><Traco de={[866, 936]} ate={[1000, 938]} q={igual * 1.2 - 0.2} s={6} w={24} /></g> : null}
        {CORES.map((cor, i) => { const q = P((campos.tempoMoradores ?? 6.2) + i * 0.06, 0.35, quica); return q > 0 ? <Boneco key={cor} x={1090 + i * 135} y={1035 - Math.abs(Math.sin(T * 5 + i)) * 12} s={0.95 + rnd(i) * 0.2} sy={(0.95 + rnd(i) * 0.2) * q} cor={cor} pose={i % 2 ? 'bracos' : 'pe'} /> : null })}
      </Desenho>
      <Texto x={nx} y={ny} tam={mix(118, 128, muda)} o={cidade} dx={(1 - cidade) * 1000 + treme * (1 - v)} giro={Math.sin(v * Math.PI) * -14} esc={1 + pulsa + Math.sin(muda * Math.PI) * 0.12}>{muda > 0.5 ? campos.nomeNovo : campos.nomeCidade}</Texto>
    </Pagina>
  )
}
