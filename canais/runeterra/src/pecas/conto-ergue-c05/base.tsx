import React from 'react'
import { Img, staticFile } from 'remotion'
import { ABISMO, Desenho, Quadro, Texto, Traco, cai, mix, quica, rnd, solta, type Arte, type C, type Pt } from '../mandibulas-c02/base'

// Partes comuns das peças do capítulo 5 (tocas, areia, camelo, anel de tocas). O resto vem da base do capítulo 2.
export * from '../mandibulas-c02/base'
export const AREIA = '#E6C28A', AREIA_ESCURA = '#B98646', ROXO = '#8E4BE0', MAGENTA = '#D6469B', PEDRA = '#17131F'
export const quebra = (s: unknown) => String(s ?? '').split('|').join('\n')
export const limita = (v: number) => Math.max(0, Math.min(1, v))
export const caminho = (p: Pt[]) => `M ${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`
export const recorte = (p: Pt[]) => `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`

// Contorno torto em volta de um centro; respira devagar com T.
export function borrao(cx: number, cy: number, rx: number, ry: number, s = 1, amp = 0.1, n = 48, T = 0): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const g = (i / n) * Math.PI * 2, r = 1 + (rnd(s + i) - 0.5) * amp + Math.sin(g * 3 + T * 1.4 + s) * amp * 0.16
    return [cx + Math.cos(g) * rx * r, cy + Math.sin(g) * ry * r] as Pt
  })
}

// Título e esfera desenhados à parte, para cenas que trocam de fundo no meio.
export const Topo = ({ campos, claro, o = 1 }: { campos: C; claro?: boolean; o?: number }) => o > 0 ? (
  <>
    {campos.titulo ? <Texto x={960} y={71} tam={82} claro={claro} o={o}>{campos.titulo}</Texto> : null}
    {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: Math.min(1, o) }} /> : null}
  </>
) : null

// Par de olhos estreitos no escuro; q abre.
export const Olhos = ({ x, y, s = 1, q, cor = MAGENTA }: { x: number; y: number; s?: number; q: number; cor?: string }) => q > 0 ? (
  <g transform={`translate(${x} ${y}) scale(${s} ${s * q})`} fill={cor}>
    <path d="M -46 -10 Q -26 -16 -8 10 Q -34 14 -46 -10 Z" /><path d="M 46 -10 Q 26 -16 8 10 Q 34 14 46 -10 Z" />
  </g>
) : null

// Toca cavada na areia: borda de terra e fundo de abismo.
export function Toca({ x, y, r, q = 1, s = 1, achata = 0.46, olhos = 0, olhar = 0 }: { x: number; y: number; r: number; q?: number; s?: number; achata?: number; olhos?: number; olhar?: number }) {
  if (q <= 0) return null
  return (
    <g transform={`translate(${x} ${y}) scale(${q})`} strokeLinejoin="round">
      <path d={caminho(borrao(0, 0, r * 1.22, r * achata * 1.3, s, 0.16, 22))} fill={AREIA_ESCURA} stroke="#111" strokeWidth={7} />
      <path d={caminho(borrao(0, 0, r, r * achata, s + 40, 0.12, 22))} fill={ABISMO} stroke="#111" strokeWidth={6} />
      <Olhos x={olhar} y={0} s={r / 130} q={olhos} />
    </g>
  )
}

