import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Bancada: peça que sai e peça que encolhe',
  descricao: 'Duas bancadas numa página só. Na primeira, um pedaço da peça recortada se solta, com o ano sólido atrás dela. A câmera corre para a segunda, onde outra peça encolhe na frente da palavra.',
  motor: 'remotion',
  campos: {
    peca: { tipo: 'imagem', rotulo: 'Peça recortada (PNG com fundo vazado)' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da peça', padrao: 1.796 },
    pedacoX: { tipo: 'numero', rotulo: 'Pedaço: começo X (%)', padrao: 36 },
    pedacoL: { tipo: 'numero', rotulo: 'Pedaço: largura (%)', padrao: 21 },
    pedacoY: { tipo: 'numero', rotulo: 'Pedaço: começo Y (%)', padrao: 32 },
    pedacoA: { tipo: 'numero', rotulo: 'Pedaço: altura (%)', padrao: 34 },
    ano: { tipo: 'texto', rotulo: 'Número gigante atrás', padrao: '' },
    rotulo: { tipo: 'texto', rotulo: 'Nome do pedaço', padrao: '' },
    nota: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Foto da segunda bancada' },
    palavra: { tipo: 'texto', rotulo: 'Palavra da segunda bancada', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Tarja da segunda bancada', padrao: '' },
    tempoAno: { tipo: 'numero', rotulo: 'Número gigante entra', padrao: 0.3 },
    tempoSolta: { tipo: 'numero', rotulo: 'Pedaço se solta', padrao: 2 },
    tempoNota: { tipo: 'numero', rotulo: 'Anotação entra', padrao: 5 },
    tempoCamera: { tipo: 'numero', rotulo: 'Câmera corre', padrao: 6.6 },
    tempoEncolhe: { tipo: 'numero', rotulo: 'Peça encolhe', padrao: 8 },
    tempoApoio: { tipo: 'numero', rotulo: 'Tarja entra', padrao: 9 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const io = Easing.inOut(Easing.cubic)
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const cam = p(c.tempoCamera ?? 6.6, 0.85, io)
  const veloz = Math.sin(Math.PI * cam) * 9 // borrão só no meio do percurso
  const solta = p(c.tempoSolta ?? 2, 1.1, io)
  const some = p((c.tempoSolta ?? 2) + 1.5, 0.9, io)
  const nota = p(c.tempoNota ?? 5, 0.6)
  const enc = p(c.tempoEncolhe ?? 8, 0.8, io)
  const tarja = p(c.tempoApoio ?? 9, 0.5)
  const deriva = interpolate(f, [0, (c.tempoCamera ?? 6.6) * fps], [0, 1], K)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%' }
  const L = 1560
  const A = L / (c.proporcao ?? 1.796)
  const px = 180
  const py = (1080 - A) / 2 + 30
  const [x, y, l, a] = [c.pedacoX ?? 36, c.pedacoY ?? 32, c.pedacoL ?? 21, c.pedacoA ?? 34]
  const objeto: React.CSSProperties = { position: 'absolute', left: px, top: py, width: L, height: A }
  const dentro = `polygon(${x}% ${y}%, ${x + l}% ${y}%, ${x + l}% ${y + a}%, ${x}% ${y + a}%)`
  const fora = `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${x}% ${y}%, ${x + l}% ${y}%, ${x + l}% ${y + a}%, ${x}% ${y + a}%, ${x}% ${y}%)`
  const rx = px + (L * x) / 100
  const ry = py + (A * y) / 100
  const rl = (L * l) / 100
  const cl = 900
  const ca = 690
  const cx = 1920 + 860
  const cy = 200
  const e = 1 - enc * 0.42
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 3840, height: 1080, background: fundo, transform: `translateX(${-1920 * cam}px)`, filter: veloz > 0.3 ? `blur(${veloz}px)` : undefined }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 3840, height: 1080, background: 'linear-gradient(rgba(255,255,255,.35), rgba(0,0,0,.08))' }} />
        <div style={{ position: 'absolute', left: 0, width: 1920, textAlign: 'center', top: 50, fontSize: 620, lineHeight: 1, color: apoio, opacity: p(c.tempoAno ?? 0.3, 0.35), transform: `translate(${40 - deriva * 80}px, ${(1 - p(c.tempoAno ?? 0.3, 0.7)) * 90}px)` }}>{c.ano}</div>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${1.02 + deriva * 0.07})`, transformOrigin: '48% 55%' }}>
          <div style={{ position: 'absolute', left: px + L * 0.06, top: py + A * 0.8, width: L * 0.88, height: 90, borderRadius: '50%', background: 'rgba(0,0,0,.34)', filter: 'blur(34px)' }} />
          <Img src={staticFile(c.peca)} style={{ ...objeto, clipPath: fora }} />
        </div>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${1.02 + deriva * 0.07})`, transformOrigin: '48% 55%' }}>
          <Img src={staticFile(c.peca)} style={{ ...objeto, clipPath: dentro, filter: `drop-shadow(0 ${solta * 40}px ${solta * 30}px rgba(0,0,0,.35))`, transform: `translateY(${-solta * 230 - some * 160}px)`, opacity: 1 - some }} />
          <div style={{ ...dado, position: 'absolute', left: rx + rl / 2, top: ry - 48 - solta * 230 - some * 160, transform: 'translate(-50%, -50%)', opacity: interpolate(solta, [0.35, 0.8], [0, 1], K) * (1 - some), background: destaque, color: '#fff', fontSize: 64, lineHeight: 1.1, padding: '10px 26px', whiteSpace: 'nowrap' }}>{c.rotulo}</div>
        </div>
        {c.nota ? (
          <>
            <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d="M 1290 905 C 1400 900, 1500 850, 1530 770 M 1497 800 L 1532 764 L 1556 808" fill="none" stroke={texto} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - nota} />
            </svg>
            <div style={{ position: 'absolute', left: 620, top: 860, width: 660, textAlign: 'right', fontFamily: identidade.fontes?.anotacao?.familia ?? "'Segoe Print', cursive", fontSize: 62, lineHeight: 1.3, color: texto, clipPath: `inset(-20px ${(1 - nota) * 100}% -20px 0)`, whiteSpace: 'nowrap' }}>{c.nota}</div>
          </>
        ) : null}
        <div style={{ position: 'absolute', left: 1920 + 110, top: 300, fontSize: 460, lineHeight: 1, color: texto, opacity: p((c.tempoEncolhe ?? 8) - 0.35, 0.6), whiteSpace: 'nowrap' }}>{c.palavra}</div>
        <div style={{ position: 'absolute', left: cx, top: cy, width: cl, height: ca, transform: `scale(${e})`, transformOrigin: '100% 100%', boxShadow: '0 40px 90px rgba(0,0,0,.4)', overflow: 'hidden' }}>
          <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ ...dado, position: 'absolute', left: 1920 + 118, top: 800, background: destaque, color: '#fff', fontSize: 72, lineHeight: 1.1, padding: '12px 30px', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - tarja) * 100}% 0 0)` }}>{c.apoio}</div>
      </div>
    </AbsoluteFill>
  )
}
