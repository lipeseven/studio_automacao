import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const cartaz = (n: number) => ({
  [`foto${n}`]: { tipo: 'imagem' as const, rotulo: `Cartaz ${n}: arte`, padrao: '' },
  [`simbolo${n}`]: { tipo: 'opcao' as const, rotulo: `Cartaz ${n}: símbolo sem arte`, opcoes: ['nenhum', 'aureola', 'caixao'], padrao: 'nenhum' },
  [`nome${n}`]: { tipo: 'texto' as const, rotulo: `Cartaz ${n}: nome`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n} em (s)`, padrao: 0 },
  [`nota${n}`]: { tipo: 'texto' as const, rotulo: `Cartaz ${n}: palavra que resume`, padrao: '' },
  [`tempoNota${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: palavra em (s)`, padrao: 0 },
  [`zoomDe${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: zoom inicial`, padrao: 1 },
  [`zoomAte${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: zoom final`, padrao: 1.1 },
  [`focoX${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: foco X`, padrao: 0.5 },
  [`focoY${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: foco Y`, padrao: 0.3 },
  [`focoXAte${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: foco X no fim`, padrao: -1 },
  [`focoYAte${n}`]: { tipo: 'numero' as const, rotulo: `Cartaz ${n}: foco Y no fim`, padrao: -1 },
})

export const meta: MetaDaPeca = {
  nome: 'Bando nos cartazes',
  descricao: 'Arte em tela cheia onde até cinco cartazes de papel são pregados, um por integrante citado; o da vez cresce e ganha uma palavra que o resume. Integrante sem arte recebe um símbolo desenhado (auréola partida ou caixão). Para apresentar um grupo nome a nome.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte do fundo' },
    zoomDe: { tipo: 'numero', rotulo: 'Fundo: zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Fundo: zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Fundo: foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Fundo: foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Fundo: foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Fundo: foco Y no fim', padrao: -1 },
    grupo: { tipo: 'texto', rotulo: 'Nome do grupo', padrao: '' },
    tempoGrupo: { tipo: 'numero', rotulo: 'Nome do grupo em (s)', padrao: 1 },
    ...cartaz(1), ...cartaz(2), ...cartaz(3), ...cartaz(4), ...cartaz(5),
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const W = 320, H = 560, VAO = 30
const GIROS = [-3.5, 2.6, -1.8, 3.4, -2.8]
const VEM: [number, number][] = [[-900, -300], [0, -1100], [200, 1100], [0, -1100], [1000, 200]]

function Simbolo({ tipo, p, T }: { tipo: string; p: number; T: number }) {
  if (tipo === 'aureola') return (
    <g stroke="#111" strokeLinejoin="round" strokeLinecap="round" fill="none">
      <g transform={`translate(${-p * 14} ${Math.sin(T * 2.4) * 5 + p * 10}) rotate(${-p * 12} 100 90)`}><path d="M 132 66 C 70 62 44 84 58 102 C 72 118 112 122 142 118" stroke="#111" strokeWidth={27} /><path d="M 132 66 C 70 62 44 84 58 102 C 72 118 112 122 142 118" stroke="#FFC93C" strokeWidth={14} /></g>
      <g transform={`translate(${p * 16} ${Math.sin(T * 2.4 + 1) * 5 + p * 26}) rotate(${p * 20} 180 90)`}><path d="M 150 66 C 208 66 230 86 216 104 C 206 116 180 120 158 118" stroke="#111" strokeWidth={27} /><path d="M 150 66 C 208 66 230 86 216 104 C 206 116 180 120 158 118" stroke="#FFC93C" strokeWidth={14} /></g>
      <path d="M 92 168 C 176 184 200 272 104 322" strokeWidth={17} />
      <path d={`M 92 168 L ${70 - p * 34} 246 L 104 322`} strokeWidth={5} />
      <g transform={`translate(${-p * 34} 0)`}><path d="M 70 246 L 226 240" strokeWidth={10} /><path d="M 212 220 L 250 239 L 214 260 Z" fill="#7A1F22" strokeWidth={6} /></g>
    </g>
  )
  if (tipo === 'caixao') return (
    <g stroke="#111" strokeLinejoin="round" strokeLinecap="round">
      <path d="M 104 34 L 178 32 L 216 116 L 180 318 L 100 320 L 62 118 Z" fill="#1A1216" strokeWidth={9} />
      <g opacity={p}><ellipse cx={116} cy={128} rx={10} ry={13} fill="#B8E04A" stroke="none" /><ellipse cx={156} cy={128} rx={10} ry={13} fill="#B8E04A" stroke="none" /></g>
      <g transform={`translate(${p * 34} ${p * 10}) rotate(${p * 13 + Math.sin(T * 13) * p * 0.8} 180 318)`}>
        <path d="M 104 34 L 178 32 L 216 116 L 180 318 L 100 320 L 62 118 Z" fill="#6E4630" strokeWidth={9} />
        <path d="M 139 78 L 141 226 M 102 122 L 178 119" fill="none" stroke="#D9A441" strokeWidth={15} />
      </g>
    </g>
  )
  return null
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const quica = Easing.out(Easing.back(1.5))
  const fundo = enquadre(campos, frame, quadros, { zoomAte: 1.15, focoY: 0.5 })
  const cartazes = [1, 2, 3, 4, 5].map((n) => {
    const t = Number(campos[`tempo${n}`] ?? 0)
    const c = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + n]]))
    return { n, t, foto: campos[`foto${n}`] as string, simbolo: campos[`simbolo${n}`] as string, nome: campos[`nome${n}`] as string, nota: campos[`nota${n}`] as string, tn: Number(campos[`tempoNota${n}`] ?? 0), arte: enquadre(c as Parameters<typeof enquadre>[0], frame, quadros, { zoomAte: 1.1, focoY: 0.3 }, Math.round(t * fps)) }
  }).filter((c) => c.nome)
  const x0 = (1920 - cartazes.length * W - (cartazes.length - 1) * VAO) / 2
  const pg = P(campos.tempoGrupo ?? 1, 0.4, quica)

  // Destaque contínuo: sobe quando o cartaz é pregado e desce quando o próximo chega.
  const foco = cartazes.map((c, i) => P(c.t + 0.1, 0.45, Easing.inOut(Easing.cubic)) * (1 - (cartazes[i + 1] ? P(cartazes[i + 1].t, 0.45, Easing.inOut(Easing.cubic)) : 0)))

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: fundo.origem, transform: `scale(${fundo.z})`, transformOrigin: fundo.origem }} />
      {campos.grupo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 34, textAlign: 'center', fontSize: 130, lineHeight: 1.3, fontWeight: 700, color: '#fff', textShadow: contorno(8), opacity: Math.min(1, pg), transform: `translateY(${(1 - pg) * -80}px)` }}>{campos.grupo}</div> : null}
      {cartazes.map((c, i) => {
        if (T < c.t) return null
        const e = P(c.t, 0.36, Easing.out(Easing.cubic)), k = Math.max(0, T - c.t - 0.36)
        // Pregado pelo alto: balança em torno do prego até assentar, e de novo quando o vizinho chega.
        const prox = cartazes[i + 1]
        const bate = prox && T > prox.t + 0.36 ? T - prox.t - 0.36 : 0
        const pendulo = (T > c.t + 0.36 ? Math.exp(-k * 2.4) * Math.sin(k * 11) * 7 : 0) + (bate ? Math.exp(-bate * 3) * Math.sin(bate * 12) * 3.5 : 0) + Math.sin(T * 1.3 + i * 2) * 0.8
        const [vx, vy] = VEM[i], nt = P(c.tn, 0.32, quica)
        return (
          <div key={c.n} style={{ position: 'absolute', left: x0 + i * (W + VAO), top: 300, width: W, height: H, zIndex: Math.round(foco[i] * 10), transformOrigin: '50% 14px', transform: `translate(${(1 - e) * vx}px, ${(1 - e) * vy}px) rotate(${GIROS[i] * (1 - foco[i] * 0.6) + pendulo + (1 - e) * 30}deg) scale(${0.97 + 0.17 * foco[i]})` }}>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <path d="M 4 6 L 84 1 L 170 7 L 316 2 L 313 150 L 319 300 L 312 556 L 210 552 L 120 559 L 3 553 L 7 380 L 1 200 Z" fill="#F3E2B8" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
            </svg>
            <div style={{ position: 'absolute', left: 22, top: 30, width: 276, height: 350, overflow: 'hidden', background: '#D8BF8A' }}>
              {c.foto ? <Img src={staticFile(c.foto)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.arte.origem, transform: `scale(${c.arte.z})`, transformOrigin: c.arte.origem }} /> : <svg width={276} height={350} style={{ position: 'absolute', inset: 0 }}><Simbolo tipo={c.simbolo} p={P(c.tn, 0.5, Easing.inOut(Easing.cubic))} T={T} /></svg>}
            </div>
            <div style={{ position: 'absolute', left: 22, top: 30, width: 276, height: 350, boxSizing: 'border-box', border: '5px solid #111' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: 390, textAlign: 'center', fontSize: 48, lineHeight: 1.35, fontWeight: 700, color: '#111', whiteSpace: 'nowrap' }}>{c.nome}</div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 462, textAlign: 'center', fontSize: 52, lineHeight: 1.35, fontWeight: 700, color: '#fff', textShadow: contorno(5), whiteSpace: 'nowrap', opacity: Math.min(1, nt), transform: `scale(${1.7 - 0.7 * nt}) rotate(${GIROS[i] * -1}deg)` }}>{c.nota}</div>
            <svg width={W} height={60} style={{ position: 'absolute', left: 0, top: -14, overflow: 'visible' }}><circle cx={W / 2} cy={30} r={13} fill="#6B6B73" stroke="#111" strokeWidth={5} /></svg>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
