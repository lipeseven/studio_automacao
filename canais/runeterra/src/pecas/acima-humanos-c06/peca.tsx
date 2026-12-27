import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, contorno, Desenho, Midia, num, quica, suave, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Acima dos humanos',
  descricao: 'Citação em dois tempos sobre arte em tela cheia: na primeira frase uma fila de gente comum entorta ao pé da tela; na segunda ela afunda, a personagem acende e as palavras finais ficam vermelhas na fala. Para quem se declara acima dos outros.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), luzX: num('Luz da personagem, X (0 a 1)', 0.67), luzY: num('Luz da personagem, Y (0 a 1)', 0.25), frase1: txt('Primeira frase'), tempoFrase1: num('Primeira frase entra em (s)', 1.3), tempoEntorta: num('A gente comum entorta em (s)', 2.3), frase2: txt('Segunda frase'), tempoFrase2: num('Segunda frase entra em (s)', 3), destaque: txt('Fim da segunda frase em vermelho'), temposDestaque: txt('Instantes das palavras em vermelho (s, separados por espaço)') },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const t2 = campos.tempoFrase2 ?? 3
  const tarja = P(Math.max(0, (campos.tempoFrase1 ?? 1.3) - 0.25), 0.4), f1 = P(campos.tempoFrase1, 0.35), torto = P(campos.tempoEntorta, 0.45, quica), afunda = P(t2, 0.9, suave), f2 = P(t2, 0.35)
  const palavras = String(campos.frase2 ?? '').split(' ').filter(Boolean), nd = String(campos.destaque ?? '').split(' ').filter(Boolean).length
  const tempos = String(campos.temposDestaque ?? '').split(/\s+/).filter(Boolean).map(Number)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} filtro={`brightness(${0.82 + afunda * 0.38})`} />
      <Brilho x={(campos.luzX ?? 0.67) * 1920} y={(campos.luzY ?? 0.25) * 1080} r={380 + afunda * 260 + Math.sin(T * 4) * 20} o={afunda * 0.45} />
      <Desenho>
        {[90, 300, 520, 730, 950, 1160, 1380, 1590, 1820].map((x, i) => {
          const s = P(0.15 + i * 0.05, 0.45, quica), m = i % 2 ? 1 : -1
          return <Boneco key={x} x={x} y={830 + (1 - s) * 380 + afunda * 420 + torto * 14} s={0.95 + (i % 3) * 0.09} cor="#0D0B14" giro={m * torto * (7 + (i % 3) * 5) + Math.sin(T * 2 + i) * 1.5}><circle cy={-172} r={26} fill="none" stroke="#8D93A6" strokeWidth={4} /></Boneco>
        })}
      </Desenho>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 770, height: 310, background: 'rgba(8,8,14,0.84)', transform: `translateY(${(1 - tarja) * 320}px)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 26, textAlign: 'center', fontSize: 82, lineHeight: 1.2, fontWeight: 700, color: '#fff', textShadow: contorno(4), opacity: f1 * (1 - afunda * 0.35), transform: `translateY(${(1 - f1) * 50}px)` }}>{campos.frase1}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 146, textAlign: 'center', fontSize: 108, lineHeight: 1.2, fontWeight: 700, color: '#fff', opacity: f2, transform: `translateY(${(1 - f2) * 70}px)` }}>
          {palavras.map((w, i) => {
            const j = i - (palavras.length - nd), aceso = j >= 0 && T >= (tempos[j] ?? Infinity)
            return <span key={i} style={{ color: aceso ? identidade.paleta.destaque ?? '#D62828' : '#fff', textShadow: aceso ? contorno(3).replace(/#111/g, '#fff') : contorno(4) }}>{w}{i < palavras.length - 1 ? ' ' : ''}</span>
          })}
        </div>
      </div>
    </AbsoluteFill>
  )
}
