import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { Identidade } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { caminhoDoTraco } from '../_comum/RiscoMao'

// Partes comuns das peças do capítulo 9 (página, quadro, tela cheia, texto e desenhos). Tudo por quadro.
export type C = Record<string, any>
export type Arte = { z: number; origem: string }
export type Pt = [number, number]

export const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
export const txt = (rotulo: string, padrao = '') => ({ tipo: 'texto' as const, rotulo, padrao })
export const cam = (s = '', r = 'Arte') => ({
  [`imagem${s}`]: { tipo: 'imagem' as const, rotulo: r, padrao: '' },
  [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.1),
  [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.4),
  [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1),
})
export const pag = {
  titulo: txt('Título do capítulo'), esfera: txt('Esfera do capítulo (arquivo em public/)'),
  esferaEntra: { tipo: 'booleano' as const, rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
}

export const solta = Easing.out(Easing.cubic)
export const quica = Easing.out(Easing.back(1.4))
export const pousa = Easing.bezier(0.16, 1, 0.3, 1)
export const suave = Easing.inOut(Easing.cubic)
export const cai = Easing.in(Easing.quad)
export const OURO = '#FFC23D', LUAR = '#BFD9FF', NOITE = '#14121C', AZUL = '#1B1F4B', VERMELHO = '#D62828'
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function useCena(fps: number) {
  const frame = useCurrentFrame()
  const T = frame / fps
  // Progresso de 0 a 1 a partir do instante t0.
  const P = (t0: number, d: number, c: (t: number) => number = solta) => c(interpolate(T, [t0, t0 + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  // Tremor que nasce no instante t0 e morre sozinho.
  const abalo = (t0: number, forca = 14, queda = 7) => (T < t0 ? 0 : Math.sin((T - t0) * 62) * forca * Math.exp(-(T - t0) * queda))
  // Vai e volta (0, 1, 0), com o pico no instante t0.
  const golpe = (t0: number, antes = 0.14, depois = 0.36) => (T <= t0 ? cai(Math.max(0, 1 - (t0 - T) / antes)) : 1 - suave(Math.min(1, (T - t0) / depois)))
  return { frame, T, P, abalo, golpe }
}
export function useArte(campos: C, frame: number, quadros: number, s = '', focoY = 0.4): Arte {
  const c = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + s]]))
  return enquadre(c, frame, quadros, { zoomAte: 1.1, focoY })
}

export const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