// Camelo de carga, virado para a direita, patas em (x, y), cerca de 200 de altura.
export function Camelo({ x, y, s = 1, T = 0, giro = 0, anda = true }: { x: number; y: number; s?: number; T?: number; giro?: number; anda?: boolean }) {
  const p = anda ? Math.sin(T * 8) * 13 : 0, cor = '#C48F55'
  return (
    <g transform={`translate(${x} ${y - Math.abs(p) * 0.25}) rotate(${giro}) scale(${s})`} stroke="#111" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
      {[[-58, p], [-34, -p], [34, p], [58, -p]].map(([l, d]) => <g key={l}><path d={`M ${l} -70 L ${l + d} -4`} strokeWidth={23} /><path d={`M ${l} -70 L ${l + d} -4`} stroke={cor} strokeWidth={11} /></g>)}
      <path d="M 50 -92 Q 94 -88 102 -150 L 94 -178 Q 106 -200 132 -190 L 166 -174 Q 170 -156 148 -155 L 132 -150 Q 128 -66 58 -60 Z" fill={cor} />
      <path d="M -82 -92 Q -100 -78 -96 -50" fill="none" />
      <path d="M -82 -92 Q -84 -56 -48 -54 L 48 -54 Q 80 -58 76 -96 Q 62 -112 40 -116 Q 24 -164 0 -164 Q -24 -164 -40 -116 Q -70 -114 -82 -92 Z" fill={cor} />
      <path d="M -36 -126 Q 0 -146 36 -126 L 42 -74 L -42 -74 Z" fill="#B3392F" /><path d="M -39 -98 L 39 -98" stroke="#F2D9A0" strokeWidth={8} />
      <circle cx={130} cy={-176} r={4} fill="#111" />
    </g>
  )
}

// O desenho que as tocas formam: doze lugares numa roda; o lugar 0 está vazio até a peça final.
export const CX = 960, CY = 570
export const lugar = (i: number, k = 1): Pt => { const g = ((-40 + i * 30) * Math.PI) / 180; return [CX + Math.cos(g) * 640 * k, CY + Math.sin(g) * 360 * k] }
export function Malha({ fora, dentro = 0, fecha = 0, k = 1, o = 1, oDentro = 1, cor = '#fff' }: { fora: number; dentro?: number; fecha?: number; k?: number; o?: number; oDentro?: number; cor?: string }) {
  const linha = (a: number, b: number, q: number, s: number, op: number) => q > 0 && op > 0 ? (
    <g key={`${a}-${b}`} opacity={op}><Traco de={lugar(a, k)} ate={lugar(b, k)} q={q} s={s} w={20} /><Traco de={lugar(a, k)} ate={lugar(b, k)} q={q} s={s} w={9} cor={cor} /></g>
  ) : null
  return (
    <g opacity={o}>
      {Array.from({ length: 12 }, (_, i) => { const a = (i * 5) % 12, b = ((i + 1) * 5) % 12; return linha(a, b, a && b ? limita(dentro * 12 - i) : fecha, i + 20, oDentro) })}
      {Array.from({ length: 12 }, (_, i) => { const b = (i + 1) % 12; return linha(i, b, i && b ? limita(fora * 11 - i + 1) : fecha, i + 3, 1) })}
    </g>
  )
}

// Esfera de energia escura.
export const Esfera = ({ x, y, r, T, o = 1 }: { x: number; y: number; r: number; T: number; o?: number }) => r > 1 ? (
  <g transform={`translate(${x} ${y}) scale(${r / 100})`} opacity={o}>
    {[0, 1, 2].map((i) => <path key={i} transform={`rotate(${T * (50 + i * 24) * (i % 2 ? -1 : 1) + i * 70})`} d={`M -${118 + i * 8} 0 Q -${70 + i * 10} -${116 + i * 8} 40 -${112 + i * 6}`} fill="none" stroke={i === 1 ? MAGENTA : ROXO} strokeWidth={10} strokeLinecap="round" />)}
    <path d={caminho(borrao(0, 0, 100, 100, 5, 0.09, 26, T * 4))} fill="#0B0514" stroke={ROXO} strokeWidth={10} strokeLinejoin="round" />
    <path d="M -56 -26 Q -40 -64 0 -66" fill="none" stroke="#CDA6FF" strokeWidth={11} strokeLinecap="round" /><circle cx={18} cy={14} r={34} fill="#2C0F52" />
  </g>
) : null

// Fresta entre pedras por onde se espia; q = 1 mostra as bordas, aperta fecha um pouco mais.
export const Fenda = ({ q, aperta = 0 }: { q: number; aperta?: number }) => q > 0 ? (
  <Desenho><path fillRule="evenodd" d={`M -200 -200 H 2120 V 1280 H -200 Z ${caminho(borrao(960, 540, mix(1500, 930, q) * (1 - aperta * 0.16), mix(1000, 560, q) * (1 - aperta * 0.22), 12, 0.2, 30))}`} fill={PEDRA} stroke="#000" strokeWidth={14} strokeLinejoin="round" /></Desenho>
) : null

