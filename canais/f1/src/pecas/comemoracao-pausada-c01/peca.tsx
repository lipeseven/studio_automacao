import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Comemoração pausada',
  descricao: 'O papel picado estoura para o carro marcado e congela no ar quando a fala manda segurar; depois a câmera cai na reta, com a pista correndo até a palavra final vir do horizonte. Para fecho com aviso de cautela.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da largada (16:9)' },
    zoomDe: num('Zoom inicial', 1.02), zoomAte: num('Zoom final', 1.02), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposEnquadre: txt('Câmera: instantes', '1.7'), pontosEnquadre: txt('Câmera: pontos', '1.75,0.4,0.68'),
    marca: txt('Marca no carro (centro X, Y e raio em 640x360)', '281 226 66'), tempoMarca: num('Marca em (s)', 1.88), quando: txt('Quando', 'MARÇO'), tempoQuando: num('Quando em (s)', 1.26),
    tempoFesta: num('Papel picado em (s)', 2.32), segura: txt('Aviso', 'SEGURA!'), tempoSegura: num('Tudo congela em (s)', 3.36),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da reta' },
    zoomDe2: num('Reta: zoom inicial', 1.12), zoomAte2: num('Reta: zoom final', 1.75), focoX2: num('Reta: foco X', 0.55), focoY2: num('Reta: foco Y', 0.05), focoXAte2: num('Reta: foco X final', -1), focoYAte2: num('Reta: foco Y final', -1),
    tempoReta: num('Reta em (s)', 4.88), teste: txt('Frase do teste', 'o teste de verdade'), tempoTeste: num('Frase do teste em (s)', 5.28), final: txt('Palavra final', 'A RETA'), tempoFinal: num('Palavra final em (s)', 8.44),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoReta * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.02, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.7, focoY: 0.05 }, q2)
  const [ox, oy] = e1.origem.split(' ').map((s) => parseFloat(s) / 100)
  const [mx, my, mr] = String(c.marca).trim().split(/\s+/).map(Number)
  const cx = ox * 1920 + (mx * 3 - ox * 1920) * e1.z, cy = oy * 1080 + (my * 3 - oy * 1080) * e1.z, raio = mr * 3 * e1.z
  // relógio da festa: corre, freia em 0,25 s e fica parado
  const dur = c.tempoSegura - c.tempoFesta
  const passou = Math.max(0, t - c.tempoFesta)
  const f = passou <= dur ? passou : dur + 0.12 * (1 - Math.exp(-(passou - dur) / 0.12))
  const gelo = suave(t, c.tempoSegura, c.tempoSegura + 0.25)
  const troca = freia(t, c.tempoReta, 0.7)
  const corre = r(t, c.tempoReta, quadros / fps)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const marcaP = suave(t, c.tempoMarca, c.tempoMarca + 0.45)
  const HX = 1010, HY = 250
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateY(${-troca * 1080}px)` }}>
        <AbsoluteFill style={{ filter: `saturate(${1.1 - 0.75 * gelo}) brightness(${1 - 0.25 * gelo})` }}><Img src={staticFile(c.imagem)} style={est(e1)} /></AbsoluteFill>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {[['#000', 22], [A, 11]].map(([cor, w]) => <path key={String(w)} d={`M${cx - raio} ${cy + 12} C${cx - raio * 1.06} ${cy - raio * 0.9} ${cx + raio * 0.95} ${cy - raio * 1.02} ${cx + raio * 1.08} ${cy - 6} S${cx - raio * 0.8} ${cy + raio * 1.06} ${cx - raio * 1.04} ${cy - 22}`} fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - marcaP} opacity={r(marcaP, 0, 0.04)} />)}
          {Array.from({ length: 90 }, (_, i) => {
            const lado = i % 2 ? 1 : -1, v = 700 + acaso(i) * 1200, a = 0.75 + acaso(i + 100) * 0.6
            const x = (lado > 0 ? -30 : 1950) + lado * Math.cos(a) * v * f * 1.1, y = 1100 - Math.sin(a) * v * f * 1.55 + 620 * f * f
            return <rect key={i} x={-15} y={-9} width={30} height={18} fill={[V, '#fff', '#C81E1E'][i % 3]} opacity={r(passou, 0, 0.05)} transform={`translate(${x} ${y}) rotate(${f * 420 * lado + i * 37}) scale(1 ${0.35 + 0.65 * Math.abs(Math.cos(f * 9 + i))})`} />
          })}
        </svg>
        <div style={{ position: 'absolute', left: 90, top: 70, fontSize: 120, lineHeight: 1.1, fontWeight: 700, transform: `translateX(${(1 - bate(t, c.tempoQuando, 0.55)) * -700}px)`, ...borda(8) }}>{c.quando}</div>
        <div style={{ position: 'absolute', left: 1330, top: 540, transform: `translate(-50%,-50%) rotate(-3deg) scale(${bate(t, c.tempoSegura, 0.45)})`, display: 'flex', alignItems: 'center', gap: 44, fontSize: 200, lineHeight: 1, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(13) }}>
          <span style={{ display: 'flex', gap: 22 }}>{[0, 1].map((i) => <span key={i} style={{ width: 44, height: 170, background: '#fff', border: '10px solid #000', borderRadius: 10 }} />)}</span>{c.segura}
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: `translateY(${(1 - troca) * 1080}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 41) * 4}px, ${Math.sin(t * 53) * 4}px) scale(1.02)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.92) 25%, rgba(20,22,28,.1) 62%)' }} />
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {Array.from({ length: 30 }, (_, i) => {
            const a = 0.15 + (i / 30) * 2.85, p = (acaso(i) + t * (0.7 + corre * 1.5)) % 1, d = 180 + p * p * 1500
            return <line key={i} x1={HX + Math.cos(a) * d} y1={HY + Math.sin(a) * d} x2={HX + Math.cos(a) * (d + 40 + 220 * p)} y2={HY + Math.sin(a) * (d + 40 + 220 * p)} stroke="#fff" strokeWidth={2 + 7 * p} strokeLinecap="round" opacity={0.65 * p} />
          })}
          {[-1, 1].map((s) => Array.from({ length: 9 }, (_, i) => {
            const p = ((i / 9 + t * (0.45 + corre * 0.9)) % 1), y = (k: number) => HY + 20 + k * k * 900, x = (k: number) => HX + s * (18 + k * k * 760), k2 = Math.min(1.1, p + 0.07)
            return <line key={`${s}${i}`} x1={x(p)} y1={y(p)} x2={x(k2)} y2={y(k2)} stroke={A} strokeWidth={3 + 20 * p} strokeLinecap="round" opacity={r(p, 0.03, 0.2)} />
          }))}
        </svg>
        <div style={{ position: 'absolute', left: 960, top: 940, transform: `translate(-50%,-50%) translateY(${(1 - bate(t, c.tempoTeste, 0.6)) * 260}px)`, fontSize: 116, fontWeight: 700, whiteSpace: 'nowrap', opacity: 1 - suave(t, c.tempoFinal - 0.45, c.tempoFinal), ...borda(8) }}>{c.teste}</div>
        <div style={{ position: 'absolute', left: HX + (960 - HX) * suave(t, c.tempoFinal, c.tempoFinal + 0.45), top: HY + (640 - HY) * suave(t, c.tempoFinal, c.tempoFinal + 0.45), transform: `translate(-50%,-50%) scale(${bate(t, c.tempoFinal, 0.5)})`, fontSize: 330, lineHeight: 1, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(18) }}>{c.final}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
