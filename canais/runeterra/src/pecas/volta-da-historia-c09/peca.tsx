import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Elmo, num, quica, Risca, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'A volta que isso deu',
  descricao: 'Tela cheia: um elmo é partido ao meio por um golpe e as metades caem; depois uma seta à mão dá a volta na tela inteira e retorna ao ponto de partida. Para ironias do destino.',
  motor: 'remotion',
  campos: { ...cam(), videoInicio: num('Início no vídeo (s)', 0), elmoX: num('Elmo X na tela (0 a 1)', 0.76), elmoY: num('Elmo Y na tela (0 a 1)', 0.42), tempoGolpe: num('O golpe em (s)', 0.46), tempoVolta: num('A seta dá a volta em (s)', 2.14) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGolpe ?? 0.46, tv = campos.tempoVolta ?? 2.14, x = (campos.elmoX ?? 0.76) * 1920, y = (campos.elmoY ?? 0.42) * 1080
  const entra = P(0, 0.35, quica), corte = P(tg, 0.13), f = Math.max(0, T - tg - 0.1), volta = P(tv, 0.85, suave), ponta = P(tv + 0.75, 0.2, quica)
  const d = 'M 330 800 C 60 420 420 130 960 150 C 1560 165 1860 380 1770 640 C 1690 890 1130 960 520 868'
  return (
    <Tela src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} dx={abalo(tg, 24)} dy={abalo(tg + 0.02, 14)}>
      <Desenho>
        <clipPath id="elmo-a-c09"><path d="M -300 -300 L 130 -300 L -110 300 L -300 300 Z" /></clipPath><clipPath id="elmo-b-c09"><path d="M 300 -300 L 130 -300 L -110 300 L 300 300 Z" /></clipPath>
        {[-1, 1].map((l) => (
          <g key={l} transform={`translate(${x + l * (f * 130 + corte * 16)} ${y - (1 - entra) * 700 + f * f * 620 - f * 90}) rotate(${l * f * 46}) scale(1.75)`}><g clipPath={`url(#elmo-${l < 0 ? 'a' : 'b'}-c09)`}><Elmo /></g></g>
        ))}
        <Risca d={`M ${x + 330} ${y - 420} Q ${x + 20} ${y - 10} ${x - 260} ${y + 440}`} q={corte} cor="#D62828" w={34} o={1 - P(tg + 0.2, 0.5)} /><Risca d={`M ${x + 330} ${y - 420} Q ${x + 20} ${y - 10} ${x - 260} ${y + 440}`} q={corte} cor="#fff" w={12} o={1 - P(tg + 0.2, 0.5)} />
        {[['#111', 40], ['#fff', 22]].map(([c, w]) => <g key={c as string}><Risca d={d} q={volta} cor={c as string} w={w as number} />{ponta > 0 ? <path d="M 620 790 L 505 866 L 600 962" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${(1 - ponta) * 60} 0)`} opacity={Math.min(1, ponta)} /> : null}</g>)}
      </Desenho>
    </Tela>
  )
}
