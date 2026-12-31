import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, Traco, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Previsão que se cumpre',
  descricao: 'Ao lado da arte, a previsão aparece tracejada antes de acontecer: um camelo chega e as alianças se completam sobre ele; um alvo é marcado no chão e a adaga cruza a página e crava bem ali. Para quem acerta o futuro nas coisas pequenas.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoCamelo: num('O camelo entra em (s)', 2.8), tempoPreve: num('As alianças tracejadas surgem em (s)', 3.26), tempoAliancas: num('As alianças se completam em (s)', 3.7), tempoAlvo: num('O alvo é marcado em (s)', 5.38), tempoLanca: num('A adaga é lançada em (s)', 6.4), tempoCrava: num('A adaga crava em (s)', 7.5) },
}

const CHAO = 930, ALVO = 1690

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLanca ?? 6.4, tc = campos.tempoCrava ?? 7.5
  const anda = P(campos.tempoCamelo, 1.6, suave), preve = P(campos.tempoPreve, 0.4), une = P(campos.tempoAliancas, 0.5, quica), alvo = P(campos.tempoAlvo, 0.5)
  const voo = Math.max(0, Math.min(1, (T - tl) / Math.max(0.1, tc - tl))), depois = Math.max(0, T - tc)
  const passo = anda > 0 && anda < 1 ? Math.sin(T * 13) * 24 : 0
  // O camelo pula de susto quando a adaga crava ao lado dele.
  const susto = T > tc ? Math.max(0, Math.sin(Math.min(1, depois / 0.36) * Math.PI)) * 46 : 0
  const camX = mix(2150, 1290, anda)
  const treme = T > tc ? Math.sin(depois * 48) * 13 * Math.exp(-depois * 7) : 0
  const flutua = Math.sin(T * 2.2) * 6
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={150} y={150} w={880} h={790} transform={`rotate(${-1 + treme * 0.05}deg)`} />
      <Desenho>
        <Risca d={`M 1080 ${CHAO + 4} Q 1300 ${CHAO - 6} 1500 ${CHAO + 6} T 1880 ${CHAO}`} q={P(2, 0.7)} w={8} />
        <g transform={`translate(${camX} ${CHAO - susto}) scale(${anda > 0 ? 1.05 : 0} 1.05)`} stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
          <g transform="scale(-1 1)">
            {[-84, -52, 62, 96].map((x, i) => <path key={x} d={`M ${x} -140 L ${x + (i % 2 ? passo : -passo)} -4`} stroke="#111" strokeWidth={30} />)}
            {[-84, -52, 62, 96].map((x, i) => <path key={x} d={`M ${x} -140 L ${x + (i % 2 ? passo : -passo)} -6`} stroke="#B57B3C" strokeWidth={17} />)}
            <path d={`M -112 -170 Q -146 -140 ${-138 + Math.sin(T * 6) * 9} -92`} fill="none" />
            <path d="M -110 -150 Q -122 -214 -62 -220 Q -18 -312 34 -220 Q 84 -222 100 -184 Q 130 -190 138 -246 L 146 -298 Q 160 -334 204 -326 L 236 -308 Q 244 -284 206 -280 L 186 -276 Q 184 -180 122 -130 Q 40 -104 -90 -120 Q -106 -128 -110 -150 Z" fill="#CF9550" />
            <path d="M -50 -222 Q -16 -190 26 -224 L 36 -160 Q -10 -138 -58 -160 Z" fill="#7A1F3D" strokeWidth={6} />
            <circle cx={190} cy={-306} r={5} fill="#111" />
          </g>
        </g>
        {[-1, 1].map((k) => {
          const x = 1420 + k * mix(150, 62, une), y = 330 + flutua
          return <g key={k} opacity={Math.min(1, preve * 2)}>
            <circle cx={x} cy={y} r={96} fill="none" stroke="#8A8A8A" strokeWidth={8} strokeDasharray="26 20" opacity={1 - Math.min(1, une)} />
            <g transform={`rotate(${k * 40 - 90} ${x} ${y})`} opacity={une > 0 ? 1 : 0}>
              <circle cx={x} cy={y} r={96} fill="none" stroke="#111" strokeWidth={34} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, une)} />
              <circle cx={x} cy={y} r={96} fill="none" stroke="#FFC23D" strokeWidth={20} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, une)} />
            </g>
          </g>
        })}
        {une >= 1 ? Array.from({ length: 7 }, (_, i) => { const g = Math.PI * (1.08 + i * 0.14); return <path key={i} d={`M ${1420 + Math.cos(g) * 205} ${330 + flutua + Math.sin(g) * 150} L ${1420 + Math.cos(g) * (236 + Math.sin(T * 7 + i) * 9)} ${330 + flutua + Math.sin(g) * 176}`} stroke="#111" strokeWidth={9} strokeLinecap="round" /> }) : null}
        <g opacity={alvo > 0 ? 1 : 0}>
          <ellipse cx={ALVO} cy={CHAO + 40} rx={128} ry={36} fill="none" stroke="#111" strokeWidth={8} strokeDasharray="24 16" pathLength={undefined} opacity={alvo} />
          <Traco de={[ALVO - 44, CHAO + 24]} ate={[ALVO + 44, CHAO + 56]} q={alvo * 2 - 0.6} s={5} w={13} />
          <Traco de={[ALVO + 44, CHAO + 24]} ate={[ALVO - 42, CHAO + 56]} q={alvo * 2 - 1} s={9} w={13} />
        </g>
        {T >= tl ? (
          <g transform={`translate(${mix(-140, ALVO, voo)} ${mix(640, CHAO + 40, voo) - 4 * 500 * voo * (1 - voo)}) rotate(${mix(-706, 14, voo) + treme})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M 0 0 L -23 -46 L -19 -152 L 19 -152 L 23 -46 Z" fill="#DDE6F2" /><path d="M 0 -18 L 0 -140" strokeWidth={5} />
            <path d="M -50 -152 Q 0 -174 50 -152 L 48 -174 Q 0 -194 -48 -174 Z" fill="#C98A1E" /><path d="M -14 -182 L -12 -246 L 12 -246 L 14 -182 Z" fill="#7A1F3D" /><circle cy={-256} r={16} fill="#C98A1E" />
          </g>
        ) : null}
        {depois > 0 && depois < 0.7 ? Array.from({ length: 8 }, (_, i) => <circle key={i} cx={ALVO + (i - 3.5) * (16 + depois * 90)} cy={CHAO + 36 - Math.sin(Math.min(1, depois / 0.7) * Math.PI) * (30 + rnd(i) * 60)} r={(9 + rnd(i + 4) * 12) * (1 - depois / 0.7)} fill="#D9B77A" />) : null}
      </Desenho>
    </Pagina>
  )
}
