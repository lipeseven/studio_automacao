import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, solta, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Protetora de chiclete',
  descricao: 'Um lugar tracejado com escudo anuncia quem vai proteger; a personagem entra quicando, enche uma bola de chiclete que cresce até o outro quadro e estoura na cara dele, que se encolhe. Para duplas improváveis.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Protegido'), ...cam('2', 'Protetora'), tempoEscudo: num('O escudo se desenha em (s)', 0.64), nome: txt('Nome da protetora'), tempoChega: num('Ela chega em (s)', 2), tempoBola: num('A bola começa em (s)', 2.78), tempoEstoura: num('A bola estoura em (s)', 3.6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const te = campos.tempoEscudo ?? 0.64, tc = campos.tempoChega ?? 2, tb = campos.tempoBola ?? 2.78, tx = Math.max(tb + 0.2, campos.tempoEstoura ?? 3.6)
  const escudo = P(te, 0.8, suave), chega = P(tc - 0.12, 0.45, quica), k = P(tb, tx - tb, suave), bum = P(tx, 0.35, solta), foge = P(tx, 0.4, quica), nojo = P(tb + 0.25, 0.5, suave)
  const pula = chega >= 1 ? Math.abs(Math.sin((T - tc) * 6.5)) * 16 : 0, r = mix(12, 240, k), bx = mix(1268, 1035, k), by = 455 - pula * (1 - k)
  const e = 'M 1330 400 Q 1240 455 1165 440 Q 1150 660 1330 760 Q 1510 660 1495 440 Q 1420 455 1330 400 Z'
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} recorte x={240} y={220} w={600} h={730} origem="30% 100%" transform={`translate(${-nojo * 26 - foge * 50 + abalo(tx, 14)}px, ${Math.sin(T * 1.6) * 6}px) rotate(${-nojo * 3 - foge * 5 + Math.sin(T * 1.3) * 0.7}deg) scaleX(${1 - nojo * 0.03 - foge * 0.05})`} />
      <Desenho>
        <g opacity={1 - P(tc, 0.3)}>
          <rect x={1000} y={230} width={660} height={650} rx={10} fill="none" stroke="#111" strokeWidth={7} strokeDasharray="34 24" strokeDashoffset={-T * 40} opacity={P(0.1, 0.4)} />
          <Risca d={e} q={escudo} w={15} /><g transform={`translate(1330 625) scale(${P(te + 0.55, 0.35, quica) * (1 + Math.sin(T * 7) * 0.04)})`}><text textAnchor="middle" fontSize={210} fontWeight={700} fill="#111" style={{ fontFamily: 'inherit' }}>?</text></g>
        </g>
      </Desenho>
      <Quadro src={campos.imagem2} a={b} x={1000} y={230} w={660} h={650} origem="50% 100%" o={chega > 0 ? 1 : 0} transform={`translateY(${(1 - chega) * 900 - pula}px) rotate(${(1 - chega) * 14 + Math.sin(T * 6.5) * 1.6}deg)`} />
      <Texto x={1330} y={965} tam={124} o={P(tc, 0.3)} dy={(1 - P(tc, 0.4, quica)) * 100} giro={-3}>{campos.nome}</Texto>
      <Desenho>
        {k > 0 && bum <= 0 ? <g transform={`translate(${bx} ${by}) scale(${1 + Math.sin(T * 16) * 0.025} ${1 - Math.sin(T * 16) * 0.025})`}><circle r={r} fill="#FF8FC7" stroke="#111" strokeWidth={8} opacity={0.95} /><path d={`M ${-r * 0.6} ${-r * 0.2} Q ${-r * 0.5} ${-r * 0.65} ${-r * 0.1} ${-r * 0.68}`} fill="none" stroke="#fff" strokeWidth={Math.max(3, r * 0.1)} strokeLinecap="round" /></g> : null}
        {bum > 0 ? <g>
          <g transform={`translate(${800 - foge * 50} ${480 + P(tx + 0.3, 0.9) * 26}) scale(${0.6 + bum * 0.5})`}><path d="M -150 -40 Q -190 -130 -90 -120 Q -60 -210 20 -140 Q 110 -190 110 -80 Q 190 -30 100 30 Q 120 130 30 100 L 22 170 Q 4 196 -12 168 L -20 100 Q -110 150 -110 50 Q -200 30 -150 -40 Z" fill="#FF8FC7" stroke="#111" strokeWidth={8} strokeLinejoin="round" /><path d="M -90 -60 Q -70 -100 -30 -98" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" /></g>
          {Array.from({ length: 10 }, (_, i) => { const g = (i / 10) * Math.PI * 2; return <circle key={i} cx={1035 + Math.cos(g) * (200 + bum * 240)} cy={455 + Math.sin(g) * (200 + bum * 220)} r={20 * (1 - bum)} fill="#FF8FC7" stroke="#111" strokeWidth={5} opacity={1 - bum} /> })}
        </g> : null}
      </Desenho>
    </Pagina>
  )
}