// some = 0 a 1: esfera e título se apagam (quando a arte vai tomar a tela).
export function Pagina({ campos, identidade, T, some = 0, children }: { campos: C; identidade: Identidade; T: number; some?: number; children: React.ReactNode }) {
  const e = (campos.esferaEntra ? solta(Math.min(1, T / 0.25)) : 1) * (1 - some)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {children}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: identidade.paleta.texto ?? '#111', lineHeight: 1.2, opacity: e }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: e, transform: `scale(${0.7 + 0.3 * e})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}

type DaMidia = { src?: string; a: Arte; filtro?: string; videoInicio?: number; fps?: number; recorte?: boolean }
// recorte = arte recortada sobre preto: o preto some e aparece o fundo do quadro.
export function Midia({ src, a, filtro, videoInicio = 0, fps = 60, recorte }: DaMidia) {
  if (!src) return null
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro, mixBlendMode: recorte ? 'lighten' : undefined }}>
      {/^vid\//.test(src)
        ? <Video src={staticFile(src)} muted trimBefore={Math.round(videoInicio * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
        : <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} />}
    </div>
  )
}

const SOBRA = 1.03 // folga da tela cheia para o abalo não mostrar a borda
export const Tela = ({ dx = 0, dy = 0, children, ...m }: DaMidia & { dx?: number; dy?: number; children?: React.ReactNode }) => (
  <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) scale(${SOBRA})` }}><Midia {...m} /></div>
    {children}
  </AbsoluteFill>
)
// Onde um ponto da arte (frações da arte inteira) está na tela cheia agora. ar = largura/altura da arte.
export function naTela(a: Arte, ar: number) {
  const [fx, fy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const dw = Math.max(1920, 1080 * ar), dh = dw / ar
  return (u: number, v: number): Pt => {
    const x = (1920 - dw) * fx + u * dw, y = (1080 - dh) * fy + v * dh
    return [960 + (fx * 1920 + (x - fx * 1920) * a.z - 960) * SOBRA, 540 + (fy * 1080 + (y - fy * 1080) * a.z - 540) * SOBRA]
  }
}

// Quadro íntegro: conteúdo recortado dentro, borda desenhada por cima.
export function Quadro({ x, y, w, h, transform, o = 1, dentro, origem, redondo, raio = 10, borda = 1, ...m }: DaMidia & { x: number; y: number; w: number; h: number; transform?: string; o?: number; dentro?: React.ReactNode; origem?: string; redondo?: boolean; raio?: number; borda?: number }) {
  const borderRadius = redondo ? '50%' : raio
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform, transformOrigin: origem, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', borderRadius, background: m.recorte ? 'radial-gradient(circle at 45% 30%, #5663C8 0%, #2B3080 45%, #1B1F4B 100%)' : '#111' }}><Midia {...m} />{dentro}</div>
      <div style={{ position: 'absolute', inset: 0, border: `${redondo ? 9 : 4}px solid #111`, borderRadius, opacity: borda }} />
    </div>
  )
}

// Texto centrado em (x, y). claro = com contorno preto (sobre arte); senão, preto na página.
export function Texto({ x, y, tam, o = 1, dx = 0, dy = 0, giro = 0, esc = 1, claro, cor, children }: { x: number; y: number; tam: number; o?: number; dx?: number; dy?: number; giro?: number; esc?: number; claro?: boolean; cor?: string; children?: React.ReactNode }) {
  if (o <= 0) return null
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(${esc})`, opacity: Math.min(1, o), fontSize: tam, fontWeight: 700, lineHeight: 1.12, textAlign: 'center', whiteSpace: 'pre', color: cor ?? (claro ? '#fff' : '#111'), textShadow: claro ? contorno(Math.max(4, tam * 0.06)) : undefined }}>{children}</div>
}

export const Desenho = ({ children }: { children: React.ReactNode }) => <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>
export const Traco = ({ de, ate, q, s = 1, cor = '#111', w = 12 }: { de: Pt; ate: Pt; q: number; s?: number; cor?: string; w?: number }) => q > 0 ? <path d={caminhoDoTraco(de, ate, s, q)} stroke={cor} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null
export const Risca = ({ d, q, cor = '#111', w = 12, o = 1 }: { d: string; q: number; cor?: string; w?: number; o?: number }) => q > 0 ? <path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - q} stroke={cor} strokeWidth={w} opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null
export const Brilho = ({ x, y, r, o, cor = '255,214,110' }: { x: number; y: number; r: number; o: number; cor?: string }) => o > 0 ? <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: Math.min(1, o), mixBlendMode: 'screen', background: `radial-gradient(circle, rgba(255,252,232,1) 0%, rgba(${cor},0.65) 26%, rgba(${cor},0) 70%)` }} /> : null

// Silhueta de pessoa, pés em (x, y), cerca de 200 de altura. linha = contorno claro, para aparecer sobre arte escura.
export function Boneco({ x, y, s = 1, cor = NOITE, pose = 'pe', giro = 0, o = 1, capuz, linha, children }: { x: number; y: number; s?: number; cor?: string; pose?: 'pe' | 'bracos'; giro?: number; o?: number; capuz?: boolean; linha?: string; children?: React.ReactNode }) {
  const corpo = (c: string, e: number) => (
    <g fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
      <path d="M -32 0 L -25 -116 Q 0 -146 25 -116 L 32 0 Z" strokeWidth={6 + e} />
      <path d={pose === 'bracos' ? 'M -20 -116 L -52 -196 M 20 -116 L 52 -196' : 'M -22 -114 L -40 -62 M 22 -114 L 40 -62'} strokeWidth={14 + e} />
      <circle cy={-172} r={26} strokeWidth={e} />
      {capuz ? <path d="M -36 -138 Q -42 -206 6 -218 Q 44 -204 36 -138 Z" strokeWidth={5 + e} /> : null}
    </g>
  )
  return <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`} opacity={o}>{linha ? corpo(linha, 9) : null}{corpo(cor, 0)}{children}</g>
}

