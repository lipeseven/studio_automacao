import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { Identidade } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { caminhoDoTraco } from '../_comum/RiscoMao'

// Partes comuns das peças do capítulo 8 (página, quadro, tela cheia, texto e desenhos). Tudo por quadro.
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
export const LUAR = '#BFD9FF', VENENO = '#8E3BD6', OURO = '#FFC23D', NOITE = '#14121C', BRASA = '#F07A14'
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function useCena(fps: number) {
  const frame = useCurrentFrame()
  const T = frame / fps
  // Progresso de 0 a 1 a partir do instante t0; tempo negativo = não acontece.
  const P = (t0: number | undefined, d: number, c: (t: number) => number = solta) =>
    (t0 ?? -1) < 0 ? 0 : c(interpolate(T, [t0 as number, (t0 as number) + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const abalo = (t0: number | undefined, forca = 14, queda = 7) => ((t0 ?? -1) < 0 || T < (t0 as number) ? 0 : Math.sin((T - (t0 as number)) * 62) * forca * Math.exp(-(T - (t0 as number)) * queda))
  return { frame, T, P, abalo }
}
export function useArte(campos: C, frame: number, quadros: number, s = '', focoY = 0.4): Arte {
  const c = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + s]]))
  return enquadre(c, frame, quadros, { zoomAte: 1.1, focoY })
}

export const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Pagina({ campos, identidade, T, children }: { campos: C; identidade: Identidade; T: number; children: React.ReactNode }) {
  const e = campos.esferaEntra ? solta(Math.min(1, T / 0.25)) : 1
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {children}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: identidade.paleta.texto ?? '#111', lineHeight: 1.2, opacity: e }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: e, transform: `scale(${0.7 + 0.3 * e})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}

export const Midia = ({ src, a, filtro }: { src?: string; a: Arte; filtro?: string }) => src ? (
  <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }}>
    <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} />
  </div>
) : null

const SOBRA = 1.03 // folga da tela cheia para o abalo não mostrar a borda
export const Tela = ({ src, a, filtro, dx = 0, dy = 0, children }: { src?: string; a: Arte; filtro?: string; dx?: number; dy?: number; children?: React.ReactNode }) => (
  <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) scale(${SOBRA})` }}><Midia src={src} a={a} filtro={filtro} /></div>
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
export function Quadro({ src, a, x, y, w, h, transform, filtro, o = 1, dentro, origem, redondo }: { src?: string; a: Arte; x: number; y: number; w: number; h: number; transform?: string; filtro?: string; o?: number; dentro?: React.ReactNode; origem?: string; redondo?: boolean }) {
  const borderRadius = redondo ? '50%' : 10
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform, transformOrigin: origem, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius, background: '#111' }}><Midia src={src} a={a} filtro={filtro} />{dentro}</div>
      <div style={{ position: 'absolute', inset: 0, border: `${redondo ? 9 : 4}px solid #111`, borderRadius }} />
    </div>
  )
}

