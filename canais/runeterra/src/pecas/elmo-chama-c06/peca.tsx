import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Chama, Desenho, img, num, pag, Pagina, quica, Quadro, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Chama dentro do elmo',
  descricao: 'Um elmo de estátua, de pedra e com asas, sobe ao lado do quadro; a câmera chega perto da fenda escura e uma chama acende lá dentro por um instante. Para sinais de vida duvidosos.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoElmo: num('O elmo sobe em (s)', 0.1), tempoOlha: num('A câmera chega perto em (s)', 1.2), tempoChama: num('A chama acende em (s)', 2.6), tempoApaga: num('A chama quase some em (s; -1 = não)', -1) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const entra = P(0, 0.5, quica), sobe = P(campos.tempoElmo, 0.6, quica), olha = P(campos.tempoOlha, 1.3, suave), acende = P(campos.tempoChama, 0.6, quica) * (1 - 0.7 * P(campos.tempoApaga, 0.4)), pulso = 0.88 + 0.12 * Math.sin(T * 13)
  const visor = 'M -122 -34 Q -60 -4 -20 -8 L -16 190 L 16 190 L 20 -8 Q 60 -4 122 -34 L 112 22 Q 66 44 34 38 L 30 214 L -30 214 L -34 38 Q -66 44 -112 22 Z'
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={600} h={850} transform={`translate(${-olha * 40}px, ${(1 - entra) * -1000}px)`} />
      <Desenho>
        <defs><clipPath id="visor-c06"><path d={visor} /></clipPath></defs>
        <g transform={`translate(${1330 - olha * 10} ${640 + (1 - sobe) * 900 + olha * 10}) scale(${1.02 + olha * 0.3}) rotate(${Math.sin(T * 0.9) * 0.8})`} strokeLinejoin="round">
          {[1, -1].map((m) => <path key={m} transform={`scale(${m} 1)`} d="M 150 -90 C 180 -250 280 -330 372 -330 C 340 -286 356 -262 312 -240 C 326 -204 290 -186 262 -172 C 262 -130 220 -96 160 -30 Z" fill="#A4A8B2" stroke="#111" strokeWidth={9} />)}
          <path d="M -170 250 L -180 -40 Q -170 -230 0 -300 Q 170 -230 180 -40 L 170 250 L 64 330 L 0 300 L -64 330 Z" fill="#BCC0C9" stroke="#111" strokeWidth={11} />
          <path d="M 0 -298 L 0 -40 M -178 -60 Q -90 -110 0 -84 Q 90 -110 178 -60 M -130 250 L -118 96 M 130 250 L 118 96" stroke="#7E828E" strokeWidth={10} fill="none" strokeLinecap="round" />
          <path d="M 96 -210 L 74 -160 L 104 -132 L 86 -96 M -150 130 L -122 152 L -136 190" stroke="#6C707B" strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d={visor} fill="#0D0B12" stroke="#111" strokeWidth={10} />
          <g clipPath="url(#visor-c06)">
            <circle cy={20} r={250} fill="#FF7A14" opacity={acende * 0.45 * pulso} />
            <g transform={`translate(0 ${150 - acende * 40}) scale(${acende})`}><Chama T={T} s={2.1} /></g>
            {[-1, 1].map((m) => <ellipse key={m} cx={m * 68} cy={4} rx={26} ry={13} fill="#FFF0B8" opacity={acende * pulso} transform={`rotate(${m * -14} ${m * 68} 4)`} />)}
          </g>
          <path d={visor} fill="none" stroke="#FFC23D" strokeWidth={7} opacity={acende * 0.8 * pulso} />
        </g>
      </Desenho>
    </Pagina>
  )
}
