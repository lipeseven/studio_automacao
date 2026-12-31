import React from 'react'
import { Sequence, staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Estrela, num, pag, Pagina, pousa, Pt, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Coracao, noArco } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Fofura que desaba',
  descricao: 'Página fofa: um mascote de estrela pula de palavra em palavra ao lado do quadro e solta corações; na virada tudo despenca e um meme em vídeo sobe solto na página com a frase seca. Para isca fofa seguida de alerta.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    palavra1: txt('Palavra 1'), tempo1: num('Palavra 1 entra em (s)', 0.5), palavra2: txt('Palavra 2'), tempo2: num('Palavra 2 entra em (s)', 1.5), palavra3: txt('Palavra 3'), tempo3: num('Palavra 3 entra em (s)', 2.5),
    tempoFofo: num('Corações saltam em (s)', 4), tempoVira: num('Tudo desaba e o meme sobe em (s)', 5),
    video: { tipo: 'video', rotulo: 'Meme em vídeo', padrao: '' }, videoInicio: num('Início no meme (s)', 0),
    frase: txt('Frase da virada'), tempoFrase: num('Frase da virada entra em (s)', 5.4),
  },
}

const LINHA = [360, 570, 780]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = [campos.tempo1 ?? 0.5, campos.tempo2 ?? 1.5, campos.tempo3 ?? 2.5], tf = campos.tempoFofo ?? 4, tv = campos.tempoVira ?? 5
  const f = Math.max(0, T - tv), cai = f * f * 1900
  // Pulos do mascote: do chão para cada palavra e, no fim, para o ombro do quadro.
  const paradas: { t: number; p: Pt }[] = [{ t: -1, p: [690, 960] }, ...ts.map((t, i) => ({ t: t - 0.1, p: [690, LINHA[i]] as Pt })), { t: tf - 0.15, p: [900, 850] }]
  let mascote = paradas[0].p, pulo = 1
  paradas.slice(1).forEach((x, i) => { if (T > x.t) { pulo = P(x.t, 0.45, suave); mascote = noArco(paradas[i].p, x.p, pulo, 170) } })
  const amassa = pulo >= 1 ? Math.abs(Math.sin(T * 6)) : 0.5
  const meme = P(tv, 0.45, pousa), frase = P(campos.tempoFrase ?? tv + 0.4, 0.3, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {f < 1.2 ? <>
        <Quadro src={campos.imagem} a={a} x={800} y={175} w={960} h={760} transform={`translateY(${cai}px) rotate(${f * 16 + Math.sin(T * 2.2) * 0.8}deg)`} />
        {[campos.palavra1, campos.palavra2, campos.palavra3].map((w, i) => { const e = P(ts[i], 0.4, quica); return <Texto key={i} x={390} y={LINHA[i]} tam={92} o={e} esc={0.5 + e * 0.5} giro={[-3, 2, -2][i] - f * 40 * (i % 2 ? 1 : -1)} dy={cai * (1.1 - i * 0.12) + Math.sin(T * 3 + i) * 5}>{w}</Texto> })}
        <Desenho>
          {T > tf ? Array.from({ length: 7 }, (_, i) => { const q = Math.min(1, (T - tf - i * 0.07) / 1.3); return q > 0 && q < 1 ? <g key={i} transform={`translate(${900 + (i - 3) * 95 * q} ${800 - q * (260 + (i % 3) * 130) + cai}) rotate(${(i - 3) * 9}) scale(${Math.sin(Math.min(1, q * 1.6) * Math.PI / 2) * (0.7 + (i % 3) * 0.3)})`} opacity={Math.min(1, (1 - q) * 3)}><Coracao /></g> : null }) : null}
          <g transform={`translate(${mascote[0]} ${mascote[1] + cai * 0.9 - amassa * 16}) rotate(${Math.sin(T * 4) * 7 + f * 300}) scale(${1.55 - amassa * 0.06} ${1.45 + amassa * 0.1})`}>
            <path d="M -40 -4 Q -86 -40 -80 6 Q -66 26 -38 14 Z M 40 -4 Q 86 -40 80 6 Q 66 26 38 14 Z" fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
            <Estrela cor="#FFD84F" />
            <circle cx={-11} cy={-2} r={5} fill="#111" /><circle cx={11} cy={-2} r={5} fill="#111" />
            {f > 0 ? <ellipse cy={13} rx={5} ry={7} fill="#111" /> : <path d="M -7 9 Q 0 17 7 9" fill="none" stroke="#111" strokeWidth={4} strokeLinecap="round" />}
          </g>
        </Desenho>
      </> : null}
      {campos.video ? <Sequence from={Math.round(tv * fps)} layout="none"><div style={{ position: 'absolute', left: 1250, top: 160, width: 495, height: 880, transform: `translateY(${(1 - meme) * 960}px)` }}><Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="contain" style={{ width: '100%', height: '100%' }} /></div></Sequence> : null}
      <Texto x={640} y={590} tam={118} o={frase} dy={(1 - frase) * 50}>{campos.frase}</Texto>
    </Pagina>
  )
}
