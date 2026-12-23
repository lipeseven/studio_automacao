import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Rancor herdado',
  descricao: 'Uma arte de fundo branco enfrenta vultos de chifres, que são acorrentados e depois se soltam; ela sai de cena, outra personagem toma o lugar e todos os olhos vermelhos se viram para a nova. Para inimizades que passam de um dono para o outro.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Quem lutou (arte de fundo branco)' }, nome1: { tipo: 'texto', rotulo: 'Nome de quem lutou', padrao: '' }, tempoNome1: num('Nome 1 em (s)', 1.5),
    imagem2: { tipo: 'imagem', rotulo: 'Quem herda' }, nome2: { tipo: 'texto', rotulo: 'Nome de quem herda', padrao: '' }, tempoNome2: num('Nome 2 em (s)', 7),
    tempoLuta: num('Golpes em (s)', 2.3), grupo: { tipo: 'texto', rotulo: 'Nome dos inimigos', padrao: '' }, tempoGrupo: num('Inimigos surgem em (s)', 3.1),
    tempoSoltos: num('Correntes arrebentam em (s)', 4.4), tempoTroca: num('A herdeira toma o lugar em (s)', 5.2), tempoRancor: num('Os olhos se acendem em (s)', 5.9),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    zoomDe2: num('Herdeira: zoom inicial', 1.2), zoomAte2: num('Herdeira: zoom final', 1.3), focoX2: num('Herdeira: foco X', 0.42), focoY2: num('Herdeira: foco Y', 0.35), focoXAte2: num('Herdeira: foco X no fim', -1), focoYAte2: num('Herdeira: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const VULTOS = [{ x: 1130, k: 0.98 }, { x: 1680, k: 1.06 }, { x: 1410, k: 1.26 }]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111', vermelho = identidade.paleta.destaque ?? '#D62828'
  const a = enquadre(daArte(campos, ''), frame, quadros, { zoomAte: 1.06, focoY: 0.3 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.3, focoY: 0.35 })
  const tl = campos.tempoLuta ?? 2.3, tg = campos.tempoGrupo ?? 3.1, ts = campos.tempoSoltos ?? 4.4, tt = campos.tempoTroca ?? 5.2, tr = campos.tempoRancor ?? 5.9
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.8, Easing.out(Easing.poly(4)))
  const n1 = P(campos.tempoNome1 ?? 1.5, 0.35, peso), n2 = P(campos.tempoNome2 ?? 7, 0.35, peso)
  const investe = T > tl ? Math.sin(Math.min(1, (T - tl) / 0.45) * Math.PI) : 0
  const sai = P(tt - 0.1, 0.6, Easing.in(Easing.back(1.1)))
  const cai = P(tt + 0.25, 0.7, Easing.out(Easing.back(1.1)))
  const rancor = P(tr, 0.4, peso), solta = P(ts, 0.5)
  const medo = P(tr + 0.1, 0.4) * Math.sin(T * 38) * 3
  const gt = P(tg + 0.1, 0.35, peso)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} strokeLinejoin="round" strokeLinecap="round">
        {VULTOS.map((v, i) => {
          const e = P(tg - 0.25 + i * 0.1, 0.5, peso)
          if (e <= 0) return null
          const preso = P(tg + 0.45, 0.3) * (1 - solta)
          const pulsa = Math.sin(T * 2.6 + i * 2) * (1 - preso) * 9 + Math.sin(T * 41 + i) * preso * 4
          return (
            <g key={i} transform={`translate(${v.x - rancor * (70 + i * 22) + pulsa} ${1000 + (1 - e) * 900}) scale(${v.k * (1 + rancor * 0.1 + Math.sin(solta * Math.PI) * 0.08)}) rotate(${-rancor * 7})`} stroke={cor} strokeWidth={8}>
              <path d="M -170 90 Q -196 -150 -132 -270 L -196 -330 L -104 -318 Q -84 -392 -52 -402 Q 0 -420 52 -402 Q 84 -392 104 -318 L 196 -330 L 132 -270 Q 196 -150 170 90 Z" fill={['#3A1420', '#2E101B', '#4A1726'][i]} />
              <path d="M -48 -398 Q -128 -430 -112 -540 Q -70 -470 -14 -418 Z M 48 -398 Q 128 -430 112 -540 Q 70 -470 14 -418 Z" fill="#8F8794" />
              <path d={`M -54 ${-338 - rancor * 8} L -12 -318 L -50 ${-308 + rancor * 5} Z M 54 ${-338 - rancor * 8} L 12 -318 L 50 ${-308 + rancor * 5} Z`} fill={vermelho} stroke={rancor > 0 ? '#FF9A9A' : vermelho} strokeWidth={4 + rancor * 7} />
              <path d="M -34 -262 L -18 -274 L 0 -260 L 18 -274 L 34 -262" fill="none" stroke="#fff" strokeWidth={6} />
            </g>
          )
        })}
        {T > tg + 0.4 ? [0, 1].map((k) => {
          const y0 = [700, 830][k], q = Math.max(0, T - ts)
          const desenha = P(tg + 0.45 + k * 0.12, 0.35)
          return Array.from({ length: 17 }, (_, i) => {
            if (i / 17 > desenha) return null
            const lado = i < 8 ? -1 : 1
            return <ellipse key={`${k}-${i}`} rx={29} ry={i % 2 ? 9 : 17} fill="none" stroke={cor} strokeWidth={11} opacity={Math.max(0, 1 - q * 0.9)} transform={`translate(${960 + i * 54 + lado * q * (160 + Math.abs(i - 8) * 60)} ${y0 + Math.sin(i * 0.7) * 16 - q * 460 + q * q * 1500}) rotate(${(k ? 6 : -6) + q * lado * 500})`} />
          })
        }) : null}
      </svg>
      <div style={{ position: 'absolute', left: 230, top: 215, width: 580, height: 744, overflow: 'hidden', mixBlendMode: 'multiply', transform: `translate(${investe * 90 - sai * 1000}px, ${(1 - chega) * -980 + Math.sin(T * 2) * 5}px) rotate(${investe * 5 - sai * 10}deg)`, transformOrigin: '50% 100%' }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
      </div>
      {campos.nome1 ? <div style={{ position: 'absolute', left: 230, width: 580, top: 958, textAlign: 'center', fontSize: 88, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, n1) * (1 - P(tt - 0.1, 0.65)), transform: `translateY(${(1 - n1) * 60}px)` }}>{campos.nome1}</div> : null}
      {cai > 0 ? (
        <div style={{ position: 'absolute', left: 300 + medo, top: 420 - (1 - cai) * 950, width: 460, height: 460, transform: `rotate(${(1 - cai) * -30 + Math.sin(T * 2.4) * 3}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#ddd' }}>
            <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `11px solid ${cor}` }} />
        </div>
      ) : null}
      {campos.nome2 ? <div style={{ position: 'absolute', left: 230, width: 600, top: 900, textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, n2), transform: `translateY(${(1 - n2) * 60}px)` }}>{campos.nome2}</div> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} fill="none" strokeLinecap="round">
        {[0, 1, 2].map((i) => {
          const t0 = tl + 0.12 + i * 0.2, q = P(t0, 0.14)
          if (q <= 0) return null
          const d = caminhoDoTraco([830 + i * 50, 330 + i * 90], [1120 + i * 40, 640 + i * 60 - (i === 1 ? 420 : 0)], i + 4, q)
          return <g key={i} opacity={1 - P(t0 + 0.4, 0.5)}><path d={d} stroke={cor} strokeWidth={30} /><path d={d} stroke="#F2AE2E" strokeWidth={15} /></g>
        })}
      </svg>
      {campos.grupo ? <div style={{ position: 'absolute', left: 900, width: 1000, top: 150, textAlign: 'center', fontSize: 116, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, gt) * (1 - P(ts - 0.2, 0.7, Easing.inOut(Easing.cubic))), transform: `translateY(${(1 - gt) * 80}px)` }}>{campos.grupo}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
