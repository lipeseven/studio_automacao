import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Caderneta de fiado',
  descricao: 'Página branca: ao lado da arte, uma caderneta anota à mão até três dívidas do espectador; na cobrança, o botão de like e inscrição sobe e empurra a arte para fora, um cursor clica nele, as dívidas são riscadas e a caderneta leva um carimbo. Para um CTA tratado como favor.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    cabecalho: { tipo: 'texto', rotulo: 'Cabeçalho da caderneta', padrao: 'Você me deve' },
    divida1: { tipo: 'texto', rotulo: 'Dívida 1', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Dívida 1 em (s)', padrao: 1 },
    divida2: { tipo: 'texto', rotulo: 'Dívida 2', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Dívida 2 em (s)', padrao: 2.5 },
    divida3: { tipo: 'texto', rotulo: 'Dívida 3', padrao: '' },
    tempo3: { tipo: 'numero', rotulo: 'Dívida 3 em (s)', padrao: 4 },
    botao: { tipo: 'imagem', rotulo: 'Botão (fundo vazado)' },
    tempoTroca: { tipo: 'numero', rotulo: 'Botão empurra a arte em (s)', padrao: 5.6 },
    cobranca: { tipo: 'texto', rotulo: 'Linha da cobrança', padrao: '' },
    tempoCobranca: { tipo: 'numero', rotulo: 'Cobrança em (s)', padrao: 6.4 },
    tempoClique1: { tipo: 'numero', rotulo: 'Clique 1 em (s)', padrao: 7.6 },
    tempoClique2: { tipo: 'numero', rotulo: 'Clique 2 em (s)', padrao: 8.1 },
    carimbo: { tipo: 'texto', rotulo: 'Carimbo', padrao: 'QUITE' },
    tempoCarimbo: { tipo: 'numero', rotulo: 'Carimbo em (s)', padrao: 9.9 },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const BX = 70, BW = 700, BY = 560 // botão: esquerda, largura e centro vertical

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#000'
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const quica = Easing.out(Easing.back(1.4))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.4 })
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const sobe = P(0, 0.5, Easing.out(Easing.back(1.1)))
  const caderno = P(0.12, 0.55, Easing.out(Easing.back(1.1)))
  const troca = P(campos.tempoTroca ?? 5.6, 0.55, Easing.inOut(Easing.cubic))
  const c1 = campos.tempoClique1 ?? 7.6, c2 = campos.tempoClique2 ?? 8.1, tk = campos.tempoCarimbo ?? 9.9
  const aperta = [c1, c2].reduce((s, t) => (T >= t ? s + Math.exp(-(T - t) * 11) : s), 0)
  const bate = P(tk, 0.16, Easing.in(Easing.quad)), eco = T > tk + 0.16 ? Math.exp(-(T - tk - 0.16) * 8) * Math.sin((T - tk) * 60) * 9 : 0
  const cob = P(campos.tempoCobranca ?? 6.4, 0.5, Easing.linear)
  const dividas = [1, 2, 3].map((n) => ({ t: String(campos[`divida${n}`] ?? ''), p: P(Number(campos[`tempo${n}`] ?? 0), 0.55, Easing.linear), n })).filter((d) => d.t)
  // Escrita à mão: letra por letra, sem mexer na posição das que já estão no papel.
  const escreve = (t: string, p: number) => [...t].map((l, i) => <span key={i} style={{ opacity: Math.max(0, Math.min(1, p * (t.length + 2) - i)) }}>{l}</span>)

  const ate1 = P(c1 - 0.45, 0.42, Easing.inOut(Easing.cubic)), ate2 = P(c2 - 0.3, 0.27, Easing.inOut(Easing.cubic)), sai = P(c2 + 0.5, 0.6, Easing.inOut(Easing.cubic))
  const cx = 420 - 280 * ate1 + 290 * ate2 + 40 * sai, cy = 1200 - 620 * ate1 + sai * 660

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 130, top: 190, width: 580, height: 730, transform: `translateY(${(1 - sobe) * 960 - troca * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>

      {campos.botao ? <Img src={staticFile(campos.botao)} style={{ position: 'absolute', left: BX, top: BY - BW / 4, width: BW, height: BW / 2, transform: `translateY(${(1 - troca) * 1000}px) rotate(${-3 + Math.sin(T * 2.2) * 1.2}deg) scale(${1 - aperta * 0.09})` }} /> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {[[c1, BX + 60], [c2, BX + BW / 2]].map(([t, x], k) => {
          const p = P(t, 0.45)
          return p > 0 && p < 1 ? <g key={k} stroke={cor} strokeWidth={9} strokeLinecap="round" opacity={1 - p}>{Array.from({ length: 9 }, (_, i) => { const a = -Math.PI * (0.05 + (i / 8) * 0.9), r = 90 + p * 60, l = 34 + (i % 3) * 14; return <path key={i} d={`M ${x + Math.cos(a) * r} ${BY + Math.sin(a) * r} l ${Math.cos(a) * l} ${Math.sin(a) * l}`} /> })}</g> : null
        })}
        <path d="M 0 0 L 4 116 L 32 90 L 54 138 L 80 126 L 58 80 L 96 76 Z" transform={`translate(${cx} ${cy}) rotate(-6) scale(${1.15 - aperta * 0.14})`} fill="#fff" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
      </svg>

      <div style={{ position: 'absolute', left: 830, top: 190, width: 980, height: 800, transform: `translateX(${(1 - caderno) * 1200}px) translateY(${eco}px) rotate(${1.2 + (1 - caderno) * 8}deg)` }}>
        <svg width={980} height={800} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M 6 10 L 300 3 L 640 9 L 974 4 L 970 300 L 977 560 L 971 794 L 500 789 L 4 796 L 9 400 Z" fill="#FFF7DC" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
          {[250, 370, 490, 640].map((y, i) => <path key={y} d={`M 70 ${y} Q 480 ${y + (i % 2 ? 5 : -4)} 910 ${y + 2}`} fill="none" stroke="#7FA6C9" strokeWidth={4} />)}
          {Array.from({ length: 9 }, (_, i) => <g key={i}><circle cx={90 + i * 100} cy={26} r={12} fill="#fff" stroke={cor} strokeWidth={5} /><path d={`M ${90 + i * 100} 26 C ${76 + i * 100} -34 ${112 + i * 100} -36 ${100 + i * 100} 18`} fill="none" stroke={cor} strokeWidth={7} strokeLinecap="round" /></g>)}
          <path d="M 70 520 Q 400 512 912 522" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(campos.tempoTroca ?? 5.6, 0.5)} fill="none" stroke={cor} strokeWidth={9} strokeLinecap="round" opacity={T >= (campos.tempoTroca ?? 5.6) ? 1 : 0} />
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 54, textAlign: 'center', fontSize: 80, lineHeight: 1.3, fontWeight: 700, color: cor }}>{campos.cabecalho}</div>
        {dividas.map((d, i) => (
          <div key={d.n} style={{ position: 'absolute', left: 80, top: 166 + i * 120, fontSize: 66, lineHeight: 1.3, fontWeight: 700, color: cor, whiteSpace: 'nowrap' }}>
            {escreve(d.t, d.p)}
            <Rasura progresso={P(tk - 0.28 + i * 0.09, 0.25)} cor={cor} semente={d.n * 5 + 2} espessura={9} />
          </div>
        ))}
        <div style={{ position: 'absolute', left: 80, top: 554, fontSize: 66, lineHeight: 1.3, fontWeight: 700, color: cor, whiteSpace: 'nowrap' }}>{escreve(String(campos.cobranca ?? ''), cob)}</div>
        {bate > 0 ? (
          <div style={{ position: 'absolute', left: 250, top: 390, width: 560, textAlign: 'center', boxSizing: 'border-box', padding: '6px 20px', border: `14px solid ${cor}`, borderRadius: 22, background: '#fff', fontSize: 150, lineHeight: 1.3, fontWeight: 700, color: cor, opacity: Math.min(1, bate * 1.6), transform: `rotate(-11deg) scale(${2.3 - 1.3 * bate})` }}>{campos.carimbo ?? 'QUITE'}</div>
        ) : null}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
