import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Sozinha ou com o grupo',
  descricao: 'Arte de grupo em tela cheia com a câmera fechada numa pessoa: troncos escuros fecham a floresta em volta, a luz encolhe até sobrar só ela e, na segunda opção, a floresta se abre, a câmera recua e o grupo aparece. Para propostas, isolamento e escolhas entre ficar só ou se juntar.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte do grupo', padrao: '' },
    zoomDe: num('Zoom inicial', 2.2), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.78), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    pessoaX: num('Pessoa, X (0 a 1 da tela sem zoom)', 0.66), pessoaY: num('Pessoa, Y (0 a 1 da tela sem zoom)', 0.5),
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' }, tempoNome: num('Nome entra em (s)', 0.3),
    tempoFloresta: num('A floresta fecha em (s)', 2),
    opcao1: { tipo: 'texto', rotulo: 'Primeira opção', padrao: '' }, tempoOpcao1: num('Primeira opção em (s)', 4.4),
    opcao2: { tipo: 'texto', rotulo: 'Segunda opção', padrao: '' }, tempoOpcao2: num('Segunda opção em (s)', 6),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

// Troncos: posição, largura, plano (0 = fundo, 1 = frente) e lado para onde os galhos crescem.
const TRONCOS = [[330, 74, 0, 1], [1610, 80, 0, -1], [500, 58, 0, -1], [1440, 56, 0, 1], [150, 130, 1, 1], [1790, 140, 1, -1]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const tf = campos.tempoFloresta ?? 2, t1 = campos.tempoOpcao1 ?? 4.4, t2 = campos.tempoOpcao2 ?? 6
  const fecha = P(tf, 1.6, suave), so = P(t1, 1.1, suave), abre = P(t2, 0.9, suave)
  const px = (campos.pessoaX ?? 0.66) * 1920, py = (campos.pessoaY ?? 0.5) * 1080
  const raio = (1500 - 1130 * fecha - 170 * so) * (1 - abre) + 3400 * abre + Math.sin(T * 7) * 4
  const nome = P(campos.tempoNome ?? 0.3, 0.4), saiNome = P(tf + 0.9, 0.8, suave)
  const o1 = P(t1, 0.45), o2 = P(t2, 0.45)
  const opcao = (t: string, x: number, o: number, dx: number, apaga: number) => t ? <div style={{ position: 'absolute', left: x, top: 890, transform: `translate(-50%, 0) translateX(${(1 - o) * dx}px)`, opacity: o * (1 - apaga * 0.45), fontSize: 92, lineHeight: 1.25, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(6) }}>{t}</div> : null

  return (
    <AbsoluteFill style={{ background: '#05060d', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, filter: `saturate(${1 - 0.55 * fecha * (1 - abre)})` }} />
        <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, fecha * 1.4), background: `radial-gradient(circle at ${px}px ${py}px, rgba(6,8,20,0) ${raio * 0.35}px, rgba(6,8,20,0.95) ${raio}px)` }} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {TRONCOS.map(([x, w, plano, g], i) => {
          const e = P(tf + i * 0.13, 1.2) * (1 - P(t2 + (5 - i) * 0.03, 0.8, suave))
          if (e <= 0) return null
          const lado = x < 960 ? -1 : 1
          const X = x + lado * (1 - e) * 900 + Math.sin(T * 0.8 + i) * (plano ? 12 : 6) - lado * (T - tf) * (plano ? 9 : 4)
          return (
            <g key={i} transform={`translate(${X} 0)`} fill={plano ? '#05060c' : '#10142a'} stroke={plano ? '#05060c' : '#10142a'} strokeLinecap="round">
              <path d={`M ${-w * 0.5} -20 Q ${-w * 0.25} 420 ${-w * 0.55} 800 Q ${-w * 0.7} 980 ${-w * 1.3} 1100 L ${w * 1.3} 1100 Q ${w * 0.6} 960 ${w * 0.45} 780 Q ${w * 0.3} 380 ${w * 0.55} -20 Z`} />
              <path d={`M 0 ${330 + i * 25} Q ${g * w * 1.4} ${270 + i * 20} ${g * w * 2.3} ${140 + i * 24} M ${g * w * 1.3} ${265 + i * 22} Q ${g * w * 2} ${270 + i * 20} ${g * w * 2.6} ${235 + i * 20} M 0 ${590 - i * 18} Q ${-g * w} ${520 - i * 18} ${-g * w * 1.7} ${400 - i * 14}`} fill="none" strokeWidth={w * 0.2} />
            </g>
          )
        })}
      </svg>
      {campos.nome ? <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', opacity: nome * (1 - saiNome), transform: `translateY(${(1 - nome) * 80}px)`, fontSize: 140, lineHeight: 1.25, fontWeight: 700, color: '#fff', textShadow: contorno(8) }}>{campos.nome}</div> : null}
      {opcao(campos.opcao1, 500, o1, -160, o2)}
      {opcao(campos.opcao2, 1370, o2, 200, 0)}
    </AbsoluteFill>
  )
}
