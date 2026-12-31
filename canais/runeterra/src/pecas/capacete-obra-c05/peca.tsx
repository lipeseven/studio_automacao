import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cai, cam, limita, mix, num, pag, quebra, quica, suave, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'
import { Rasura } from '../_comum/Rasura'

export const meta: MetaDaPeca = {
  nome: 'Capacete de obra',
  descricao: 'Página branca: um capacete despenca e se encaixa no quadro do personagem; o quadro gira na virada, cones pulam para dentro, a palavra antiga é riscada e uma placa de obra bate na página com fita zebrada. Para quem parecia uma coisa e está construindo outra.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoCapacete: num('O capacete cai em (s)', 0.34), tempoVirada: num('O quadro gira e chegam cones em (s)', 2.24), antes: txt('O que parecia'), tempoAntes: num('O que parecia em (s)', 3.52), tempoRisca: num('É riscado em (s)', 4.66), placa: txt('Texto da placa (| quebra a linha)'), tempoPlaca: num('A placa bate em (s)', 5.1) },
}

const X = 560, Y = 270, W = 800, H = 480
const Cone = ({ x, y, giro }: { x: number; y: number; giro: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
    <path d="M -62 0 L -20 -168 Q 0 -180 20 -168 L 62 0 Z" fill="#F07A14" /><path d="M -44 -72 L -32 -120 L 32 -120 L 44 -72 Z" fill="#fff" /><path d="M -92 24 L -84 -4 L 84 -4 L 92 24 Z" fill="#F07A14" />
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCapacete ?? 0.34, tv = campos.tempoVirada ?? 2.24, tp = campos.tempoPlaca ?? 5.1
  const queda = P(tc, 0.32, cai), assenta = P(tc + 0.32, 0.5, quica), amassa = Math.max(0, Math.sin(limita((T - tc - 0.32) / 0.3) * Math.PI)) * 0.07
  const vira = P(tv, 0.7, suave), cone = P(tv + 0.1, 0.5, quica), cone2 = P(tv + 0.35, 0.5, quica)
  const ant = P(campos.tempoAntes, 0.35, quica), risca = P(campos.tempoRisca, 0.35), placa = P(tp, 0.38, quica), fita = P(tp + 0.05, 0.55, suave)
  const giro = -Math.sin(vira * Math.PI) * 9 + Math.sin(T * 1.7) * 0.8, treme = abalo(tc + 0.32, 10) + abalo(tp + 0.12, 12)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${X + W / 2}px ${Y + H}px`, transform: `translate(${treme}px, 0) rotate(${giro}deg) scale(${1 + amassa}, ${1 - amassa})` }}>
        <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} />
        <Desenho>
          <g transform={`translate(${X + W / 2 + 30} ${mix(-260, Y + 34, queda)}) rotate(${mix(-34, -7, assenta)}) scale(1.25)`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M -150 0 Q -150 -118 0 -122 Q 150 -118 150 0 Z" fill="#F7C325" /><path d="M -26 -120 Q 0 -140 26 -120 L 30 0 L -30 0 Z" fill="#FFDD66" /><path d="M -84 -98 Q -96 -50 -94 0 M 84 -98 Q 96 -50 94 0" fill="none" strokeWidth={6} />
            <path d="M -196 20 Q -190 -10 -150 -8 L 158 -8 Q 214 -6 222 22 Q 0 36 -196 20 Z" fill="#F7C325" />
          </g>
        </Desenho>
      </div>
      <Desenho>
        <Cone x={mix(-160, 330, cone)} y={870 - Math.abs(Math.sin(cone * Math.PI * 2)) * 130} giro={(1 - cone) * -120 + treme * 0.4} />
        <Cone x={mix(2080, 1590, cone2) + placa * 180} y={870 - Math.abs(Math.sin(cone2 * Math.PI * 2)) * 130} giro={(1 - cone2) * 120 + placa * 14} />
        {/* Fita zebrada que atravessa a página por cima do que já está nela. */}
        <g transform={`translate(${-2000 * (1 - fita)} 0) rotate(-1.6 960 1010)`}>
          <path d="M -60 975 L 1980 975 L 1980 1043 L -60 1043 Z" fill="#F7C325" stroke="#111" strokeWidth={8} />
          {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M ${-40 + i * 98} 1041 L ${6 + i * 98} 977 L ${54 + i * 98} 977 L ${8 + i * 98} 1041 Z`} fill="#111" />)}
        </g>
        {placa > 0 ? (
          <g transform={`translate(1545 600) rotate(${mix(-30, 6, placa)}) scale(${mix(1.9, 1, placa)})`} opacity={Math.min(1, placa * 2)} strokeLinejoin="round">
            <path d="M 0 -262 L 262 0 L 0 262 L -262 0 Z" fill="#F7A21B" stroke="#111" strokeWidth={30} /><path d="M 0 -226 L 226 0 L 0 226 L -226 0 Z" fill="none" stroke="#111" strokeWidth={7} />
          </g>
        ) : null}
      </Desenho>
      {ant > 0 ? (
        <div style={{ position: 'absolute', left: 960, top: 868, transform: `translate(-50%, -50%) scale(${mix(1.4, 1, ant)})`, opacity: Math.min(1, ant) }}>
          <div style={{ position: 'relative', fontSize: 116, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'pre', color: '#111' }}>{campos.antes}<Rasura progresso={risca} cor="#D62828" semente={8} espessura={15} /></div>
        </div>
      ) : null}
      <Texto x={1545} y={600} tam={106} o={placa} giro={mix(-30, 6, placa)} esc={mix(1.9, 1, placa)}>{quebra(campos.placa)}</Texto>
    </Pagina>
  )
}