// Isca no anzol: sino de alarme, quadro pendurado sobre a toca. dx anda a página inteira; tm = instante em que a isca é puxada para baixo.
export function CenaIsca({ src, a, T, isca, alarme, tl, legenda, tm = -1, dx = 0, fase = 0 }: { fase?: number; src?: string; a: Arte; T: number; isca: number; alarme: number; tl: number; legenda?: string; tm?: number; dx?: number }) {
  const p = (t0: number, d: number, c = solta) => T < t0 ? 0 : c(limita((T - t0) / d))
  const sobe = isca > 0 ? p(isca - 0.5, 0.4, cai) : 1, desce = p(isca, 0.55, quica), morre = tm < 0 ? 0 : p(tm, 0.42, cai)
  const alto = -760 * sobe * (1 - desce), pend = Math.sin((T + fase) * 2.3) * 2.2 * (1 - morre)
  const toca = T > alarme ? Math.sin((T - alarme) * 34) * 17 * Math.min(1, (T - alarme) * 8) * Math.max(0, 1 - (T - alarme) / 2.6) : 0
  const olho = tl <= 0 ? 1 : p(tl - 0.25, 0.3), lp = tl <= 0 ? 1 : p(tl, 0.35, quica)
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, 0)` }}>
      <Desenho>
        <Toca x={1310} y={960} r={330 + morre * 26} achata={0.24} s={9} olhos={olho * (1 - Math.sin(morre * Math.PI))} />
        <g transform={`translate(470 270) rotate(${toca})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <circle cy={250} cx={toca * -1.4} r={30} fill="#7A4B22" /><path d="M -150 230 Q -112 190 -108 96 Q -100 -4 0 -6 Q 100 -4 108 96 Q 112 190 150 230 Q 0 262 -150 230 Z" fill="#E8A92C" /><path d="M -58 60 Q -52 28 -22 24" fill="none" stroke="#FFF0B8" strokeWidth={14} strokeLinecap="round" /><path d="M -24 -6 Q 0 -58 24 -6" fill="none" strokeWidth={15} />
        </g>
        {T > alarme ? [0, 1, 2].map((i) => { const u = ((T - alarme) * 1.7 + i / 3) % 1, f = Math.max(0, 1 - (T - alarme) / 2.4); return [-1, 1].map((l) => <path key={`${i}${l}`} d={`M ${470 + l * (185 + u * 130)} ${330 - u * 40} Q ${470 + l * (225 + u * 150)} 400 ${470 + l * (185 + u * 130)} ${470 + u * 40}`} fill="none" stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={Math.sin(u * Math.PI) * f} />) }) : null}
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '1310px -200px', transform: `rotate(${pend}deg) translate(0, ${alto}px)` }}>
        {(isca <= 0 || T >= isca) && morre < 1 ? <Quadro src={src} a={a} x={960} y={300} w={700} h={470} transform={`translate(0, ${morre * 440}px) scale(${1 - morre * 0.92}) rotate(${morre * 24}deg)`} /> : null}
        <Desenho>
          <g transform={`translate(0 ${morre > 0 ? -900 * p(tm + 0.05, 0.6, cai) : 0})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 1310 -900 L 1310 210" stroke="#111" strokeWidth={6} />
            <path d="M 1310 212 L 1310 330 Q 1306 388 1256 376 Q 1218 360 1230 312 L 1258 336" stroke="#111" strokeWidth={26} /><path d="M 1310 212 L 1310 330 Q 1306 388 1256 376 Q 1218 360 1230 312" stroke="#C6CCD6" strokeWidth={12} />
          </g>
        </Desenho>
      </div>
      <Texto x={470} y={730} tam={150} o={lp} esc={mix(1.5, 1, lp)} giro={-4}>{quebra(legenda)}</Texto>
    </div>
  )
}
