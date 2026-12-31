import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Midia, Olhos, Tela, borrao, cam, caminho, naTela, num, recorte, rnd, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Mente que se solta aos pedaços',
  descricao: 'Arte em tela cheia: o coração bate uma, duas vezes e a cena pulsa; depois lascas da cabeça do personagem se soltam, flutuam para longe e deixam buracos onde olhos se abrem. Para quem está vivo, mas já não está inteiro.',
  motor: 'remotion',
  campos: { ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778), alvoX: num('Cabeça na arte: X (0 a 1)', 0.65), alvoY: num('Cabeça na arte: Y (0 a 1)', 0.13), tempoVivo: num('O coração bate em (s)', 2.32), tempoSolta: num('As lascas se soltam em (s)', 3.46), tempoOlhos: num('Os olhos se abrem em (s)', 4.38) },
}

// Cada lasca: deslocamento do centro em relação à cabeça, raio e para onde vai.
const LASCAS = [[62, -78, 92, 430, -190], [-92, -20, 74, -470, -120], [84, 62, 66, 500, 150], [-34, -128, 56, -240, -260]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVivo ?? 2.32, ts = campos.tempoSolta ?? 3.46
  const bate = [tv, tv + 0.2, tv + 0.72, tv + 0.92].reduce((s, t) => s + (T >= t ? Math.exp(-(T - t) * 11) * Math.min(1, (T - t) * 30) : 0), 0)
  const [cx, cy] = naTela(a, campos.proporcaoArte || 1.7778)(campos.alvoX ?? 0.65, campos.alvoY ?? 0.13), escuro = P(ts, 1, suave)
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${1 + bate * 0.03})` }}>
        <Tela src={campos.imagem} a={a}>
          <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy + 60}px, rgba(8,3,16,0) 18%, rgba(8,3,16,0.85) 78%)`, opacity: escuro * 0.8 + bate * 0.35 }} />
          {LASCAS.map(([dx, dy, r, vx, vy], i) => {
            const t = ts + i * 0.2, q = P(t, 1.7, suave), falta = P(t, 0.12); if (falta <= 0) return null
            const forma = borrao(cx + dx, cy + dy, r, r * 0.9, i * 13 + 3, 0.42, 9)
            return (
              <React.Fragment key={i}>
                <Desenho><path d={caminho(forma)} fill={ABISMO} stroke="#0B0514" strokeWidth={9} strokeLinejoin="round" /><Olhos x={cx + dx} y={cy + dy} s={r / 78} q={P((campos.tempoOlhos ?? 4.38) + i * 0.08, 0.2)} /></Desenho>
                <div style={{ position: 'absolute', inset: 0, transformOrigin: `${cx + dx}px ${cy + dy}px`, transform: `translate(${q * vx}px, ${q * vy + Math.sin(T * 2 + i) * 10 * q}px) rotate(${q * (rnd(i) - 0.5) * 150}deg) scale(${1 - q * 0.12})` }}>
                  <div style={{ position: 'absolute', inset: 0, clipPath: recorte(forma) }}><div style={{ position: 'absolute', inset: 0, transform: 'scale(1.03)' }}><Midia src={campos.imagem} a={a} /></div></div>
                  <Desenho><path d={caminho(forma)} fill="none" stroke="#C9A6FF" strokeWidth={5} strokeLinejoin="round" /></Desenho>
                </div>
              </React.Fragment>
            )
          })}
        </Tela>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
