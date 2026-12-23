import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, naTela, num, Risca, rnd, suave, Tela, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Queima por dentro',
  descricao: 'Tela cheia: a magia corre como veia até o peito, que racha em brasa e queima de dentro para fora; depois o fogo se aquieta, mas não apaga. Para poderes que cobram do corpo.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 2), maoX: num('Começo da veia X', 0.57), maoY: num('Começo da veia Y', 0.47), peitoX: num('Peito X', 0.42), peitoY: num('Peito Y', 0.45), tempoCorre: num('A magia corre em (s)', 0.48), tempoQueima: num('Começa a queimar em (s)', 1.92), tempoFora: num('O fogo sai para fora em (s)', 2.92), tempoAceita: num('O fogo se aquieta em (s)', 4.44) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 2), [mx, my] = em(campos.maoX ?? 0.57, campos.maoY ?? 0.47), [px, py] = em(campos.peitoX ?? 0.42, campos.peitoY ?? 0.45), z = a.z
  const tq = campos.tempoQueima ?? 1.92, corre = P(campos.tempoCorre, 1.2, suave), queima = P(tq, 1.1), fora = P(campos.tempoFora, 0.8, suave), calma = P(campos.tempoAceita, 0.9, suave)
  const forca = queima * (1 - 0.72 * calma) * (0.88 + 0.12 * Math.sin(T * 9))
  const veia = (k: number) => `M ${mx} ${my} C ${mx - 60 * z} ${my + (30 + k * 26) * z} ${px + 90 * z} ${py - (30 - k * 34) * z} ${px} ${py}`
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tq, 9)} filtro={`brightness(${1 - 0.22 * queima * (1 - calma)}) saturate(${1 + 0.25 * queima})`}>
      <Desenho><g style={{ mixBlendMode: 'screen' }} opacity={1 - calma * 0.6}>{[-1, 0, 1].map((k) => <g key={k}><Risca d={veia(k)} q={corre} cor="#3C6BFF" w={13 * z * (k ? 0.5 : 1)} o={0.6} /><Risca d={veia(k)} q={corre} cor="#D8F1FF" w={4 * z * (k ? 0.6 : 1)} /></g>)}</g></Desenho>
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: forca * 0.85, background: `radial-gradient(circle at ${px}px ${py}px, rgba(255,214,120,0.95) 0px, rgba(255,120,20,0.7) ${(60 + fora * 190) * z}px, rgba(190,30,10,0.35) ${(130 + fora * 520) * z}px, rgba(120,0,0,0) ${(200 + fora * 900) * z}px)` }} />
      <Desenho><g style={{ mixBlendMode: 'screen' }}>{Array.from({ length: 9 }, (_, i) => {
        const g = (i / 9) * 6.28 + rnd(i) * 0.5, L = (70 + rnd(i + 8) * 60 + fora * 45) * z
        let d = `M ${px} ${py}`
        for (let k = 1; k <= 5; k++) { const h = g + (rnd(i * 7 + k) - 0.5) * 0.7; d += ` L ${px + Math.cos(h) * L * (k / 5)} ${py + Math.sin(h) * L * (k / 5) * 1.15}` }
        return <g key={i} opacity={Math.min(1, forca * 1.2)}><Risca d={d} q={queima} cor="#FF6A00" w={9 * z} o={0.75} /><Risca d={d} q={queima} cor="#FFF0B0" w={3.4 * z} /></g>
      })}</g>
        {Array.from({ length: 34 }, (_, i) => {
          const t = (T * (0.35 + rnd(i) * 0.4) + rnd(i + 60)) % 1, alc = (0.35 + 0.65 * fora)
          return <circle key={i} cx={px + (rnd(i + 11) - 0.5) * 900 * alc + Math.sin(T * 3 + i) * 24} cy={py + 200 - t * 820 * alc} r={(3 + rnd(i + 2) * 7) * (1 - t * 0.6)} fill={i % 3 ? '#FF9A2E' : '#FFE08A'} opacity={forca * Math.sin(t * Math.PI)} />
        })}
      </Desenho>
      <Brilho x={px} y={py} r={(70 + 40 * queima + 14 * Math.sin(T * 5)) * z} o={corre >= 1 ? 0.35 + forca * 0.5 : 0} cor="255,170,60" />
    </Tela>
  )
}
