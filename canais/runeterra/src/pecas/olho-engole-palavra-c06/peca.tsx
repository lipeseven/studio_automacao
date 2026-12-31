import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OlhoFenda, Tela, cai, cam, contorno, mix, num, quica, solta, suave, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Olhos que engolem palavras',
  descricao: 'Arte escurecida em tela cheia com três olhos fechados: cada olho se abre na sua palavra e suga a palavra anterior para dentro da pupila; a última fica e cresce.',
  motor: 'remotion',
  campos: { ...cam(), tempoOlhos: num('Os três olhos surgem fechados em (s)', 1.36), palavras: txt('Três palavras (separadas por |)'), temposPalavras: txt('Cada palavra em (s)', '2.6 3.5 4.58'), tamanho: num('Tamanho das palavras (px)', 120) },
}

const XS = [350, 940, 1500], YS = [330, 400, 330]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), ts = tempos(campos.temposPalavras), tam = campos.tamanho ?? 120
  const palavras = String(campos.palavras ?? '').split('|').map((s) => s.trim()), to = campos.tempoOlhos ?? 1.36
  const escuro = P(to - 0.3, 0.7, suave), fim = P(ts[2], 0.6, quica)
  return (
    <Tela src={campos.imagem} a={a} dx={Math.sin(T * 0.8) * 7}>
      <AbsoluteFill style={{ background: 'rgba(8,3,16,0.72)', opacity: escuro }} />
      <Desenho>
        {XS.map((x, i) => {
          const s = P(to + i * 0.13, 0.4, quica), ab = P(ts[i], 0.3, quica), fecha = i < 2 ? P((ts[i + 1] ?? 99) + 0.35, 0.35, suave) : 0, gole = i > 0 ? P((ts[i] ?? 0) + 0.32, 0.12) * (1 - P((ts[i] ?? 0) + 0.44, 0.3)) : 0
          return <OlhoFenda key={i} x={x} y={YS[i]} r={(210 + (i === 2 ? fim * 50 : 0)) * (1 + gole * 0.16)} o={s} abre={ab * (1 - fecha)} olhar={i > 0 && ab > 0 && T < (ts[i] ?? 0) + 0.4 ? -0.8 * (1 - gole) : 0} giro={(i - 1) * -5} />
        })}
      </Desenho>
      {palavras.slice(0, 3).map((w, i) => {
        const q = P(ts[i], 0.3, quica), prox = ts[i + 1], suga = i < 2 && prox != null ? P(prox, 0.38, cai) : 0, dita = q > 0 ? 1 - P((ts[i] ?? 0) + 0.7, 0.3) : 0
        if (q <= 0 || suga >= 1) return null
        const x = mix(i === 2 ? 1440 : XS[i] + (i === 0 ? 20 : 0), XS[Math.min(2, i + 1)], suga), y = mix(760, YS[Math.min(2, i + 1)], suga)
        const estilo: React.CSSProperties = { position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${suga * 40}deg) scale(${mix(0.5, 1, q) * (1 - suga * 0.94) * (i === 2 ? 1 + fim * 0.12 : 1)})`, fontSize: tam, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap', textShadow: contorno(7) }
        return (
          <React.Fragment key={i}>
            <div style={{ ...estilo, color: '#fff', opacity: solta(Math.min(1, Math.max(0, q))) }}>{w}</div>
            <div style={{ ...estilo, color: identidade.paleta.destaque ?? '#E3172D', opacity: i === 2 ? 1 : dita }}>{w}</div>
          </React.Fragment>
        )
      })}    </Tela>
  )
}
