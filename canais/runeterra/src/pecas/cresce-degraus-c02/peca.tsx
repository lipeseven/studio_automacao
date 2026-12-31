import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Midia, Pagina, Texto, cam, mix, num, pag, quica, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro que cresce em degraus',
  descricao: 'Página branca: o quadro começa pequeno e cresce um degrau a cada palavra, empurrando a legenda, até tomar a tela com uma palavra enorme.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    temposDegrau: txt('Degraus (s, separados por espaço)', '1.5 1.9 3'), tempoToma: num('Toma a tela em (s)', 3.8),
    legenda: txt('Legenda'), tempoLegenda: num('Legenda em (s)', 1.5), complemento: txt('Continuação da legenda'), tempoComplemento: num('Continuação em (s)', 1.9),
    palavraFinal: txt('Palavra enorme'), tempoFinal: num('Palavra enorme em (s)', 3.85),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.6)
  const ts = tempos(campos.temposDegrau).slice(0, 3), tt = campos.tempoToma ?? 3.8
  const entra = P(0, 0.45, quica), k = P(tt, 0.4, suave)
  const degraus = [200, 230, 170]
  const w0 = 540 + ts.reduce((s, t, i) => s + P(t, 0.38, quica) * degraus[i], 0) + Math.sin(T * 6) * 5
  const w = mix(w0, 1920, k), h = mix(w0 * 0.5625, 1080, k), cy = mix(515, 540, k)
  const l = P(campos.tempoLegenda, 0.35, quica), c = P(campos.tempoComplemento, 0.4, quica), some = P(tt, 0.3), f = P(campos.tempoFinal, 0.45, quica)
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 515 + (w0 * 0.5625) / 2 + 20, textAlign: 'center', whiteSpace: 'pre', fontSize: 104, lineHeight: 1.25, fontWeight: 700, color: '#111', opacity: 1 - some }}>
          <span style={{ display: 'inline-block', opacity: Math.min(1, l), transform: `translateY(${(1 - l) * 60}px)` }}>{campos.legenda}</span>
          <span style={{ display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, c), transform: `scale(${0.6 + c * 0.4})`, transformOrigin: '0 80%' }}>{campos.complemento ? ` ${campos.complemento}` : ''}</span>
        </div>
      </Pagina>
      <div style={{ position: 'absolute', left: 960 - w / 2, top: cy - h / 2, width: w, height: h, transform: `translateY(${(1 - entra) * 900}px) rotate(${(1 - k) * Math.sin(T * 3) * 1.4}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 * (1 - k), background: '#111' }}><Midia src={campos.imagem} a={a} /></div>
        {k < 1 ? <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 * (1 - k), opacity: 1 - k }} /> : null}
      </div>
      <Texto x={960} y={250} tam={250} claro o={f} esc={0.4 + f * 0.6} dx={abalo((campos.tempoFinal ?? 3.85) + 0.2, 10)}>{campos.palavraFinal}</Texto>
    </AbsoluteFill>
  )
}
