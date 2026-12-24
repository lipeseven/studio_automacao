import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Chama, Desenho, img, Midia, NOITE, num, quica, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Armas ao fogo',
  descricao: 'Punhos erguem armas pelo pé da tela cheia e o fogo passa de uma para a outra; dá para deixar uma apagada e para fazer um elmo cair no meio. Para milícias abençoadas e revoltas.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), brilho: num('Luz da arte (1 = normal)', 1), quantas: num('Quantas armas', 7), tempoSobem: num('As armas sobem em (s)', 0.3), tempoAcende: num('O fogo começa em (s)', 1.6), apagada: num('Arma que não acende (1 = primeira; 0 = nenhuma)', 0), tempoApagada: num('A apagada baixa em (s; -1 = não)', -1), tempoElmo: num('O elmo cai em (s; -1 = não)', -1) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const n = Math.max(2, Math.round(campos.quantas ?? 7)), ts = campos.tempoSobem ?? 0.3, ta = campos.tempoAcende ?? 1.6
  const fogo = P(ta, 1.6), te = campos.tempoElmo ?? -1
  const kq = te >= 0 ? T - te : -1, yE = kq < 0 ? -400 : kq < 0.42 ? -400 + 1250 * Math.pow(kq / 0.42, 2) : 850 - Math.abs(Math.sin((kq - 0.42) * 8)) * 120 * Math.exp(-(kq - 0.42) * 4)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translateY(${te >= 0 ? abalo(te + 0.42, 14) : 0}px) scale(1.03)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${(campos.brilho ?? 1) * (1 + fogo * 0.15)})`} />
        <AbsoluteFill style={{ opacity: fogo * (0.5 + 0.08 * Math.sin(T * 12)), mixBlendMode: 'screen', background: 'linear-gradient(0deg, rgba(255,120,20,0.8) 0%, rgba(255,140,40,0) 55%)' }} />
        <Desenho>
          {Array.from({ length: n }, (_, i) => {
            const sobe = P(ts + ((i * 3) % n) * 0.09, 0.5, quica), t0 = ta + i * 0.2, pega = P(t0, 0.35, quica), nao = i + 1 === Math.round(campos.apagada ?? 0)
            const baixa = nao ? P(campos.tempoApagada, 0.7) : 0
            const x = (1920 / n) * (i + 0.5), soco = (T > t0 && !nao ? Math.sin(Math.min(1, (T - t0) / 0.4) * Math.PI) * 40 : 0) + Math.sin(T * 3 + i * 1.7) * 9
            return (
              <g key={i} transform={`translate(${x} ${1130 + (1 - sobe) * 700 - soco + baixa * 330}) rotate(${(i - (n - 1) / 2) * 2.2 + Math.sin(T * 2.2 + i) * 2 + baixa * 16})`}>
                {!nao && pega > 0 ? <g transform={`translate(0 -370) scale(${pega})`}><Chama T={T} i={i} s={1.35} /></g> : null}
                <g fill={NOITE} stroke="#070608" strokeWidth={7} strokeLinejoin="round">
                  {i % 3 === 1 ? <path d="M -11 0 L -11 -400 L -40 -400 L 0 -500 L 40 -400 L 11 -400 L 11 0 Z" /> : <path d="M -17 -190 L -17 -430 L 0 -490 L 17 -430 L 17 -190 L 52 -186 L 52 -164 L 12 -164 L 12 0 L -12 0 L -12 -164 L -52 -164 L -52 -186 Z" />}
                  <path d="M -46 60 L -40 -96 Q -38 -136 0 -138 Q 38 -136 40 -96 L 46 60 Z" />
                </g>
                {pega > 0 && !nao ? <path d="M -6 -200 L -6 -430" stroke="#FFD27A" strokeWidth={8} strokeLinecap="round" opacity={0.9 * pega} /> : null}
              </g>
            )
          })}
          {te >= 0 && kq >= 0 ? (
            <g transform={`translate(960 ${yE}) rotate(${Math.min(1, kq / 0.9) * 108}) scale(1.5)`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
              <path d="M -86 70 L -92 -20 Q -80 -112 0 -116 Q 80 -112 92 -20 L 86 70 L 40 84 L 30 10 L 0 -6 L -30 10 L -40 84 Z" fill="#AEB6C6" /><path d="M -10 -112 Q -4 -178 62 -170 Q 40 -140 14 -112 Z" fill="#7C2430" /><path d="M -62 -14 L 62 -14" />
            </g>
          ) : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
