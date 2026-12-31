import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Filme, PARADO, Pagina, Quadro, Texto, limita, mix, num, pag, quica, rnd, txt, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Dois medidores',
  descricao: 'Página branca: um vídeo limpo de um lado e dois medidores de ponteiro do outro; o primeiro mal sai do zero e volta, o segundo dispara, passa do máximo e estoura, sacudindo a página.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0),
    nome1: txt('Medidor fraco'), tempo1: num('Ponteiro fraco se mexe em (s)', 0.26), nome2: txt('Medidor que estoura'), tempo2: num('Ponteiro forte dispara em (s)', 1.3), tempoEstoura: num('Estoura em (s)', 1.54),
  },
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const t1 = campos.tempo1 ?? 0.26, t2 = campos.tempo2 ?? 1.3, te = campos.tempoEstoura ?? 1.54, entra = P(0, 0.4, quica), estoura = P(te, 0.35, quica)
  const fraco = -84 + 24 * P(t1, 0.2) - 17 * P(t1 + 0.3, 0.5, quica) + Math.sin(T * 20) * 1.2, forte = mix(-84, 104, P(t2, Math.max(0.12, te - t2 + 0.06))) + abalo(te, 14, 3)
  const mostrador = (x: number, y: number, g: number, cor: string, racha = 0) => (
    <g transform={`translate(${x + (racha ? abalo(te, 16, 4) : 0)} ${y}) scale(${P(0.05, 0.35, quica)})`} stroke="#111" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round">
      <path d="M -232 14 Q -226 -222 0 -226 Q 226 -222 232 14 Z" fill="#FFFDF4" />
      {['#59B26B', '#F0C34A', '#D96A3A'].map((c, i) => <path key={c} d={`M ${Math.cos(Math.PI * (1 + i / 3 + 0.03)) * 172} ${Math.sin(Math.PI * (1 + i / 3 + 0.03)) * 172} A 172 172 0 0 1 ${Math.cos(Math.PI * (1 + (i + 1) / 3 - 0.03)) * 172} ${Math.sin(Math.PI * (1 + (i + 1) / 3 - 0.03)) * 172}`} fill="none" stroke={c} strokeWidth={34} strokeLinecap="butt" />)}
      <g transform={`rotate(${g})`}><path d="M -13 0 L 0 -186 L 13 0 Z" fill={cor} strokeWidth={7} /></g><circle r={24} fill="#111" />
      {racha > 0 ? <path d="M 96 -206 L 70 -150 L 112 -118 L 82 -70 M 150 -170 L 128 -128 L 168 -96" fill="none" opacity={Math.min(1, racha)} /> : null}
    </g>
  )
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro a={PARADO} x={90} y={230} w={1120} h={650} transform={`translate(${(1 - entra) * -1300 + abalo(te, 20, 5)}px, 0) rotate(${abalo(te, 1.4, 5)}deg)`} dentro={<Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={PARADO} />} />
      <Desenho>
        {mostrador(1550, 410, fraco, '#8A8A8A')}
        {mostrador(1550, 850, forte, '#C04DFF', estoura)}
        {T > te ? Array.from({ length: 12 }, (_, i) => { const u = limita((T - te) / 0.65), g = -Math.PI * (0.08 + rnd(i) * 0.84), l = u * (260 + rnd(i + 5) * 330); return u < 1 ? <path key={i} transform={`translate(${1550 + Math.cos(g) * l} ${690 + Math.sin(g) * l * 0.8 + u * u * 330}) rotate(${T * 500 + i * 50}) scale(${1.1 - u * 0.4})`} d="M -16 -12 L 18 -6 L 8 18 L -14 12 Z" fill={i % 3 ? '#D96A3A' : '#C04DFF'} stroke="#111" strokeWidth={6} strokeLinejoin="round" /> : null }) : null}
      </Desenho>
      <Texto x={1550} y={482} tam={78} o={P(t1 - 0.1, 0.25)}>{campos.nome1}</Texto>
      <Texto x={1550} y={932} tam={mix(78, 104, estoura)} o={P(t2 - 0.05, 0.2)}>{campos.nome2}</Texto>
    </Pagina>
  )
}
