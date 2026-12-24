import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Asa que vira e dança',
  descricao: 'A asa é recortada da foto do carro, vai para um painel de vento, gira de cabeça para baixo e o ar se alisa; depois dança com o apelido e é guardada num bolso tracejado. Para apresentar uma peça que volta adiante.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do carro' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposEnquadre: txt('Câmera: instantes', '1'), pontosEnquadre: txt('Câmera: pontos', '1.8,0.1,0.18'),
    recorte: txt('Contorno da asa (pontos em 640x360)', '31,94 60,99 283,97 286,128 268,132 64,129 38,108'),
    tempoAsa: num('Asa é marcada em (s)', 2.12), tempoPainel: num('Painel de vento em (s)', 2.95), tempoVira: num('Asa vira em (s)', 4.2), tempoAr: num('Ar se alisa em (s)', 5.46),
    nota: txt('Anotação do ar', 'o ar passa fácil'),
    imagem2: { tipo: 'imagem', rotulo: 'Foto do apelido' },
    zoomDe2: num('Apelido: zoom inicial', 1), zoomAte2: num('Apelido: zoom final', 1.1), focoX2: num('Apelido: foco X', 0.5), focoY2: num('Apelido: foco Y', 0.3), focoXAte2: num('Apelido: foco X final', -1), focoYAte2: num('Apelido: foco Y final', -1),
    tempoApelido: num('Foto do apelido em (s)', 7.08), apelido: txt('Apelido', 'MACARENA'), tempoNome: num('Apelido em (s)', 7.9),
    guarda: txt('Rótulo do bolso', 'guarda essa'), tempoGuarda: num('Asa vai para o bolso em (s)', 9.02), tempoRebola: num('Rebola no bolso em (s)', 10.72),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A, fundo: F } = identidade.paleta
  const q2 = Math.round(c.tempoApelido * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.1, focoY: 0.3 }, q2)
  const pts = String(c.recorte).trim().split(/\s+/).map((p) => p.split(',').map(Number))
  const poli = `polygon(${pts.map(([a, b]) => `${a}px ${b}px`).join(',')})`
  const meioX = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2
  const meioY = (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) / 2
  // onde a asa está na foto, para o recorte sair do lugar certo
  const [ox, oy] = e1.origem.split(' ').map((s) => parseFloat(s) / 100)
  const nx = ox * 1920 + (meioX * 3 - ox * 1920) * e1.z, ny = oy * 1080 + (meioY * 3 - oy * 1080) * e1.z
  const sai = suave(t, c.tempoPainel, c.tempoPainel + 0.7)
  const danca = suave(t, c.tempoApelido, c.tempoApelido + 0.6)
  const bolso = suave(t, c.tempoGuarda, c.tempoGuarda + 0.8)
  const ritmo = t * Math.PI * 3.4
  const mexe = danca * (1 - bolso * 0.93) + 0.5 * suave(t, c.tempoRebola, c.tempoRebola + 0.15)
  const X = nx + (960 - nx) * sai + Math.sin(ritmo / 2) * 130 * danca * (1 - bolso) + 560 * bolso
  const Y = ny + (560 - ny) * sai - 330 * danca + 570 * bolso - Math.abs(Math.sin(ritmo)) * 26 * mexe
  const E = 3 * e1.z * (1 - sai) + 5.3 * sai - 2.6 * danca - 1.15 * bolso
  const vira = 180 * bate(t, c.tempoVira, 0.95)
  const lisa = suave(t, c.tempoVira + 0.3, c.tempoAr)
  const painel = freia(t, c.tempoPainel, 0.6)
  const troca = freia(t, c.tempoApelido, 0.6)
  const marca = suave(t, c.tempoAsa, c.tempoAsa + 0.5)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: F }}>
      <Img src={staticFile(c.imagem)} style={est(e1)} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, #38404f, ${F} 70%)`, transform: `translateY(${(1 - painel) * 1080 - troca * 1080}px)` }}>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {Array.from({ length: 13 }, (_, i) => {
            const y0 = 130 + i * 70, d = y0 - 560, lado = d >= 0 ? 1 : -1
            const amp = lado * Math.max(0, 190 - Math.abs(d) * 0.35) * (1 - lisa * 0.86)
            const onda = (1 - lisa) * 26 * Math.sin(t * 11 + i)
            return <path key={i} d={`M1960 ${y0} C1700 ${y0} 1500 ${y0 + amp} 960 ${y0 + amp} S330 ${y0 + onda} -60 ${y0 - onda * 1.6}`} fill="none" stroke="#DCE6F5" strokeWidth={6} strokeLinecap="round" opacity={0.75} strokeDasharray="190 70" strokeDashoffset={-t * (620 + lisa * 1100) - i * 47} />
          })}
        </svg>
        <div style={{ position: 'absolute', left: 90, top: 60, fontSize: 88, fontWeight: 700, color: A, whiteSpace: 'nowrap', transform: `rotate(-2deg) scale(${bate(t, c.tempoAr, 0.5)})`, transformOrigin: '0 50%', ...borda(6) }}>{c.nota}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(1 - troca) * 1080}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `rotate(${Math.sin(ritmo / 2) * 1.2}deg) scale(1.06)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.8), rgba(20,22,28,0) 45%)' }} />
        <div style={{ position: 'absolute', left: 80, top: 800, display: 'flex' }}>
          {String(c.apelido).split('').map((l, i) => <span key={i} style={{ fontSize: 176, lineHeight: 1.1, fontWeight: 700, color: V, ...borda(11), transform: `translateY(${Math.sin(ritmo + i * 0.8) * 20}px) rotate(${Math.sin(ritmo / 2 + i) * 5}deg) scale(${bate(t, c.tempoNome + i * 0.05, 0.45)})` }}>{l}</span>)}
        </div>
      </AbsoluteFill>

      <svg width={1920} height={1080} style={{ position: 'absolute', opacity: suave(t, c.tempoGuarda, c.tempoGuarda + 0.4) }}>
        {[['#000', 17], [A, 9]].map(([cor, w]) => <path key={String(w)} d="M1262 700 Q1258 830 1266 968 Q1520 978 1782 966 Q1790 840 1780 702" fill={w === 17 ? 'rgba(20,22,28,.7)' : 'none'} stroke={String(cor)} strokeWidth={Number(w)} strokeDasharray="34 20" strokeLinecap="round" />)}
      </svg>
      <div style={{ position: 'absolute', left: X, top: Y, width: 0, height: 0, perspective: 1500, opacity: r(t, c.tempoAsa, c.tempoAsa + 0.1) }}>
        <div style={{ transform: `rotate(${Math.sin(ritmo / 2) * 13 * mexe}deg) scale(${E}) rotateX(${vira}deg)`, transformOrigin: '0 0' }}>
          <div style={{ position: 'absolute', left: -meioX, top: -meioY, width: 640, height: 360 }}>
            <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 640, height: 360, objectFit: 'cover', clipPath: poli, filter: `brightness(${1 + 0.45 * sai})` }} />
            <svg width={640} height={360} viewBox="0 0 640 360" style={{ position: 'absolute' }}><polygon points={c.recorte} fill="none" stroke={A} strokeWidth={2.2} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - marca} /></svg>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 1522, top: 890, transform: `translate(-50%,-50%) scale(${bate(t, c.tempoGuarda + 0.35, 0.5)})`, fontSize: 74, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(5) }}>{c.guarda}</div>
    </AbsoluteFill>
  )
}
