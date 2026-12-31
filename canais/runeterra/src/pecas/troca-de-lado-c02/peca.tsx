import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.5), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Troca de lado',
  descricao: 'A tela cheia encolhe e vira um cartão num dos dois campos da página, separados por um risco à mão. O primeiro cartão atravessa o risco e vira no caminho, mostrando a versão nova; o segundo faz o trajeto contrário e puxa por uma corda um objeto brilhante do lado que abandonou. Para traições e trocas de time.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' }, esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    ladoA: { tipo: 'texto', rotulo: 'Lado esquerdo', padrao: '' }, ladoB: { tipo: 'texto', rotulo: 'Lado direito', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Cartão 1: antes', padrao: '' }, ...cam('', 'Cartão 1, antes'),
    imagem2: { tipo: 'imagem', rotulo: 'Cartão 1: depois', padrao: '' }, ...cam('2', 'Cartão 1, depois'),
    nome1: { tipo: 'texto', rotulo: 'Nome do cartão 1', padrao: '' }, tempoPassa1: num('Cartão 1 atravessa em (s)', 1.6),
    imagem3: { tipo: 'imagem', rotulo: 'Cartão 2', padrao: '' }, ...cam('3', 'Cartão 2'),
    nome2: { tipo: 'texto', rotulo: 'Nome do cartão 2', padrao: '' }, tempoEntra2: num('Cartão 2 entra em (s)', 2.7), tempoPassa2: num('Cartão 2 atravessa em (s)', 3.6),
    objeto: { tipo: 'texto', rotulo: 'Objeto levado', padrao: '' }, tempoObjeto: num('O objeto é puxado em (s)', 5.6), tempoTextoObjeto: num('Texto do objeto em (s)', 6.2),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const W = 540, H = 304, XA = 500, XB = 1430, Y1 = 292, Y2 = 692

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const sub = (n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + n]])) as CamposEnquadre
  const t1 = campos.tempoPassa1 ?? 1.6, t2 = campos.tempoEntra2 ?? 2.7, t3 = campos.tempoPassa2 ?? 3.6, t4 = campos.tempoObjeto ?? 5.6
  const e1 = enquadre(sub(''), frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const e2 = enquadre(sub('2'), frame, quadros, { zoomAte: 1, focoY: 0.5 }, Math.round(t1 * fps))
  const e3 = enquadre(sub('3'), frame, quadros, { zoomAte: 1, focoY: 0.5 }, Math.round(t2 * fps))

  const enc = P(0, 0.65, suave), m = (a: number, b: number) => a + (b - a) * enc
  const passa = P(t1, 0.75, suave)
  const x1 = XA + (XB - XA) * passa
  const giro = Math.cos(passa * Math.PI) // vira no meio do caminho
  const virou = passa > 0.5
  const w1 = m(1920, W), h1 = m(1080, H)
  const cx1 = m(960, x1), top1 = m(0, Y1) - Math.sin(passa * Math.PI) * 46

  const chega = P(t2, 0.5, Easing.out(Easing.back(1.1))), foge = P(t3, 0.75, suave)
  const x2 = XB + (1 - chega) * 900 + (XA - XB) * foge
  const y2 = Y2 - Math.sin(foge * Math.PI) * 46

  const corda = P(t4 - 0.35, 0.35), puxa = P(t4, 0.95, Easing.inOut(Easing.quad))
  const ox = XB - 60 + (870 - (XB - 60)) * puxa, oy = Y2 + 160 + Math.abs(Math.sin(puxa * Math.PI * 3)) * -34 * (1 - puxa * 0.5)
  const surge = P(t4 - 0.45, 0.4, Easing.out(Easing.back(1.8)))
  const to = P(campos.tempoTextoObjeto ?? 6.2, 0.45)
  const lados = P(0.4, 0.4), risco = P(0.45, 0.6)

  const arte = (src: string, e: { z: number; origem: string }) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
  const moldura = (raio: number, op: number) => <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: raio, opacity: op }} />
  const nome = (t: string, x: number, top: number, o: number) => <div style={{ position: 'absolute', left: x - 300, width: 600, top, textAlign: 'center', fontSize: 62, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: o }}>{t}</div>

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} fill="none" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={caminhoDoTraco([965, 200 + i * 108], [965, 268 + i * 108], i + 4, Math.max(0, Math.min(1, risco * 8 - i)))} stroke={cor} strokeWidth={10} opacity={risco * 8 > i ? 1 : 0} />)}
      </svg>
      {[[campos.ladoA, XA], [campos.ladoB, XB]].map(([t, x]) => <div key={x} style={{ position: 'absolute', left: x - 400, width: 800, top: 168, textAlign: 'center', fontSize: 80, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: lados, transform: `translateY(${(1 - lados) * 40}px)` }}>{t}</div>)}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}

      {/* corda e objeto levado */}
      {corda > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${XA + W / 2 - 6} ${Y2 + 165} Q ${(XA + W / 2 + ox) / 2} ${Y2 + 165 + 70 * (1 - Math.min(1, puxa * 3))} ${ox} ${oy}`} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - corda} stroke={cor} strokeWidth={9} fill="none" />
          <g transform={`translate(${ox} ${oy}) scale(${surge}) rotate(${Math.sin(T * 6) * 6 - puxa * (1 - puxa) * 60})`}>
            <circle r={104 + Math.sin(T * 6) * 7} fill="#FFD25A" opacity={0.28} />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M 0 ${-78 - Math.sin(T * 6 + i) * 5} L 0 -92`} transform={`rotate(${i * 45})`} stroke="#E5A400" strokeWidth={9} />)}
            <path d="M -2 -64 L 40 -30 L 33 30 L 2 66 L -36 28 L -41 -29 Z" fill="#FFD25A" stroke={cor} strokeWidth={8} />
            <path d="M -41 -29 L 2 -12 L 40 -30 M 2 -12 L 2 66" fill="none" stroke={cor} strokeWidth={6} />
            <path d="M -22 -34 L -4 -48" fill="none" stroke="#fff" strokeWidth={8} />
          </g>
        </svg>
      ) : null}
      {campos.objeto ? <div style={{ position: 'absolute', left: XB - 440, width: 880, top: 790, textAlign: 'center', fontSize: 92, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: to, transform: `translateX(${(1 - to) * 120}px)` }}>{campos.objeto}</div> : null}

      {chega > 0 ? (
        <>
          <div style={{ position: 'absolute', left: x2 - W / 2, top: y2, width: W, height: H, transform: `rotate(${Math.sin(foge * Math.PI) * -6}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>{arte(campos.imagem3, e3)}</div>
            {moldura(10, 1)}
          </div>
          {nome(campos.nome2, x2, Y2 + H + 4, Math.min(1, chega))}
        </>
      ) : null}

      {nome(campos.nome1, x1, Y1 + H + 4, P(0.55, 0.35))}
      <div style={{ position: 'absolute', left: cx1 - w1 / 2, top: top1, width: w1, height: h1, transform: `perspective(1600px) rotate(${Math.sin(passa * Math.PI) * 6}deg) scaleX(${Math.max(0.02, Math.abs(giro))})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 * enc, background: '#ddd' }}>{virou ? arte(campos.imagem2, e2) : arte(campos.imagem, e1)}</div>
        {moldura(10 * enc, enc)}
      </div>
    </AbsoluteFill>
  )
}
