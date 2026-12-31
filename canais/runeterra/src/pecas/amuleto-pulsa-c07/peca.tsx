import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Coracao, Desenho, OURO, Pagina, Quadro, Texto, cam, limita, mix, num, pag, quica, solta, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Amuleto e coração',
  descricao: 'Página branca: um medalhão desce pela corrente com um detalhe da arte dentro e começa a pulsar; um coração aparece do outro lado e bate no mesmo compasso, e a linha da vida corre embaixo. Para objetos que mantêm alguém vivo.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoPulsa: num('O amuleto pulsa em (s)', 1.08), tempoCoracao: num('O coração aparece em (s)', 2.16), palavra: txt('Palavra final'), tempoPalavra: num('Palavra final em (s)', 3.32), corLuz: { tipo: 'cor', rotulo: 'Cor da luz', padrao: '#4FE0D0' } },
}

const PASSO = 0.54

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPulsa ?? 1.08, tc = campos.tempoCoracao ?? 2.16, luz = campos.corLuz ?? '#4FE0D0'
  const desce = P(0, 0.6, quica), cor = P(tc, 0.4, quica), pal = P(campos.tempoPalavra, 0.35, quica)
  const fase = T < tp ? 9 : (T - tp) % PASSO, bate = Math.exp(-fase * 9) + 0.5 * Math.exp(-Math.max(0, fase - 0.17) * 12) * (fase > 0.17 ? 1 : 0)
  const pend = Math.sin(T * 2.6) * 5 * Math.exp(-T * 0.9)
  const ate = 1920 * limita((T - tp) / Math.max(0.5, quadros / fps - tp - 0.2))
  let d = ''
  for (let x = 0; x <= ate; x += 6) { const u = (x % 330) / 330, y = u > 0.44 && u < 0.62 ? [0, -30, 0, 120, -150, 60, -14, 0][Math.floor(((u - 0.44) / 0.18) * 7.99)] : 0; d += `${x ? 'L' : 'M'} ${x} ${930 - y * 0.62} ` }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>{d ? <path d={d} fill="none" stroke="#111" strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" /> : null}</Desenho>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '620px -200px', transform: `translateY(${(1 - desce) * -950}px) rotate(${pend}deg)` }}>
        <Desenho>
          {[0, 1, 2].map((i) => { const u = limita(fase / PASSO - i * 0.12); return T > tp && u > 0 ? <circle key={i} cx={620} cy={535} r={250 + u * 170} fill="none" stroke={luz} strokeWidth={20 * (1 - u)} opacity={1 - u} /> : null })}
          {[-1, 1].map((k) => Array.from({ length: 11 }, (_, i) => <ellipse key={`${k}${i}`} transform={`translate(${620 + k * (20 + (10 - i) * 17)} ${270 - (10 - i) * 46}) rotate(${k * 20})`} rx={13} ry={27} fill="none" stroke="#111" strokeWidth={9} />))}
          <circle cx={620} cy={535} r={248 + bate * 14} fill={OURO} stroke="#111" strokeWidth={10} />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={620 + Math.cos(i * 0.5236) * (226 + bate * 14)} cy={535 + Math.sin(i * 0.5236) * (226 + bate * 14)} r={9} fill="#8A5A1C" />)}
        </Desenho>
        <Quadro redondo src={campos.imagem} a={a} x={415} y={330} w={410} h={410} transform={`scale(${1 + bate * 0.06})`} filtro={`brightness(${1 + bate * 0.55})`} />
      </div>
      <Desenho>
        {cor > 0 ? <path d={`M 880 535 Q ${1000} ${mix(535, 450, solta(limita(cor)))} 1140 520`} fill="none" stroke={luz} strokeWidth={9 + bate * 12} strokeLinecap="round" strokeDasharray="4 30" strokeDashoffset={-T * 130} /> : null}
        <Coracao x={1370} y={520} s={cor * (2.1 + bate * 0.3)} />
      </Desenho>
      <Texto x={1370} y={520} tam={130} claro o={pal * 2} esc={mix(1.6, 1, pal) * (1 + bate * 0.05)}>{campos.palavra}</Texto>
    </Pagina>
  )
}