// Símbolos, centrados em (0, 0) e com cerca de 100 de raio.
export const Sol = ({ T, cor = OURO }: { T: number; cor?: string }) => (
  <g stroke="#111" strokeWidth={8} strokeLinejoin="round">
    <g transform={`rotate(${T * 14})`}>{Array.from({ length: 11 }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / 11 + rnd(i) * 7})`} d={`M -17 -76 L ${rnd(i + 3) * 8 - 4} ${-116 - rnd(i + 5) * 22} L 18 -75 Z`} fill={cor} />)}</g>
    <circle r={72} fill={cor} />
  </g>
)
export const Estrela = ({ cor = OURO }: { cor?: string }) => <path d="M 0 -46 L 12 -13 L 44 -12 L 19 9 L 28 42 L 0 23 L -28 42 L -19 9 L -44 -12 L -12 -13 Z" fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
// Coroa apoiada em (0, 0), 270 de largura e 130 de altura.
export const Coroa = () => (
  <g stroke="#111" strokeWidth={8} strokeLinejoin="round">
    <path d="M -120 0 L -136 -104 L -72 -52 L 0 -132 L 72 -52 L 136 -104 L 120 0 Q 0 26 -120 0 Z" fill={OURO} />
    <circle cx={-66} cy={-14} r={11} fill="#5BC8FF" /><circle cy={-10} r={14} fill="#5BC8FF" /><circle cx={66} cy={-14} r={11} fill="#5BC8FF" />
  </g>
)
// Frente da coleira: uma faixa grossa de ouro com rebites e argola, 380 de largura.
export const Coleira = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M -190 -16 Q 0 108 190 -16" stroke="#111" strokeWidth={72} /><path d="M -190 -16 Q 0 108 190 -16" stroke={OURO} strokeWidth={54} /><path d="M -186 -28 Q 0 92 186 -28" stroke="#FFF0B5" strokeWidth={8} />
    {[-140, -76, 76, 140].map((x) => <circle key={x} cx={x} cy={46 - (x * x) / 620} r={11} fill="#8A5A0C" stroke="#111" strokeWidth={5} />)}
    <circle cy={104} r={30} stroke="#111" strokeWidth={24} /><circle cy={104} r={30} stroke={OURO} strokeWidth={11} />
  </g>
)
export const Elmo = () => (
  <g stroke="#111" strokeWidth={9} strokeLinejoin="round">
    <path d="M -80 -50 Q -60 -170 60 -160 Q 130 -140 140 -40 Q 110 -96 40 -104 Q -30 -112 -80 -50 Z" fill="#8C1F1F" />
    <path d="M -84 96 Q -104 -20 -70 -66 Q -30 -112 30 -100 Q 92 -82 90 0 L 84 96 L 44 110 L 30 20 L 62 8 L 58 -14 L -10 -14 L -14 8 L 14 20 L 4 110 Z" fill="#C98A1E" />
  </g>
)
export const Lanca = ({ cor = OURO }: { cor?: string }) => <g strokeLinecap="round" strokeLinejoin="round"><path d="M 0 80 L 0 -210" stroke="#111" strokeWidth={17} /><path d="M 0 80 L 0 -210" stroke="#7A5230" strokeWidth={8} /><path d="M -20 -200 L 0 -282 L 20 -200 L 0 -184 Z" fill={cor} stroke="#111" strokeWidth={6} /></g>
// Uma Pantheon: silhueta com elmo e lança.
export const Guerreira = ({ x, y, s, giro = 0, lanca = 0, linha }: { x: number; y: number; s: number; giro?: number; lanca?: number; linha?: string }) => (
  <Boneco x={x} y={y} s={s} giro={giro} linha={linha} cor="#3A2616">
    <path d="M -30 -4 L -22 -70 L 22 -70 L 30 -4 Z" fill="#8C1F1F" /><g transform="translate(-4 -176) scale(0.36)"><Elmo /></g>
    <g transform={`translate(44 -70) rotate(${lanca})`}><Lanca /></g>
  </Boneco>
)

// Corrente de elos entre dois pontos, com barriga; q revela de 0 a 1.
export function Corrente({ de, ate, q, arco = 0, cor = '#B9BECB' }: { de: Pt; ate: Pt; q: number; arco?: number; cor?: string }) {
  if (q <= 0) return null
  const n = Math.max(2, Math.ceil(Math.hypot(ate[0] - de[0], ate[1] - de[1]) / 42))
  const cx = (de[0] + ate[0]) / 2, cy = (de[1] + ate[1]) / 2 + arco * 2
  const pt = (t: number) => [(1 - t) * (1 - t) * de[0] + 2 * (1 - t) * t * cx + t * t * ate[0], (1 - t) * (1 - t) * de[1] + 2 * (1 - t) * t * cy + t * t * ate[1]]
  return (
    <g fill="none">
      {Array.from({ length: n + 1 }, (_, i) => i / n).filter((t) => t <= q + 0.001).map((t, i) => {
        const [x, y] = pt(t), [u, v] = pt(Math.min(1, t + 0.01)), [m, k] = pt(Math.max(0, t - 0.01)), ry = i % 2 ? 6 : 15
        return <g key={i} transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - k, u - m) * 180) / Math.PI})`}><ellipse rx={28} ry={ry} stroke="#111" strokeWidth={19} /><ellipse rx={28} ry={ry} stroke={cor} strokeWidth={10} /></g>
      })}
    </g>
  )
}
