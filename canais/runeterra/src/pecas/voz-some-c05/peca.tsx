import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, naTela, num, quica, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { APOIO } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Voz que some e volta',
  descricao: 'Arte em tela cheia de quem canta, com ondas que saem da boca e crescem. No modo some, a luz se fecha em círculo sobre a pessoa e sobra só o microfone caído no escuro. No modo volta, o círculo se abre sobre outra arte e a voz retorna. Para desaparecimentos e retornos.',
  motor: 'remotion',
  campos: {
    modo: { tipo: 'opcao', rotulo: 'Modo', opcoes: ['some', 'volta'], padrao: 'some' },
    ...cam('', 'Quem canta'), proporcao: num('Proporção da arte (largura ÷ altura)', 1.5), bocaX: num('Boca na arte: X (0 a 1)', 0.5), bocaY: num('Boca na arte: Y (0 a 1)', 0.24), direcao: num('Direção da voz (graus; 180 = esquerda)', 185),
    ...cam('2', 'Arte de antes (modo volta)'),
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 1), nomeX: num('Nome: X (0 a 1)', 0.76), nomeY: num('Nome: Y (0 a 1)', 0.87),
    tempoCanta: num('A voz começa em (s)', 1.8), tempoAuge: num('A voz chega ao auge em (s)', 2.9), tempoCirculo: num('O círculo fecha ou abre em (s)', 4),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.2), b = useArte(campos, frame, quadros, '2')
  const volta = campos.modo === 'volta', tk = campos.tempoCirculo ?? 4
  const p = P(tk, volta ? 0.7 : 0.5, suave), raio = volta ? p * 2250 : (1 - p) * 2250
  const [bx, by] = naTela(a, campos.proporcao || 1.5)(campos.bocaX ?? 0.5, campos.bocaY ?? 0.24)
  const auge = P(campos.tempoAuge ?? 2.9, 0.5), forca = P(campos.tempoCanta ?? 1.8, 0.4) * (volta ? 1 : 1 - P(tk, 0.25))
  const nome = P(campos.tempoNome ?? 1, 0.35, quica)
  const dir = campos.direcao ?? 185, treme = auge * forca * 4
  // Microfone: cai no escuro, quica uma vez e fica balançando.
  const m = Math.max(0, T - tk - 0.4), queda = Math.min(1, m / 0.26), pulo = m > 0.26 ? Math.abs(Math.sin((m - 0.26) * 9)) * 70 * Math.exp(-(m - 0.26) * 5) : 0
  return (
    <AbsoluteFill style={{ background: APOIO, overflow: 'hidden' }}>
      {volta && campos.imagem2 ? <Tela src={campos.imagem2} a={b} /> : null}
      {raio > 1 ? (
        <AbsoluteFill style={{ clipPath: `circle(${raio}px at ${bx}px ${by}px)` }}>
          <Tela src={campos.imagem} a={a} dx={Math.sin(T * 47) * treme} dy={Math.cos(T * 39) * treme} />
          {forca > 0 ? <Desenho>
            {Array.from({ length: 8 }, (_, i) => {
              const k = (T * 0.75 + i / 8) % 1, r = 230 + k * 1500, abre = 26 + auge * 16
              const d = Array.from({ length: 41 }, (_, n) => {
                const g = ((dir + (n / 40 - 0.5) * 2 * abre) * Math.PI) / 180, rr = r + Math.sin(n * 0.8 + T * 9 + i) * (6 + 12 * auge) * Math.sin((n / 40) * Math.PI)
                return `${n ? 'L' : 'M'} ${(bx + Math.cos(g) * rr).toFixed(1)} ${(by + Math.sin(g) * rr).toFixed(1)}`
              }).join(' ')
              const o = forca * Math.sin(k * Math.PI) * (0.55 + 0.4 * auge)
              return <g key={i} fill="none" strokeLinecap="round" opacity={o}><path d={d} stroke="#111" strokeWidth={18 + auge * 10} /><path d={d} stroke="#fff" strokeWidth={8 + auge * 8} /></g>
            })}
          </Desenho> : null}
          <Texto claro x={(campos.nomeX ?? 0.76) * 1920} y={(campos.nomeY ?? 0.87) * 1080} tam={150} o={nome} dy={(1 - nome) * 80}>{campos.nome}</Texto>
        </AbsoluteFill>
      ) : null}
      {!volta && m > 0 ? <Desenho>
        <ellipse cx={960} cy={800} rx={420 * queda} ry={60 * queda} fill="#fff" opacity={0.13} />
        <g transform={`translate(960 ${mix(-200, 740, cai(queda)) - pulo}) rotate(${mix(-150, 82, queda) + pulo * 0.16}) scale(1.35)`} stroke="#fff" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -26 -42 L -17 150 Q 0 162 17 150 L 26 -42 Z" fill="#2B2444" />
          <path d="M -32 -44 L 33 -46" fill="none" />
          <path d="M -38 -50 Q -54 -126 2 -130 Q 54 -124 38 -50 Z" fill="#4A4268" />
          <path d="M -40 -84 Q 0 -72 42 -86 M -26 -116 Q 0 -108 28 -116 M -16 -54 Q -22 -96 -10 -126 M 16 -54 Q 22 -96 12 -126" fill="none" strokeWidth={4} />
        </g>
      </Desenho> : null}
    </AbsoluteFill>
  )
}
