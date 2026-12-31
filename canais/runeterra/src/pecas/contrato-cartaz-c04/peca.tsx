import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Contrato que vira cartaz de procurado',
  descricao: 'Página branca: ao lado da arte, um contrato cai, ganha a cláusula e é assinado à mão; na virada, o papel gira e o verso é um cartaz de procurado, que leva tiros. Uma estrela de xerife pode se soltar do quadro. Para pactos que se voltam contra quem os propôs.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do personagem' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 0.4 },
    tempoEstrela: { tipo: 'numero', rotulo: 'Estrela cai em (s; -1 = sem estrela)', padrao: 1.4 },
    cabecalho: { tipo: 'texto', rotulo: 'Contrato: cabeçalho', padrao: 'CONTRATO' },
    tempoContrato: { tipo: 'numero', rotulo: 'Contrato cai em (s)', padrao: 2.1 },
    clausula: { tipo: 'texto', rotulo: 'Contrato: cláusula', padrao: '' },
    tempoClausula: { tipo: 'numero', rotulo: 'Cláusula em (s)', padrao: 3.6 },
    tempoAssina: { tipo: 'numero', rotulo: 'Assinatura em (s)', padrao: 3 },
    tempoVira: { tipo: 'numero', rotulo: 'Papel vira em (s)', padrao: 4.8 },
    cabecalho2: { tipo: 'texto', rotulo: 'Cartaz: cabeçalho', padrao: 'PROCURA-SE' },
    procurado: { tipo: 'texto', rotulo: 'Cartaz: quem', padrao: '' },
    temposTiros: { tipo: 'texto', rotulo: 'Tiros em (s, separados por espaço)', padrao: '' },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const FUROS: [number, number][] = [[205, 330], [560, 400], [385, 545], [610, 250]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#000'
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const quica = Easing.out(Easing.back(1.5))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.4 })
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const entra = P(0, 0.45, Easing.out(Easing.back(1.1)))
  const pn = P(campos.tempoNome ?? 0.4, 0.35, quica)
  const te = campos.tempoEstrela ?? -1
  const solta = te >= 0 ? Math.max(0, T - te) : 0
  const tc = campos.tempoContrato ?? 2.1
  const cai = P(tc, 0.6, Easing.out(Easing.back(1.1)))
  const cl = P(campos.tempoClausula ?? 3.6, 0.35, quica)
  const ass = P(campos.tempoAssina ?? 3, 0.8, Easing.inOut(Easing.quad))
  const vira = P(campos.tempoVira ?? 4.8, 0.5, Easing.inOut(Easing.cubic))
  const verso = vira > 0.5
  const tiros = String(campos.temposTiros ?? '').split(/\s+/).filter(Boolean).map(Number)
  const soco = tiros.reduce((s, t) => (T >= t ? s + Math.exp(-(T - t) * 9) : s), 0)
  const W = 770, H = 780

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 170, top: 165, width: 740, height: 730, transform: `translateX(${(1 - entra) * -1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
        {te >= 0 ? (
          <svg width={740} height={730} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <g transform={`translate(${632 + solta * 90} ${612 + 1700 * solta * solta - 260 * solta}) rotate(${-8 + solta * 300 + Math.sin(T * 9) * 2})`} stroke={cor} strokeWidth={7} strokeLinejoin="round">
              <path d="M 0 -84 L 21 -30 L 79 -27 L 35 10 L 50 68 L 1 36 L -48 69 L -34 11 L -80 -25 L -21 -29 Z" fill="#E5B13A" />
              {[[0, -86], [81, -27], [51, 70], [-49, 71], [-82, -25]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill="#E5B13A" />)}
              <circle r={22} fill="#C98F22" strokeWidth={5} />
            </g>
          </svg>
        ) : null}
      </div>
      <div style={{ position: 'absolute', left: 170, width: 740, top: 905, textAlign: 'center', fontSize: 80, lineHeight: 1.3, fontWeight: 700, color: cor, opacity: Math.min(1, pn), transform: `translateY(${(1 - pn) * 50}px)` }}>{campos.nome}</div>

      <div style={{ position: 'absolute', left: 1000, top: 190, width: W, height: H, opacity: T >= tc ? 1 : 0, transform: `translateY(${(1 - cai) * -1100}px) rotate(${2.5 - vira * 5 + (1 - cai) * 14 + soco * 2.2}deg) scale(${1 - soco * 0.03}) scaleX(${Math.max(0.02, Math.abs(1 - 2 * vira))})` }}>
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M 8 12 L 190 4 L 402 11 L 600 3 L 764 10 L 760 250 L 768 470 L 758 772 L 520 768 L 300 777 L 6 770 L 12 520 L 3 280 Z" fill="#F3E2B8" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
          {!verso ? (
            <g fill="none" stroke={cor} strokeLinecap="round">
              {[190, 240, 290].map((y, i) => <path key={y} d={`M 90 ${y} q 40 -14 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 ${i === 2 ? '' : 't 80 0'}`} strokeWidth={5} opacity={0.45} />)}
              <path d="M 110 690 L 660 686" strokeWidth={5} />
              <path d="M 170 664 C 200 560 250 560 226 640 C 214 690 268 650 292 616 C 306 596 316 664 340 646 C 372 620 372 596 392 642 C 412 676 440 606 462 622 C 486 640 494 668 604 590" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ass} strokeWidth={11} opacity={ass > 0 ? 1 : 0} />
            </g>
          ) : (
            <g stroke={cor} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
              <path d="M 292 330 C 220 300 204 222 244 172 C 254 226 290 250 338 262 Z M 478 330 C 550 300 566 222 526 172 C 516 226 480 250 432 262 Z" fill="#7A1F22" />
              <path d="M 385 236 C 480 234 520 312 504 402 C 492 480 440 532 384 532 C 326 532 276 478 266 400 C 254 310 296 238 385 236 Z" fill="#2A1D22" />
              <path d="M 306 356 L 364 384 L 312 398 Z M 464 354 L 406 384 L 458 398 Z" fill="#FFB53A" strokeWidth={4} />
              <path d="M 318 452 L 342 440 L 364 460 L 386 440 L 408 460 L 430 440 L 454 452" fill="none" stroke="#FFB53A" strokeWidth={8} />
            </g>
          )}
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 36, textAlign: 'center', fontSize: 98, lineHeight: 1.3, fontWeight: 700, color: cor }}>{verso ? campos.cabecalho2 ?? 'PROCURA-SE' : campos.cabecalho ?? 'CONTRATO'}</div>
        {!verso ? <div style={{ position: 'absolute', left: 50, right: 50, top: 345, textAlign: 'center', fontSize: 82, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: Math.min(1, cl), transform: `translateY(${(1 - cl) * 40}px)` }}>{campos.clausula}</div>
          : <div style={{ position: 'absolute', left: 30, right: 30, top: 590, textAlign: 'center', fontSize: 84, lineHeight: 1.3, fontWeight: 700, color: cor }}>{campos.procurado}</div>}
        {verso ? (
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {tiros.map((t, i) => {
              if (T < t) return null
              const [x, y] = FUROS[i % FUROS.length], c = interpolate(T, [t, t + 0.16], [1, 0], lim)
              return (
                <g key={i} transform={`translate(${x} ${y}) rotate(${i * 50})`}>
                  <path d="M 0 -34 L 9 -14 L 32 -18 L 16 2 L 34 20 L 9 16 L 0 36 L -9 15 L -33 18 L -15 0 L -31 -18 L -9 -13 Z" fill="#fff" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
                  <circle r={90 * c} fill="#FFC93C" opacity={c} />
                </g>
              )
            })}
          </svg>
        ) : null}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
