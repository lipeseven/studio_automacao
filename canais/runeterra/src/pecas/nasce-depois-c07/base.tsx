import React from 'react'
import { AbsoluteFill } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { Rasura } from '../_comum/Rasura'
import { cam, contorno, img, Midia, NOITE, ROXO } from '../poder-dividido-c06/base'
import type { Arte } from '../poder-dividido-c06/base'

// Partes comuns das peças do capítulo 7 que ficaram na biblioteca (a peça única foi para o arquivo, com a base completa).
// O que é igual ao capítulo 6 vem de lá; o que está aqui embaixo é a versão do capítulo 7 e vale no lugar da outra.
export * from '../poder-dividido-c06/base'
export type Pt = [number, number]

export const arte = { imagem: img('Arte'), ...cam() }
export const FERRO = '#9AA0AC', PAPEL = '#F4EAD2', VIOLETA = '170,80,255'
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Tela cheia. O que vem em "preso" acompanha o zoom da arte (fica grudado no ponto dela).
export function Tela({ src, a, filtro, dx = 0, dy = 0, preso, children, videoInicio, fps }: { src?: string; a: Arte; filtro?: string; dx?: number; dy?: number; preso?: React.ReactNode; children?: React.ReactNode; videoInicio?: number; fps?: number }) {
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) scale(1.03)` }}>
        <Midia src={src} a={a} filtro={filtro} videoInicio={videoInicio} fps={fps} />
        {preso ? <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>{preso}</div> : null}
      </div>
      {children}
    </AbsoluteFill>
  )
}

// Quadro íntegro: conteúdo recortado dentro, borda desenhada por cima.
export function Quadro({ src, a, x, y, w, h, transform, filtro, o = 1, dentro, recorte, origem }: { src?: string; a: Arte; x: number; y: number; w: number; h: number; transform?: string; filtro?: string; o?: number; dentro?: React.ReactNode; recorte?: string; origem?: string }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform, transformOrigin: origem, opacity: o, clipPath: recorte }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}><Midia src={src} a={a} filtro={filtro} />{dentro}</div>
      <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 }} />
    </div>
  )
}

// Texto centrado em (x, y). claro = branco com contorno preto (sobre arte); senão, preto na página.
export function Texto({ x, y, tam, o = 1, dx = 0, dy = 0, giro = 0, esc = 1, claro, cor = '#111', children }: { x: number; y: number; tam: number; o?: number; dx?: number; dy?: number; giro?: number; esc?: number; claro?: boolean; cor?: string; children?: React.ReactNode }) {
  if (o <= 0) return null
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(${esc})`, opacity: Math.min(1, o), fontSize: tam, fontWeight: 700, lineHeight: 1.12, textAlign: 'center', whiteSpace: 'pre', color: claro ? '#fff' : cor, textShadow: claro ? contorno(Math.max(4, tam * 0.06)) : undefined }}>{children}</div>
}

// Palavra com risco à mão por cima (dentro de um Texto).
export const Riscado = ({ q, semente = 1, cor = '#D62828', children }: { q: number; semente?: number; cor?: string; children?: React.ReactNode }) => <span style={{ position: 'relative', display: 'inline-block' }}>{children}<Rasura progresso={q} cor={cor} semente={semente} espessura={15} /></span>

// Citação sobre tarja escura: cada palavra aparece na fala e as de destaque ficam vermelhas ao serem ditas.
export function Citacao({ frase = '', tempos = '', destaques = '', T, x, y, w, tam, cor, o = 1 }: { frase?: string; tempos?: string; destaques?: string; T: number; x: number; y: number; w: number; tam: number; cor: string; o?: number }) {
  const ts = tempos.split(/\s+/).filter(Boolean).map(Number), limpa = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, ''), ds = destaques.split(/[\s,]+/).map(limpa).filter(Boolean)
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y, width: w, boxSizing: 'border-box', transform: 'translateY(-50%)', padding: '26px 40px 32px', background: 'rgba(10,8,18,0.8)', borderRadius: 12, textAlign: 'center', fontSize: tam, fontWeight: 700, lineHeight: 1.25, color: '#fff', textShadow: contorno(4), opacity: o }}>
      {frase.split(' ').map((p, i) => { const q = Math.min(1, Math.max(0, (T - (ts[i] ?? 0)) / 0.16)); return <React.Fragment key={i}><span style={{ opacity: q, color: ds.includes(limpa(p)) && q > 0 ? cor : '#fff' }}>{p}</span>{' '}</React.Fragment> })}
    </div>
  )
}

export const Traco = ({ de, ate, q, s = 1, cor = '#111', w = 12 }: { de: Pt; ate: Pt; q: number; s?: number; cor?: string; w?: number }) => q > 0 ? <path d={caminhoDoTraco(de, ate, s, q)} stroke={cor} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null
// Caminho livre revelado de 0 a 1.
export const Risca = ({ d, q, cor = '#111', w = 12 }: { d: string; q: number; cor?: string; w?: number }) => q > 0 ? <path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - q} stroke={cor} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null

