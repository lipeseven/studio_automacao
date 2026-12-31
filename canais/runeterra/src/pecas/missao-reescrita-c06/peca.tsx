import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, contorno, img, Midia, num, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Missão reescrita',
  descricao: 'Sobre arte em tela cheia, uma ordem escrita tem o final apagado letra por letra e digitado de novo; embaixo, uma segunda linha chega à conclusão, com as palavras finais em vermelho na fala, e a cena se fecha em sombra. Para máquinas, leis e ordens que mudam de sentido.',
  motor: 'remotion',
  campos: {
    imagem: img('Arte'), ...cam(), inicioLinha: txt('Começo da ordem', 'missão: proteger '), antes: txt('Final antigo'), depois: txt('Final novo'),
    tempoApaga: num('O final antigo é apagado em (s)', 0.35), tempoDigita: num('O final novo é digitado em (s)', 1), linha2: txt('Segunda linha', 'maior ameaça: '), tempoLinha2: num('Segunda linha em (s)', 2.4),
    conclusao: txt('Conclusão em vermelho'), tempoConclusao: num('Conclusão em (s)', 4.5), tamanho: num('Tamanho do texto (px)', 104),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoApaga ?? 0.35, td = campos.tempoDigita ?? 1, t2 = campos.tempoLinha2 ?? 2.4, tc = campos.tempoConclusao ?? 4.5
  const linear = (t: number) => t
  const antes = String(campos.antes ?? ''), depois = String(campos.depois ?? ''), l2 = String(campos.linha2 ?? '')
  const final = T < td ? antes.slice(0, Math.round(antes.length * (1 - P(ta, Math.max(0.2, td - ta - 0.08), linear)))) : depois.slice(0, Math.round(depois.length * P(td, 0.5, linear)))
  const segunda = l2.slice(0, Math.round(l2.length * P(t2, 0.5, linear)))
  const conc = P(tc, 0.3), sombra = P(tc - 0.1, 0.7)
  const tam = campos.tamanho ?? 104
  const estilo: React.CSSProperties = { position: 'absolute', left: 170, fontSize: tam, lineHeight: 1.3, fontWeight: 700, color: '#fff', whiteSpace: 'pre', textShadow: contorno(Math.max(4, tam * 0.065)) }
  const cursor = <span style={{ display: 'inline-block', width: tam * 0.12, height: tam * 0.8, marginLeft: 10, verticalAlign: '-10%', background: '#fff', outline: '4px solid #111', opacity: 0.5 + 0.5 * Math.sin(T * 9) }} />
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(tc, 12)}px, 0) scale(1.02)` }}><Midia src={campos.imagem} a={a} /></AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,8,24,0) 52%, rgba(10,8,24,0.72) 86%)' }} />
      <AbsoluteFill style={{ opacity: sombra * (0.85 + 0.15 * Math.sin(T * 7)), background: 'radial-gradient(ellipse at 55% 32%, rgba(120,0,16,0) 26%, rgba(110,0,18,0.72) 96%)' }} />
      <div style={{ ...estilo, top: 1080 - tam * 3.05 }}>{campos.inicioLinha}{final}{T < t2 ? cursor : null}</div>
      <div style={{ ...estilo, top: 1080 - tam * 1.7 }}>
        {segunda}
        {campos.conclusao ? <span style={{ display: 'inline-block', color: identidade.paleta.destaque ?? '#E3172D', opacity: conc, transform: `translateY(${(1 - conc) * 50}px)`, textShadow: contorno(Math.max(4, tam * 0.065)).replace(/#111/g, '#fff') }}>{campos.conclusao}</span> : null}
      </div>
    </AbsoluteFill>
  )
}