// Texto centrado em (x, y). claro = branco com contorno preto (sobre arte); senão, preto na página.
export function Texto({ x, y, tam, o = 1, dx = 0, dy = 0, giro = 0, esc = 1, claro, children }: { x: number; y: number; tam: number; o?: number; dx?: number; dy?: number; giro?: number; esc?: number; claro?: boolean; children?: React.ReactNode }) {
  if (o <= 0) return null
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(${esc})`, opacity: Math.min(1, o), fontSize: tam, fontWeight: 700, lineHeight: 1.12, textAlign: 'center', whiteSpace: 'pre', color: claro ? '#fff' : '#111', textShadow: claro ? contorno(Math.max(4, tam * 0.06)) : undefined }}>{children}</div>
}

export const Desenho = ({ children }: { children: React.ReactNode }) => <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>
export const Traco = ({ de, ate, q, s = 1, cor = '#111', w = 12 }: { de: Pt; ate: Pt; q: number; s?: number; cor?: string; w?: number }) => q > 0 ? <path d={caminhoDoTraco(de, ate, s, q)} stroke={cor} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null
export const Risca = ({ d, q, cor = '#111', w = 12, o = 1 }: { d: string; q: number; cor?: string; w?: number; o?: number }) => q > 0 ? <path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - q} stroke={cor} strokeWidth={w} opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null
export const Brilho = ({ x, y, r, o, cor = '150,200,255' }: { x: number; y: number; r: number; o: number; cor?: string }) => o > 0 ? <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: Math.min(1, o), mixBlendMode: 'screen', background: `radial-gradient(circle, rgba(245,250,255,1) 0%, rgba(${cor},0.65) 26%, rgba(${cor},0) 70%)` }} /> : null

// Silhueta de pessoa, pés em (x, y), cerca de 200 de altura. linha = contorno claro, para aparecer sobre arte escura.
export function Boneco({ x, y, s = 1, sy, cor = NOITE, pose = 'pe', passo = 0, giro = 0, o = 1, capuz, linha, children }: { x: number; y: number; s?: number; sy?: number; cor?: string; pose?: 'pe' | 'joelho' | 'bracos'; passo?: number; giro?: number; o?: number; capuz?: boolean; linha?: string; children?: React.ReactNode }) {
  const corpo = (c: string, e: number) => (
    <g fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
      {pose === 'joelho' ? <><path d="M -46 0 L -30 -78 Q -4 -112 26 -84 L 30 -36 L 62 -30 L 64 0 Z" strokeWidth={6 + e} /><path d="M 8 -80 L 56 -98" strokeWidth={15 + e} /><circle cx={14} cy={-128} r={25} strokeWidth={e} /></> : <>
        {passo ? <path d={`M 0 -70 L ${passo} 0 M 0 -70 L ${-passo} 0`} strokeWidth={18 + e} /> : null}
        <path d={passo ? 'M -22 -56 L -24 -118 Q 0 -146 24 -118 L 22 -56 Z' : 'M -32 0 L -25 -116 Q 0 -146 25 -116 L 32 0 Z'} strokeWidth={6 + e} />
        <path d={pose === 'bracos' ? 'M -20 -116 L -52 -196 M 20 -116 L 52 -196' : 'M -22 -114 L -40 -62 M 22 -114 L 40 -62'} strokeWidth={14 + e} />
        <circle cy={-172} r={26} strokeWidth={e} />
        {capuz ? <path d="M -36 -138 Q -42 -206 6 -218 Q 44 -204 36 -138 Z" strokeWidth={5 + e} /> : null}
      </>}
    </g>
  )
  return <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s} ${sy ?? Math.abs(s)})`} opacity={o}>{linha ? corpo(linha, 9) : null}{corpo(cor, 0)}{children}</g>
}
// Tocha na mão (dentro de um Boneco em pé).
export const Tocha = ({ T, i = 0, apaga = 0 }: { T: number; i?: number; apaga?: number }) => <g transform="translate(42 -66)"><path d="M 0 34 L 4 -96" stroke="#6B4A2C" strokeWidth={13} strokeLinecap="round" /><Chama x={5} y={-98} s={0.55 * (1 - apaga)} T={T} i={i} /></g>
export function Chama({ x = 0, y = 0, s = 1, T, i = 0 }: { x?: number; y?: number; s?: number; T: number; i?: number }) {
  if (s <= 0) return null
  const h = 150 * (0.86 + 0.14 * Math.sin(T * 14 + i * 2)), v = Math.sin(T * 9 + i) * 16
  return <g transform={`translate(${x} ${y}) scale(${s})`}><path d={`M -44 8 Q -56 ${-h * 0.5} ${v} ${-h} Q 58 ${-h * 0.5} 44 8 Q 0 26 -44 8 Z`} fill={BRASA} /><path d={`M -24 6 Q -30 ${-h * 0.32} ${v * 0.7} ${-h * 0.62} Q 32 ${-h * 0.32} 24 6 Q 0 18 -24 6 Z`} fill="#FFD75A" /></g>
}