const ASA = 'M 8 -84 C 20 -190 100 -262 196 -232 C 172 -208 184 -194 156 -184 C 164 -160 136 -152 122 -146 C 122 -120 84 -108 14 -78 Z'
// Silhueta de pessoa, pés em (x, y), cerca de 200 de altura.
export function Boneco({ x, y, s = 1, cor = NOITE, pose = 'pe', passo = 0, giro = 0, asas, abre = 1, o = 1, capuz, children }: { x: number; y: number; s?: number; cor?: string; pose?: 'pe' | 'joelho' | 'bracos'; passo?: number; giro?: number; asas?: string; abre?: number; o?: number; capuz?: boolean; children?: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`} opacity={o}>
      {asas ? [1, -1].map((k) => <path key={k} d={ASA} transform={`scale(${k * abre} ${0.5 + 0.5 * abre})`} fill={asas} stroke="#111" strokeWidth={6} strokeLinejoin="round" />) : null}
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
          {capuz ? <path d="M -36 -138 Q -42 -206 6 -218 Q 44 -204 36 -138 Z" strokeWidth={5} /> : null}
        </g>
      )}
      {children}
    </g>
  )
}

export function Chama({ x = 0, y = 0, s = 1, T, i = 0, roxa }: { x?: number; y?: number; s?: number; T: number; i?: number; roxa?: boolean }) {
  if (s <= 0) return null
  const h = 150 * (0.86 + 0.14 * Math.sin(T * 14 + i * 2)), v = Math.sin(T * 9 + i) * 16
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -44 8 Q -56 ${-h * 0.5} ${v} ${-h} Q 58 ${-h * 0.5} 44 8 Q 0 26 -44 8 Z`} fill={roxa ? '#6A28B0' : '#F07A14'} />
      <path d={`M -24 6 Q -30 ${-h * 0.32} ${v * 0.7} ${-h * 0.62} Q 32 ${-h * 0.32} 24 6 Q 0 18 -24 6 Z`} fill={roxa ? '#C98BFF' : '#FFD75A'} />
    </g>
  )
}

// Corrente de elos entre dois pontos, com barriga; q revela de 0 a 1.
export function Corrente({ de, ate, q, arco = 60, cor = ROXO, s = 1 }: { de: Pt; ate: Pt; q: number; arco?: number; cor?: string; s?: number }) {
  if (q <= 0) return null
  const n = Math.max(2, Math.ceil(Math.hypot(ate[0] - de[0], ate[1] - de[1]) / (42 * s)))
  const cx = (de[0] + ate[0]) / 2, cy = (de[1] + ate[1]) / 2 + arco * 2
  const pt = (t: number) => [(1 - t) * (1 - t) * de[0] + 2 * (1 - t) * t * cx + t * t * ate[0], (1 - t) * (1 - t) * de[1] + 2 * (1 - t) * t * cy + t * t * ate[1]]
  return (
    <g fill="none">
      {Array.from({ length: n + 1 }, (_, i) => i / n).filter((t) => t <= q + 0.001).map((t, i) => {
        const [x, y] = pt(t), [u, v] = pt(Math.min(1, t + 0.01)), [m, k] = pt(Math.max(0, t - 0.01))
        const ry = i % 2 ? 6 : 15
        return <g key={i} transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - k, u - m) * 180) / Math.PI}) scale(${s})`}><ellipse rx={28} ry={ry} stroke="#111" strokeWidth={19} /><ellipse rx={28} ry={ry} stroke={cor} strokeWidth={10} /></g>
      })}
    </g>
  )
}

const PREDIOS = [[-40, 190, 300], [150, 150, 430], [310, 210, 260], [530, 130, 520], [670, 220, 340], [900, 160, 600], [1070, 230, 310], [1310, 140, 480], [1460, 210, 350], [1680, 150, 540], [1830, 190, 280]]
// Cidade em silhueta no pé da tela; alt encolhe a altura; acesa(i) de 0 a 1 acende as janelas do prédio i.
export const Cidade = ({ sobe = 1, cor = NOITE, alt = 1, acesa = () => 1, luz = '#FFD98A' }: { sobe?: number; cor?: string; alt?: number; acesa?: (i: number) => number; luz?: string }) => (
  <g transform={`translate(0 ${(1 - sobe) * 700})`}>
    {PREDIOS.map(([x, w, h0], i) => {
      const h = h0 * alt
      return (
        <g key={i} transform={`translate(${x + w / 2} 1090)`}>
          <path d={`M ${-w / 2} 20 L ${-w / 2} ${-h} L 0 ${-h - w * 0.55} L ${w / 2} ${-h} L ${w / 2} 20 Z`} fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
          {(alt < 0.7 ? [0.55] : [0.3, 0.55, 0.8]).map((k, j) => <rect key={k} x={-14 + (j % 2 ? 24 : -24)} y={-h * k} width={24} height={40} rx={10} fill={luz} opacity={0.9 * acesa(i)} />)}
        </g>
      )
    })}
  </g>
)
