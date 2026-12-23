import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { Identidade } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

// Partes comuns das peças do capítulo 6 (página, quadro, tela cheia, texto e desenhos). Tudo por quadro.
export type C = Record<string, any>
type Enq = Parameters<typeof enquadre>[0]
export type Arte = { z: number; origem: string }

export const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
export const txt = (rotulo: string, padrao = '') => ({ tipo: 'texto' as const, rotulo, padrao })
export const img = (rotulo: string) => ({ tipo: 'imagem' as const, rotulo, padrao: '' })
export const cam = (s = '', r = 'Arte') => ({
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
export const OURO = '#FFC23D', ROXO = '#9B4DE0', NOITE = '#14121C'
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x) }

export function useCena(campos: C, quadros: number, fps: number) {
  const frame = useCurrentFrame()
  const T = frame / fps
  // Progresso de 0 a 1 a partir do instante t0; tempo negativo = não acontece.
  const P = (t0: number | undefined, d: number, c: (t: number) => number = solta) =>
    (t0 ?? -1) < 0 ? 0 : c(interpolate(T, [t0 as number, (t0 as number) + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const abalo = (t0: number | undefined, forca = 14, queda = 7) => ((t0 ?? -1) < 0 || T < (t0 as number) ? 0 : Math.sin((T - (t0 as number)) * 62) * forca * Math.exp(-(T - (t0 as number)) * queda))
  return { frame, T, P, abalo }
}
export function useArte(campos: C, frame: number, quadros: number, s = '', focoY = 0.4): Arte {
  const c = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + s]])) as Enq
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

export function Midia({ src, a, filtro, videoInicio = 0, fps = 60 }: { src?: string; a: Arte; filtro?: string; videoInicio?: number; fps?: number }) {
  if (!src) return null
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }}>
      {/^vid\//.test(src)
        ? <Video src={staticFile(src)} muted trimBefore={Math.round(videoInicio * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
        : <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} />}
    </div>
  )
}

// Quadro íntegro: conteúdo recortado dentro, borda desenhada por cima.
export function Quadro({ src, a, x, y, w, h, transform, filtro, o = 1, dentro }: { src?: string; a: Arte; x: number; y: number; w: number; h: number; transform?: string; filtro?: string; o?: number; dentro?: React.ReactNode }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}><Midia src={src} a={a} filtro={filtro} />{dentro}</div>
      <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 }} />
    </div>
  )
}

// Texto centrado em (x, y). claro = branco com contorno preto (sobre arte); senão, preto na página.
export function Texto({ x, y, tam, o = 1, dx = 0, dy = 0, giro = 0, claro, cor = '#111', children }: { x: number; y: number; tam: number; o?: number; dx?: number; dy?: number; giro?: number; claro?: boolean; cor?: string; children: React.ReactNode }) {
  if (o <= 0) return null
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${giro}deg)`, opacity: Math.min(1, o), fontSize: tam, fontWeight: 700, lineHeight: 1.12, textAlign: 'center', whiteSpace: 'pre', color: claro ? '#fff' : cor, textShadow: claro ? contorno(Math.max(4, tam * 0.06)) : undefined }}>{children}</div>
}

export const Desenho = ({ children }: { children: React.ReactNode }) => <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>

// Silhueta de pessoa, pés em (x, y), cerca de 200 de altura.
export function Boneco({ x, y, s = 1, cor = NOITE, pose = 'pe', passo = 0, giro = 0, asas, abre = 1, o = 1, children }: { x: number; y: number; s?: number; cor?: string; pose?: 'pe' | 'joelho' | 'bracos'; passo?: number; giro?: number; asas?: string; abre?: number; o?: number; children?: React.ReactNode }) {
  const asa = 'M 8 -84 C 20 -190 100 -262 196 -232 C 172 -208 184 -194 156 -184 C 164 -160 136 -152 122 -146 C 122 -120 84 -108 14 -78 Z'
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`} opacity={o}>
      {asas ? [1, -1].map((k) => <path key={k} d={asa} transform={`scale(${k * abre} ${0.5 + 0.5 * abre})`} fill={asas} stroke="#111" strokeWidth={6} strokeLinejoin="round" />) : null}
      {pose === 'joelho' ? (
        <g fill={cor} stroke={cor} strokeLinecap="round" strokeLinejoin="round">
          <path d="M -46 0 L -30 -78 Q -4 -112 26 -84 L 30 -36 L 62 -30 L 64 0 Z" strokeWidth={6} />
          <path d="M 8 -80 L 56 -98" strokeWidth={15} /><circle cx={14} cy={-128} r={25} />
        </g>
      ) : (
        <g fill={cor} stroke={cor} strokeLinecap="round" strokeLinejoin="round">
          {passo ? <path d={`M 0 -70 L ${passo} 0 M 0 -70 L ${-passo} 0`} strokeWidth={18} /> : null}
          <path d={passo ? 'M -22 -56 L -24 -118 Q 0 -146 24 -118 L 22 -56 Z' : 'M -32 0 L -25 -116 Q 0 -146 25 -116 L 32 0 Z'} strokeWidth={6} />
          <path d={pose === 'bracos' ? 'M -20 -116 L -52 -196 M 20 -116 L 52 -196' : 'M -22 -114 L -40 -62 M 22 -114 L 40 -62'} strokeWidth={14} />
          <circle cy={-172} r={26} />
        </g>
      )}
      {children}
    </g>
  )
}

