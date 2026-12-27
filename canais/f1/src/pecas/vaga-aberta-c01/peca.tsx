import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Interino ao lado da vaga',
  descricao: 'A câmera parte do retrato de quem segura o posto e recua até revelar, ao lado, a vaga de quem ainda não chegou: cartão claro, silhueta e contorno tracejado fino.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    cargo: { tipo: 'texto', rotulo: 'Cargo', padrao: '' },
    vaga: { tipo: 'texto', rotulo: 'Nome da vaga', padrao: '' },
    prazo: { tipo: 'texto', rotulo: 'Prazo', padrao: '' },
    larguraDaFoto: { tipo: 'numero', rotulo: 'Largura do retrato', padrao: 640 },
    alturaDaFoto: { tipo: 'numero', rotulo: 'Altura do retrato', padrao: 800 },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra', padrao: 1.6 },
    tempoRecuo: { tipo: 'numero', rotulo: 'Câmera recua', padrao: 3.2 },
    tempoVaga: { tipo: 'numero', rotulo: 'Vaga aparece', padrao: 4.1 },
    tempoPrazo: { tipo: 'numero', rotulo: 'Prazo entra', padrao: 5.3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.3 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const recuo = p(c.tempoRecuo ?? 3.2, 1, Easing.inOut(Easing.cubic))
  const lento = interpolate(f, [0, (c.tempoRecuo ?? 3.2) * fps], [0, 1], K)
  const nome = p(c.tempoNome ?? 1.6, 0.6)
  const vaga = p(c.tempoVaga ?? 4.1, 0.9, Easing.inOut(Easing.cubic))
  const vulto = p((c.tempoVaga ?? 4.1) + 0.25, 0.8)
  const prazo = p(c.tempoPrazo ?? 5.3, 0.5)
  const l = c.larguraDaFoto ?? 640
  const h = c.alturaDaFoto ?? 800
  const y = (1080 - h) / 2 - 20
  const x1 = 200
  const x2 = 1920 - 200 - l
  // Fechado no retrato: ele fica no centro da tela, grande; aberto: a página inteira.
  const zoom = 1.42 - lento * 0.06 - recuo * 0.36
  const cx = x1 + l / 2 + (960 - x1 - l / 2) * recuo
  const cy = y + h * 0.5 + (540 - y - h * 0.5) * recuo
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1, width: 'max-content' }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,.5), rgba(0,0,0,.12))' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', transform: `translate(${960 - cx * zoom}px, ${540 - cy * zoom}px) scale(${zoom})` }}>
        <div style={{ position: 'absolute', left: x1, top: y, width: l, height: h, boxShadow: '0 40px 90px rgba(0,0,0,.38)' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', left: -36, bottom: 70, opacity: nome, transform: `translateX(${(1 - nome) * -60}px)` }}>
            <div style={{ ...dado, background: texto, color: fundo, fontSize: 66, padding: '10px 28px' }}>{c.nome}</div>
            <div style={{ ...dado, background: apoio, color: '#fff', fontSize: 48, padding: '8px 28px' }}>{c.cargo}</div>
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <path d={`M ${x1 + l + 50} 480 H ${x2 - 60} M ${x2 - 104} 440 L ${x2 - 58} 480 L ${x2 - 104} 520`} fill="none" stroke={destaque} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - vaga} opacity={vaga > 0 ? 1 : 0} />
          <defs>
            <linearGradient id="vulto-va" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={apoio} stopOpacity={0.62} /><stop offset="1" stopColor={apoio} stopOpacity={0.2} /></linearGradient>
            <clipPath id="cartao-va"><rect x={x2} y={y} width={l} height={h} /></clipPath>
            {/* o tracejado se desenha: um traço cheio, por baixo dele, abre a máscara em volta do cartão */}
            <mask id="traco-va" maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}><rect x={x2} y={y} width={l} height={h} fill="none" stroke="#fff" strokeWidth={24} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - vaga} /></mask>
            <filter id="sombra-va" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="26" stdDeviation="30" floodColor="#000" floodOpacity="0.16" /></filter>
          </defs>
          <rect x={x2} y={y} width={l} height={h} fill="#fff" fillOpacity={0.6} opacity={vulto} filter="url(#sombra-va)" />
          <g clipPath="url(#cartao-va)" opacity={vulto}>
            <g transform={`translate(${x2 + l / 2} ${y + h + (1 - vulto) * 40})`} fill="url(#vulto-va)">
              <path d="M 0 -640 C 82 -640 128 -578 126 -494 C 124 -436 106 -388 72 -356 C 68 -318 78 -296 112 -280 C 214 -240 268 -196 278 0 L -278 0 C -268 -196 -214 -240 -112 -280 C -78 -296 -68 -318 -72 -356 C -106 -388 -124 -436 -126 -494 C -128 -578 -82 -640 0 -640 Z" />
            </g>
          </g>
          <rect x={x2} y={y} width={l} height={h} fill="none" stroke={texto} strokeWidth={4} strokeLinecap="round" strokeDasharray="16 14" opacity={0.75} mask="url(#traco-va)" />
        </svg>
        <div style={{ position: 'absolute', left: x2 - 36, top: y + h - 70 - 134, opacity: vaga }}>
          <div style={{ ...dado, background: destaque, color: '#fff', fontSize: 66, padding: '10px 28px' }}>{c.vaga}</div>
          <div style={{ ...dado, background: texto, color: fundo, fontSize: 48, padding: '8px 28px', clipPath: `inset(0 ${(1 - prazo) * 100}% 0 0)` }}>{c.prazo}</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}
