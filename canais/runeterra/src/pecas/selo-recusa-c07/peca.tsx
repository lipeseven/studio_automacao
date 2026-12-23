import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cai, contorno, Desenho, Espada, num, pag, Pagina, quica, Quadro, Risca, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Selo de recusa',
  descricao: 'Três espadas cravam na frente do quadro, uma por juiz, e um selo grande bate no meio dele e o racha. Para vereditos sem conversa.',
  motor: 'remotion',
  campos: { ...pag, ...arte, veredito: txt('Veredito'), tempoJuizes: num('As espadas cravam em (s)', 0.7), tempoSelo: num('O selo bate em (s)', 2.3), inclinacao: num('Inclinação do selo (graus)', -7) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJuizes ?? 0.7, ts = campos.tempoSelo ?? 2.3, q = P(ts - 0.18, 0.2, cai), entra = P(0, 0.45, quica)
  const treme = [0, 1, 2].reduce((s, i) => s + abalo(tj + i * 0.17, 7), 0) + abalo(ts, 20)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={290} y={150} w={1340} h={800} transform={`translate(${treme}px, ${(1 - entra) * -950 + treme * 0.5}px) rotate(${P(ts, 0.4, quica) * 1.6}deg)`} dentro={<svg viewBox="0 0 1340 800" style={{ position: 'absolute', inset: 0 }}><Risca d="M 670 380 L 560 270 L 590 190 L 470 60 L 480 0 M 690 420 L 830 520 L 820 610 L 960 700 L 950 800 M 640 430 L 480 520 L 330 500 L 180 620 L 0 610" q={P(ts, 0.35)} cor="#fff" w={9} /></svg>} />
      <Desenho>
        {[430, 960, 1490].map((x, i) => { const t0 = tj + i * 0.17, d = P(t0 - 0.24, 0.26, cai); return d > 0 ? <g key={x} transform={`translate(${x} ${620 - (1 - d) * 1100}) rotate(${180 + [-5, 2, 6][i] + abalo(t0, 5)}) scale(1.02)`}><Espada /></g> : null })}
      </Desenho>
      {q > 0 ? <div style={{ position: 'absolute', left: 960, top: 420, transform: `translate(-50%, -50%) rotate(${campos.inclinacao ?? -7}deg) scale(${2.6 - 1.6 * q})`, opacity: q, padding: '14px 54px 24px', border: '14px solid #fff', outline: '6px solid #111', background: 'rgba(17,17,17,0.82)', borderRadius: 16, fontSize: 150, fontWeight: 700, color: '#fff', textShadow: contorno(8), whiteSpace: 'nowrap', lineHeight: 1.1 }}>{campos.veredito}</div> : null}
    </Pagina>
  )
}
