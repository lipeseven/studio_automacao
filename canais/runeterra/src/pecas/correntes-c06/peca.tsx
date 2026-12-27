import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Chama, Corrente, Desenho, Espada, img, Midia, num, OURO, quica, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Preso nas correntes',
  descricao: 'Um alvo em silhueta sobe pelo pé da tela; correntes roxas saem das mãos da personagem, enrolam o alvo, ele se debate e cede. Antes, uma espada pode cair da mão dela. Para capturas e execuções.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), brilho: num('Luz da arte (1 = normal)', 1), alvo: { tipo: 'opcao', rotulo: 'Quem é preso', opcoes: ['darkin', 'cavaleiro'], padrao: 'darkin' }, alvoX: num('Alvo, X (0 a 1)', 0.5),
    maoX1: num('Primeira mão, X (0 a 1)', 0.05), maoY1: num('Primeira mão, Y (0 a 1)', 0.3), maoX2: num('Segunda mão, X (0 a 1)', 0.95), maoY2: num('Segunda mão, Y (0 a 1)', 0.3),
    tempoEspada: num('A espada cai da mão em (s; -1 = não)', -1), tempoAlvo: num('O alvo surge em (s)', 0.5), tempoPrende: num('As correntes saem em (s)', 1.5), tempoAperta: num('As correntes apertam em (s)', 2.5), tempoCede: num('O alvo cede em (s; -1 = não)', -1),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const darkin = (campos.alvo ?? 'darkin') === 'darkin', x = (campos.alvoX ?? 0.5) * 1920
  const m1: [number, number] = [(campos.maoX1 ?? 0.05) * 1920, (campos.maoY1 ?? 0.3) * 1080], m2: [number, number] = [(campos.maoX2 ?? 0.95) * 1920, (campos.maoY2 ?? 0.3) * 1080]
  const ta = campos.tempoAperta ?? 2.5
  const surge = P(campos.tempoAlvo, 0.6, quica), prende = P(campos.tempoPrende, 0.5), volta = P((campos.tempoPrende ?? 1.5) + 0.35, 0.6), aperta = P(ta, 0.3, quica), cede = P(campos.tempoCede, 0.8, cai)
  const luta = Math.sin(T * 17) * 10 * prende * (1 - aperta * 0.55) * (1 - cede), alto = darkin ? 400 : 340
  const y = 1110 + (1 - surge) * 620 + cede * 190, esp = P(campos.tempoEspada, 0.75, cai)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(ta, 14)}px, 0) scale(1.03)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${(campos.brilho ?? 1) * (1 + aperta * 0.12)})`} />
        <AbsoluteFill style={{ opacity: prende * 0.55, mixBlendMode: 'screen', background: `radial-gradient(circle at ${x}px 1000px, rgba(155,77,224,0.75) 0%, rgba(110,40,190,0) 48%)` }} />
        <Desenho>
          <g transform={`translate(${x + luta} ${y}) rotate(${luta * 0.35 + cede * 14}) scale(${1 - aperta * 0.06} 1)`} stroke="#050308" strokeWidth={9} strokeLinejoin="round">
            {darkin ? (
              <>
                <path d="M -330 60 Q -330 -150 -170 -190 Q -80 -210 -70 -240 L 70 -240 Q 80 -210 170 -190 Q 330 -150 330 60 Z" fill="#1A0D12" />
                <path d="M -78 -330 Q -170 -400 -120 -520 Q -70 -430 -30 -400 L 30 -400 Q 70 -430 120 -520 Q 170 -400 78 -330 Q 88 -230 0 -196 Q -88 -230 -78 -330 Z" fill="#241017" />
                {[-1, 1].map((m) => <path key={m} d={`M ${m * 14} -300 L ${m * 62} -324 L ${m * 54} -288 Z`} fill="#FF4A22" stroke="none" opacity={(1 - cede) * (0.75 + 0.25 * Math.sin(T * 9))} />)}
                <path d="M 0 -130 L -26 -60 L 8 -74 L -8 10" fill="none" stroke="#FF5A2A" strokeWidth={13} opacity={1 - cede} />
              </>
            ) : (
              <>
                <path d="M -190 60 Q -196 -130 -90 -156 L 90 -156 Q 196 -130 190 60 Z" fill="#59607A" /><path d="M -60 -150 L 0 40 L 60 -150 Z" fill="#E8E2CF" />
                <path d="M -76 -168 L -82 -260 Q -70 -340 0 -344 Q 70 -340 82 -260 L 76 -168 L 24 -150 L 18 -240 L -18 -240 L -24 -150 Z" fill={OURO} /><path d="M -56 -258 L 56 -258" strokeWidth={13} />
                <path d="M -6 -344 Q 0 -410 70 -398 Q 44 -366 20 -342 Z" fill="#C2342C" />
              </>
            )}
          </g>
          {prende > 0 ? (
            <g transform={`translate(0 ${cede * 150})`}>
              <Corrente de={m1} ate={[x - 150 + luta, 1110 - alto * 0.42]} q={prende} arco={70 - aperta * 66} />
              <Corrente de={m2} ate={[x + 150 + luta, 1110 - alto * 0.42]} q={prende} arco={70 - aperta * 66} />
              {[0, 1, 2].map((i) => <Corrente key={i} de={[x - 215 + i * 14 + luta, 1110 - alto * (0.5 - i * 0.17) + (i % 2 ? 40 : 0)]} ate={[x + 215 - i * 14 + luta, 1110 - alto * (0.5 - i * 0.17) + (i % 2 ? 0 : 40)]} q={Math.max(0, volta * 1.5 - i * 0.25)} arco={26 - aperta * 18} />)}
              {[-190, 0, 190].map((d, i) => <g key={d} opacity={volta * (1 - cede)}><Chama roxa x={x + d + luta} y={1080} s={0.8 + aperta * 0.5} T={T} i={i} /></g>)}
            </g>
          ) : null}
          {(campos.tempoEspada ?? -1) >= 0 ? <g transform={`translate(${m1[0] + 60 + esp * 90} ${m1[1] + 30 + esp * 1300}) rotate(${30 + Math.sin(T * 3) * 2 + esp * 210}) scale(0.95)`}><Espada cor="#CDB6F2" /></g> : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
