import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Chama, contorno, Desenho, img, Midia, num, quica, rnd, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Fogo do alto',
  descricao: 'Línguas de fogo despencam do topo da tela cheia e queimam uma palavra letra por letra até virar cinza. Para purificações e castigos divinos.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), tempoFogo: num('O fogo começa a cair em (s)', 0.7), palavra: txt('Palavra queimada'), tempoPalavra: num('Palavra entra em (s)', 1.6), tempoQueima: num('A palavra queima em (s)', 2.6) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tf = campos.tempoFogo ?? 0.7, tq = campos.tempoQueima ?? 2.6, calor = P(tf, 1.2), letras = [...String(campos.palavra ?? '')], TAM = 210, passo = TAM * 0.66
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translateY(${Math.sin(T * 46) * 4 * calor}px) scale(1.03)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${1 + calor * 0.25})`} />
        <AbsoluteFill style={{ opacity: calor * 0.85, mixBlendMode: 'screen', background: 'linear-gradient(180deg, rgba(255,200,90,0.95) 0%, rgba(255,120,20,0.35) 42%, rgba(255,90,10,0.2) 100%)' }} />
        <Desenho>
          {Array.from({ length: 26 }, (_, i) => {
            const k = (T - tf - rnd(i) * 1.4) / 0.62
            if (k <= 0) return null
            const c = k % 1.9, x = 40 + rnd(i + 40 + Math.floor(k / 1.9) * 7) * 1840
            return c < 1 ? <g key={i} transform={`translate(${x} ${-160 + cai(c) * 1330}) rotate(180)`}><path d={`M -30 0 Q -16 ${-10} 0 ${40} Q 16 -10 30 0 L 0 -${1}  Z`} fill="#FFF2C0" /><g transform="rotate(180)"><Chama T={T} i={i} s={0.9 + rnd(i + 8) * 0.9} /></g></g> : null
          })}
        </Desenho>
        {letras.map((l, i) => {
          const e = P((campos.tempoPalavra ?? 1.6) + i * 0.04, 0.35, quica), t0 = tq + i * 0.09, fogo = P(t0, 0.3), some = P(t0 + 0.35, 0.75), x = 960 + (i - (letras.length - 1) / 2) * passo
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', left: x - 150, top: 650, width: 300, textAlign: 'center', fontSize: TAM, lineHeight: 1.2, fontWeight: 700, color: `rgb(${255 - some * 190}, ${255 - fogo * 90 - some * 110}, ${255 - fogo * 200})`, textShadow: contorno(11), opacity: Math.min(1, e) * (1 - some), transform: `translateY(${(1 - e) * 120 - some * 70}px) rotate(${some * (rnd(i) - 0.5) * 40}deg)` }}>{l}</div>
              {fogo > 0 && some < 1 ? <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><g opacity={1 - some}><Chama T={T} i={i} x={x} y={900} s={fogo * 1.7} /></g></svg> : null}
              {some > 0 ? <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{[0, 1, 2, 3].map((j) => <circle key={j} cx={x + (rnd(i * 4 + j) - 0.5) * (120 + some * 190)} cy={780 - some * (120 + rnd(i + j) * 330)} r={9 - some * 5} fill="#2A2424" opacity={1 - some * 0.7} />)}</svg> : null}
            </React.Fragment>
          )
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