// Símbolos, todos centrados em (0, 0) e com cerca de 100 de raio.
export const LUA = 'M 30 -95 A 100 100 0 1 0 30 95 A 105 105 0 0 1 30 -95 Z'
export const Lua = ({ cor = LUAR, w = 9 }: { cor?: string; w?: number }) => <path d={LUA} fill={cor} stroke="#111" strokeWidth={w} strokeLinejoin="round" />
export const Sol = ({ T, cor = OURO }: { T: number; cor?: string }) => (
  <g stroke="#111" strokeWidth={8} strokeLinejoin="round">
    <g transform={`rotate(${T * 14})`}>{Array.from({ length: 11 }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / 11 + rnd(i) * 7})`} d={`M -17 -76 L ${rnd(i + 3) * 8 - 4} ${-116 - rnd(i + 5) * 22} L 18 -75 Z`} fill={cor} />)}</g>
    <circle r={72} fill={cor} />
  </g>
)
export const Estrela = ({ cor = OURO }: { cor?: string }) => <path d="M 0 -46 L 12 -13 L 44 -12 L 19 9 L 28 42 L 0 23 L -28 42 L -19 9 L -44 -12 L -12 -13 Z" fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />

// Armas lunares. O canhão e a pistola apontam para a direita.
export const Canhao = () => (
  <g stroke="#111" strokeWidth={7} strokeLinejoin="round">
    <path d="M -96 -30 Q -120 0 -92 34 L -20 40 L 88 30 L 104 44 L 116 -42 L 102 -32 L -10 -40 Z" fill="#3B2A63" /><path d="M -58 38 L -78 92 L -44 96 L -22 40 Z" fill="#574388" />
    <path d="M -6 -40 Q 20 -76 54 -36 Z" fill="#574388" /><circle cx={-46} cy={0} r={20} fill="#C39BFF" /><path d="M 4 0 L 86 -2" stroke="#C39BFF" strokeWidth={10} strokeLinecap="round" />
  </g>
)
export const Pistola = () => (
  <g stroke="#111" strokeWidth={7} strokeLinejoin="round">
    <path d="M -70 -28 Q 20 -62 108 -20 Q 40 -14 14 14 L -34 18 L -58 88 L -94 78 Z" fill="#7A1830" /><path d="M -40 -40 Q 10 -92 82 -58 Q 26 -56 2 -36 Z" fill="#FF6B7E" /><circle cx={-42} cy={-6} r={13} fill="#FFB6C0" />
  </g>
)
export const Anel = () => (
  <g stroke="#111" strokeWidth={6} strokeLinejoin="round">
    {[0, 90, 180, 270].map((g) => <path key={g} transform={`rotate(${g})`} d="M -30 -58 Q -10 -112 62 -104 Q 26 -84 24 -56 Z" fill="#EAF4FF" />)}
    <path d="M 0 -68 A 68 68 0 1 1 -0.1 -68 Z M 0 -36 A 36 36 0 1 0 0.1 -36 Z" fill="#9FC4E8" fillRule="evenodd" />
  </g>
)
// Cimitarra de pé: a ponta do cabo em (0, 0) e a lâmina, que é uma lua crescente, para cima (cerca de 420).
export const Cimitarra = ({ cor = '#DDE6F2' }: { cor?: string }) => (
  <g>
    <path d="M -14 0 L -10 -92 L 14 -92 L 16 0 Z" fill="#5A3A22" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
    <g transform="translate(-24 -252) scale(1.05 1.68)"><path d={LUA} fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" /></g>
    <path d="M -44 -104 Q 0 -80 46 -106" stroke="#C98A1E" strokeWidth={18} strokeLinecap="round" fill="none" />
  </g>
)
export const X = ({ x, y, r, q, s = 3 }: { x: number; y: number; r: number; q: number; s?: number }) => <><Traco de={[x - r, y - r]} ate={[x + r, y + r * 0.9]} q={Math.min(1, q * 2)} s={s} cor="#D62828" w={20} /><Traco de={[x + r, y - r * 0.9]} ate={[x - r * 0.9, y + r]} q={q * 2 - 1} s={s + 4} cor="#D62828" w={20} /></>
// Onda de som em tela cheia; forca(x) dá a altura em cada ponto (x de 0 a 1).
export function Onda({ y, T, forca }: { y: number; T: number; forca: (x: number) => number }) {
  let d = ''
  for (let i = 0; i <= 192; i++) { const u = i / 192; d += `${i ? 'L' : 'M'} ${i * 10} ${(y + forca(u) * (Math.sin(u * 118 + T * 26) * 0.6 + Math.sin(u * 71 - T * 19) * 0.4)).toFixed(1)} ` }
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#111" strokeWidth={18} /><path d={d} stroke="#fff" strokeWidth={8} /></g>
}
