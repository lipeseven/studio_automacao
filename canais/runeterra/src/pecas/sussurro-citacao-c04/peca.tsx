import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Tela, cam, contorno, naTela, num, quica, solta, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Sussurro que vira citação',
  descricao: 'Arte escura em tela cheia: dois olhos acendem no breu, a cena clareia e revela quem fala; a citação sai do rosto palavra a palavra, com as palavras-chave em vermelho.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778),
    olhosX: num('Olhos: X na arte (0 a 1)', 0.5), olhosY: num('Olhos: Y na arte (0 a 1)', 0.3), tempoRevela: num('A cena clareia em (s)', 2.9),
    linha1: txt('Citação, linha 1'), tempos1: txt('Instante de cada palavra da linha 1'), linha2: txt('Citação, linha 2'), tempos2: txt('Instante de cada palavra da linha 2'),
    destaques: txt('Palavras em vermelho (separadas por |)'), bocaX: num('Boca: X na arte (0 a 1)', 0.5), bocaY: num('Boca: Y na arte (0 a 1)', 0.54), tamanho: num('Tamanho da citação (px)', 112),
  },
}

const limpa = (w: string) => w.toLowerCase().replace(/[.,!?;:"“”…]/g, '')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.4), em = naTela(a, campos.proporcaoArte || 1.7778)
  const [ox, oy] = em(campos.olhosX ?? 0.5, campos.olhosY ?? 0.3), [bx] = em(campos.bocaX ?? 0.5, 0), by = em(0, campos.bocaY ?? 0.54)[1]
  const acende = P(0.1, 1, suave), revela = P(campos.tempoRevela, 1.2, suave), tam = campos.tamanho ?? 112
  const alvos = String(campos.destaques ?? '').split('|').map((s) => limpa(s.trim()))
  const linha = (texto: string, ts: number[], y: number) => (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: tam * 0.27, fontSize: tam, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap' }}>
      {String(texto ?? '').split(/\s+/).filter(Boolean).map((w, i) => {
        const q = P(ts[i], 0.5, solta), forte = alvos.includes(limpa(w)), e = P(ts[i], 0.45, quica), t = T - (ts[i] ?? 0)
        const pulso = forte && t > 0 ? 0.05 * Math.sin(t * 5) * Math.exp(-t * 0.8) : 0
        // Cada palavra nasce perto da boca e desce até o lugar dela.
        return <span key={i} style={{ display: 'inline-block', opacity: Math.min(1, q * 2), color: forte ? identidade.paleta.destaque ?? '#E3172D' : '#fff', textShadow: contorno(Math.max(4, tam * 0.06)), transform: `translate(${(1 - q) * (bx - 960) * 0.5}px, ${(1 - q) * (by - y) * 0.55}px) scale(${0.4 + 0.6 * e + pulso})` }}>{w}</span>
      })}
    </div>
  )
  return (
    <Tela src={campos.imagem} a={a} dx={Math.sin(T * 0.8) * 8} dy={Math.cos(T * 0.6) * 6}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${ox}px ${oy}px, rgba(4,1,10,${1 - acende}) 0px, rgba(4,1,10,${1 - acende * 0.9}) ${130 * a.z}px, rgba(4,1,10,1) ${280 * a.z}px)`, opacity: 1 - revela }} />
      <Brilho x={ox} y={oy} r={150 * a.z} o={acende * (1 - revela * 0.75) * (0.28 + 0.1 * Math.sin(T * 6))} cor="255,60,110" />
      <AbsoluteFill style={{ background: 'linear-gradient(to top, rgba(4,1,10,0.8) 0%, rgba(4,1,10,0) 42%)', opacity: revela }} />
      {linha(campos.linha1, tempos(campos.tempos1), 720)}
      {linha(campos.linha2, tempos(campos.tempos2), 870)}
    </Tela>
  )
}
