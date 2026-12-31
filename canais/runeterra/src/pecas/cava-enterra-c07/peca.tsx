import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, AREIA_ESCURA, Desenho, Pagina, Pai, Quadro, cam, limita, mix, num, pag, quica, rnd, solta, suave, tempos, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Cava e se enterra',
  descricao: 'Página branca: um homem de joelhos cava com as mãos, e a areia que ele joga vai enterrando o próprio retrato; as mãos ficam vermelhas, os chamados se perdem e, no silêncio, a câmera se afasta e o deixa minúsculo na página. Para luto e busca sem resposta.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoSangra: num('As mãos sangram em (s)', 1.06), temposChama: txt('Chamados em (s, separados por espaço)', '1.88 2.46'), tempoSilencio: num('Silêncio em (s)', 3.22) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSilencio ?? 3.22, para = P(ts - 0.35, 0.35), longe = P(ts, 1.2, suave), monte = P(0.2, ts - 0.2, (t) => t), sangue = P(campos.tempoSangra, 0.5)
  const entra = P(0, 0.35, quica), g = T * 13, f = 1 - para
  const mao = (k: number): [number, number] => [mix(76, 60, para) + Math.sin(g + k * Math.PI) * 20 * f, mix(-24, -8, para) + Math.cos(g + k * Math.PI) * 24 * f]
  const topo = mix(800, 470, monte)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '900px 800px', transform: `scale(${mix(1, 0.5, longe)})` }}>
        <Quadro src={campos.imagem} a={a} x={1110} y={230} w={620} h={600} transform={`translateY(${(1 - entra) * 700 + monte * 50}px) rotate(${3 + monte * 4}deg)`} filtro={`grayscale(${0.35 + 0.65 * monte}) brightness(${1 - monte * 0.25})`} />
        <Desenho>
          <path d={`M 930 900 Q 1080 ${topo + 170} 1240 ${topo + 60} Q 1400 ${topo - 30} 1560 ${topo + 40} Q 1760 ${topo + 150} 1960 900 Z`} fill="#EBCB95" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          <path d="M -2400 900 Q -900 860 200 880 Q 560 868 700 890 Q 790 960 880 892 Q 1400 868 2000 884 T 4400 900 L 4400 2600 L -2400 2600 Z" fill={AREIA} stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          <path d="M 700 892 Q 790 962 880 894 Q 790 918 700 892 Z" fill={AREIA_ESCURA} stroke="#111" strokeWidth={5} />
          <Pai x={600} y={898} s={1.9} pose="joelho" giro={Math.sin(g) * 3 * f + para * 6}>
            {[0, 1].map((k) => { const [x, y] = mao(k); return <g key={k} strokeLinecap="round"><path d={`M 10 -82 Q 46 -76 ${x} ${y}`} stroke="#5E3C21" strokeWidth={15} fill="none" /><circle cx={x} cy={y} r={11} fill="#A9744F" stroke="#111" strokeWidth={3} /><circle cx={x} cy={y} r={10} fill="#A81E2C" opacity={sangue} /></g> })}
          </Pai>
          {Array.from({ length: 30 }, (_, i) => {
            const t0 = 0.1 + i * 0.105, u = (T - t0) / 0.7
            if (u <= 0 || u >= 1 || t0 > ts - 0.4) return null
            return <circle key={i} cx={mix(800, 1230 + rnd(i) * 320, u)} cy={mix(880, topo + 60, u) - Math.sin(u * Math.PI) * 260} r={12 + rnd(i + 4) * 14} fill="#EBCB95" stroke="#111" strokeWidth={5} />
          })}
          {tempos(campos.temposChama).map((t0) => [0, 1, 2].map((i) => { const u = solta(limita((T - t0 - i * 0.1) / 0.95)); return u > 0 && u < 1 ? <path key={`${t0}${i}`} d={`M ${560 - u * 330} ${600 - u * 90} Q ${500 - u * 380} ${660 - u * 20} ${560 - u * 330} ${720 + u * 50}`} fill="none" stroke="#111" strokeWidth={13 * (1 - u * 0.6)} strokeLinecap="round" opacity={1 - u} /> : null }))}
        </Desenho>
      </div>
    </Pagina>
  )
}
