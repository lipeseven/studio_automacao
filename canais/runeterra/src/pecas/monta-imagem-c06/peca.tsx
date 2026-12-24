import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, img, Midia, num, pag, Pagina, quica, rnd, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Imagem montada em pedaços',
  descricao: 'A arte se monta como quebra-cabeça numa moldura vazia, peça por peça, e uma delas nunca chega. Para lembranças e ideias que alguém constrói sem saber tudo.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoMonta: num('As peças começam a chegar em (s)', 1), tempoPronta: num('A última peça encaixa em (s)', 2), falta: num('Peça que falta (0 a 11; -1 = nenhuma)', 3), legenda: txt('Legenda'), tempoLegenda: num('Legenda entra em (s)', 3), tempoBrilho: num('Um brilho atravessa a imagem em (s)', 4) },
}

const X = 340, Y = 150, W = 1240, H = 780, w = W / 4, h = H / 3

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const t0 = campos.tempoMonta ?? 1, t1 = Math.max(t0 + 0.4, campos.tempoPronta ?? 2), leg = P(campos.tempoLegenda, 0.4, quica)
  const ordem = [5, 6, 1, 9, 2, 4, 10, 7, 0, 8, 11, 3], brilho = P(campos.tempoBrilho, 0.9)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, border: '6px dashed #9a9a9a', borderRadius: 12, boxSizing: 'border-box', opacity: P(0, 0.3) }} />
      {ordem.map((i, k) => {
        if (i === (campos.falta ?? 3)) return null
        // As duas primeiras peças já estão no lugar quando a cena começa.
        const e = k < 2 ? P(0.05 + k * 0.12, 0.5, quica) : P(t0 + ((k - 2) / 10) * (t1 - t0) - 0.2, 0.45, quica)
        const c = i % 4, l = Math.floor(i / 4), ang = rnd(i) * 6.28
        if (e <= 0) return null
        return (
          <div key={i} style={{ position: 'absolute', left: X + c * w, top: Y + l * h, width: w, height: h, transform: `translate(${Math.cos(ang) * 1500 * (1 - e)}px, ${Math.sin(ang) * 1000 * (1 - e)}px) rotate(${(1 - e) * (rnd(i + 20) - 0.5) * 160}deg)`, zIndex: e < 1 ? 2 : 1 }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}><div style={{ position: 'absolute', left: -c * w, top: -l * h, width: W, height: H }}><Midia src={campos.imagem} a={a} /></div></div>
            <div style={{ position: 'absolute', inset: 0, border: '3px solid #111' }} />
          </div>
        )
      })}
      {brilho > 0 && brilho < 1 ? <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, overflow: 'hidden', zIndex: 3 }}><div style={{ position: 'absolute', top: -200, left: -400 + brilho * (W + 600), width: 220, height: H + 400, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,240,190,0), rgba(255,246,214,0.85), rgba(255,240,190,0))' }} /></div> : null}
      {(campos.falta ?? 3) >= 0 ? <Texto x={X + ((campos.falta ?? 3) % 4 + 0.5) * w} y={Y + (Math.floor((campos.falta ?? 3) / 4) + 0.5) * h} tam={150} o={P(t1, 0.4)} giro={Math.sin(T * 3) * 6} cor="#9a9a9a">?</Texto> : null}
      <Texto x={960} y={1000} tam={92} o={leg} dy={(1 - leg) * 60}>{campos.legenda}</Texto>
    </Pagina>
  )
}