// Espada com a guarda em (0, 0) e a lâmina para cima (450). Pode vir partida ao meio, no comprimento.
export function Espada({ parte = 'toda', cor = '#FFE7A8' }: { parte?: 'toda' | 'esq' | 'dir'; cor?: string }) {
  const metade = (k: number) => (
    <g key={k} transform={`scale(${k} 1)`} stroke="#111" strokeWidth={7} strokeLinejoin="round">
      <path d="M 0 22 L 13 22 L 13 118 L 0 124 Z" fill="#5A3A22" />
      <path d="M 0 -8 L 28 -10 L 25 -376 L 0 -450 L 5 -330 L -4 -250 L 5 -160 L -3 -80 Z" fill={cor} />
      <path d="M 0 -14 L 78 -30 L 88 -4 L 66 24 L 0 24 Z" fill="#C98A1E" />
    </g>
  )
  return <>{parte !== 'dir' ? metade(-1) : null}{parte !== 'esq' ? metade(1) : null}</>
}

export function Chama({ x = 0, y = 0, s = 1, T, i = 0, roxa }: { x?: number; y?: number; s?: number; T: number; i?: number; roxa?: boolean }) {
  const h = 150 * (0.86 + 0.14 * Math.sin(T * 14 + i * 2)), v = Math.sin(T * 9 + i) * 16
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -44 8 Q -56 ${-h * 0.5} ${v} ${-h} Q 58 ${-h * 0.5} 44 8 Q 0 26 -44 8 Z`} fill={roxa ? '#6A28B0' : '#F07A14'} />
      <path d={`M -24 6 Q -30 ${-h * 0.32} ${v * 0.7} ${-h * 0.62} Q 32 ${-h * 0.32} 24 6 Q 0 18 -24 6 Z`} fill={roxa ? '#C98BFF' : '#FFD75A'} />
    </g>
  )
}

// Corrente de elos entre dois pontos, com barriga; q revela de 0 a 1.
export function Corrente({ de, ate, q, arco = 60, cor = ROXO }: { de: [number, number]; ate: [number, number]; q: number; arco?: number; cor?: string }) {
  if (q <= 0) return null
  const n = Math.max(2, Math.ceil(Math.hypot(ate[0] - de[0], ate[1] - de[1]) / 42))
  const cx = (de[0] + ate[0]) / 2, cy = (de[1] + ate[1]) / 2 + arco * 2
  const pt = (t: number) => [(1 - t) * (1 - t) * de[0] + 2 * (1 - t) * t * cx + t * t * ate[0], (1 - t) * (1 - t) * de[1] + 2 * (1 - t) * t * cy + t * t * ate[1]]
  return (
    <g fill="none">
      {Array.from({ length: n + 1 }, (_, i) => i / n).filter((t) => t <= q + 0.001).map((t, i) => {
        const [x, y] = pt(t), [u, v] = pt(Math.min(1, t + 0.01)), [m, k] = pt(Math.max(0, t - 0.01))
        const ry = i % 2 ? 6 : 15
        return <g key={i} transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - k, u - m) * 180) / Math.PI})`}><ellipse rx={28} ry={ry} stroke="#111" strokeWidth={19} /><ellipse rx={28} ry={ry} stroke={cor} strokeWidth={10} /></g>
      })}
    </g>
  )
}

const PREDIOS = [[-40, 190, 300], [150, 150, 430], [310, 210, 260], [530, 130, 520], [670, 220, 340], [900, 160, 600], [1070, 230, 310], [1310, 140, 480], [1460, 210, 350], [1680, 150, 540], [1830, 190, 280]]
// Cidade em silhueta no pé da tela; queda(i) de 0 a 1 tomba o prédio i.
export function Cidade({ sobe = 1, cor = NOITE, queda = () => 0, luz = '#FFD98A' }: { sobe?: number; cor?: string; queda?: (i: number) => number; luz?: string }) {
  return (
    <g transform={`translate(0 ${(1 - sobe) * 700})`}>
      {PREDIOS.map(([x, w, h], i) => {
        const q = queda(i)
        return (
          <g key={i} transform={`translate(${x + w / 2} 1090) rotate(${q * (i % 2 ? 62 : -58)}) translate(0 ${q * 90})`}>
            <path d={`M ${-w / 2} 20 L ${-w / 2} ${-h} L 0 ${-h - w * 0.55} L ${w / 2} ${-h} L ${w / 2} 20 Z`} fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
            {[0.3, 0.55, 0.8].map((k, j) => <rect key={k} x={-14 + (j % 2 ? 24 : -24)} y={-h * k} width={24} height={40} rx={10} fill={luz} opacity={0.85 * (1 - q)} />)}
          </g>
        )
      })}
    </g>
  )
}

export const Pena = ({ cor = '#FFF1C4' }: { cor?: string }) => <g><path d="M 0 -70 Q 34 -20 10 60 L 0 84 L -8 58 Q -32 -14 0 -70 Z" fill={cor} stroke="#111" strokeWidth={5} strokeLinejoin="round" /><path d="M 0 -48 L 0 84" stroke="#111" strokeWidth={4} /></g>

export const Brilho = ({ x, y, r, o, cor = '255,214,110' }: { x: number; y: number; r: number; o: number; cor?: string }) => o > 0 ? <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: Math.min(1, o), mixBlendMode: 'screen', background: `radial-gradient(circle, rgba(255,252,232,1) 0%, rgba(${cor},0.65) 26%, rgba(${cor},0) 70%)` }} /> : null

// Rei de coroa, usado no conto da Iluminadora.
export const Coroa = () => <path d="M -34 -194 L -40 -246 L -16 -218 L 0 -256 L 16 -218 L 40 -246 L 34 -194 Z" fill={OURO} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
