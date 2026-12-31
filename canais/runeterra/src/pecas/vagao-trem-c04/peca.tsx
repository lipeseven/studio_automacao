import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Trem infernal',
  descricao: 'Página branca com trilhos desenhados. No modo leva, o quadro do personagem ganha rodas, engata numa locomotiva com chifres e viaja enquanto moedas de ouro caem em cima dele. No modo encara, a locomotiva vem com tudo e freia na cara do quadro, que não sai do lugar. Para quem manda numa máquina ou resolve enfrentá-la.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    modo: { tipo: 'opcao', rotulo: 'O que o trem faz', opcoes: ['leva', 'encara'], padrao: 'leva' },
    imagem: { tipo: 'imagem', rotulo: 'Arte do personagem' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 0.8 },
    nome2: { tipo: 'texto', rotulo: 'Continuação do nome', padrao: '' },
    tempoNome2: { tipo: 'numero', rotulo: 'Continuação em (s)', padrao: 1.9 },
    tempoTrem: { tipo: 'numero', rotulo: 'Trem em (s)', padrao: 3.3 },
    tempoFreia: { tipo: 'numero', rotulo: 'Trem freia em (s)', padrao: 2 },
    tempoOuro: { tipo: 'numero', rotulo: 'Ouro em (s; -1 = não)', padrao: 5.6 },
    tempoVolta: { tipo: 'numero', rotulo: 'Seta até o quadro em (s; -1 = não)', padrao: -1 },
  },
}

type Campos = Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const CHAO = 880

function Roda({ x, y, r, giro, cor }: { x: number; y: number; r: number; giro: number; cor: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro})`} stroke={cor} strokeLinecap="round">
      <circle r={r} fill="#5A3A34" strokeWidth={9} />
      <path d={`M ${-r + 8} 2 L ${r - 8} -2 M 2 ${-r + 8} L -2 ${r - 8} M ${-r * 0.6} ${-r * 0.62} L ${r * 0.62} ${r * 0.6} M ${r * 0.6} ${-r * 0.6} L ${-r * 0.6} ${r * 0.62}`} strokeWidth={6} fill="none" />
      <circle r={r * 0.24} fill="#D9A441" strokeWidth={6} />
    </g>
  )
}

function Moeda({ x, y, g }: { x: number; y: number; g: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${g})`} stroke="#111" strokeWidth={5}>
      <ellipse rx={27} ry={25} fill="#FFC93C" /><ellipse rx={15} ry={14} fill="#F2A71D" strokeWidth={4} />
    </g>
  )
}

// Locomotiva virada para a direita: x = 0 é a traseira, 600 é a ponta do limpa-trilhos, y = 0 é o trilho.
function Locomotiva({ giro, T, cor, brasa }: { giro: number; T: number; cor: string; brasa: number }) {
  return (
    <g stroke={cor} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
      {Array.from({ length: 9 }, (_, i) => {
        const t = (T * 0.75 + i / 9) % 1
        return <circle key={i} cx={430 - t * 330 + Math.sin(i * 2 + T * 2) * 12} cy={-420 - t * 190} r={20 + t * 52} fill="#8A8590" strokeWidth={5} opacity={Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.9} />
      })}
      <path d="M 14 -92 L 10 -352 L 172 -356 L 170 -90 Z" fill="#33262C" />
      <path d="M -14 -350 Q 90 -396 198 -354 L 196 -334 L -12 -330 Z" fill="#7A1F22" />
      <path d="M 44 -310 L 136 -312 L 134 -220 L 46 -218 Z" fill="#FF9A2E" opacity={0.75 + 0.25 * Math.sin(T * 9)} />
      <path d="M 168 -256 Q 340 -268 496 -254 Q 520 -180 498 -98 L 168 -94 Z" fill="#463239" />
      <path d="M 250 -258 Q 262 -176 252 -96 M 372 -260 Q 386 -176 374 -97" fill="none" stroke="#D9A441" strokeWidth={10} />
      <path d="M 402 -260 L 392 -372 L 372 -408 L 486 -410 L 464 -370 L 460 -258 Z" fill="#33262C" />
      <path d="M 280 -262 Q 306 -318 332 -262 Z" fill="#D9A441" />
      <circle cx={500} cy={-178} r={62} fill="#2A1D22" />
      <path d="M 470 -228 C 450 -276 470 -322 512 -334 C 500 -300 508 -262 530 -238 Z M 538 -230 C 566 -262 602 -264 626 -298 C 632 -248 598 -204 556 -196 Z" fill="#D9A441" strokeWidth={7} />
      <g stroke="none" fill="#FFB53A" opacity={0.7 + 0.3 * brasa}><path d="M 472 -196 L 496 -184 L 474 -176 Z M 534 -196 L 510 -184 L 532 -174 Z" /><path d="M 472 -152 Q 502 -132 532 -152 L 520 -158 L 512 -148 L 502 -158 L 492 -148 L 484 -158 Z" /></g>
      <path d="M 486 -98 L 604 -8 L 476 -8 Z" fill="#7A1F22" />
      <path d="M 505 -78 L 508 -10 M 540 -52 L 542 -10" fill="none" strokeWidth={6} />
      <path d="M 10 -92 L 490 -96" fill="none" strokeWidth={14} />
      <Roda x={92} y={-64} r={62} giro={giro} cor={cor} /><Roda x={250} y={-64} r={62} giro={giro + 25} cor={cor} /><Roda x={400} y={-48} r={46} giro={giro * 1.35} cor={cor} />
      <path d={`M ${92 + Math.cos((giro * Math.PI) / 180) * 34} ${-64 + Math.sin((giro * Math.PI) / 180) * 34} l 158 0`} stroke="#D9A441" strokeWidth={13} />
    </g>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const cor = identidade.paleta.texto ?? '#000'
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const quica = Easing.out(Easing.back(1.5))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.4 })
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const encara = campos.modo === 'encara'
  const tt = campos.tempoTrem ?? 3.3, tf = Math.max(tt + 0.3, campos.tempoFreia ?? 2), to = campos.tempoOuro ?? -1, tv = campos.tempoVolta ?? -1
  const cai = P(0, 0.55, Easing.out(Easing.back(1.2)))

  // Distância rodada: no "leva" o mundo passa por baixo; no "encara" é a locomotiva que anda.
  const u = Math.max(0, T - tt)
  const mundo = encara ? 0 : 620 * (u - (1 - Math.exp(-u * 2)) / 2)
  const freio = P(tt, tf - tt, Easing.out(Easing.quad))
  const engate = P(tt - 0.55, 0.55, Easing.out(Easing.quad))
  const solavanco = (t: number, k: number) => (T >= t ? Math.exp(-(T - t) * 5.5) * Math.sin((T - t) * 30) * k : 0)
  const locoX = encara ? -760 + 1190 * freio + solavanco(tf, 16) : 1130 + (1 - engate) * 900
  const giro = ((encara ? locoX : mundo - (1 - engate) * -900) / 62) * 57.3
  const balanco = !encara && T > tt ? Math.sin(T * 17) * 2.6 : 0

  const Q = encara ? { x: 1130, y: 215, w: 620, h: 655 } : { x: 270, y: 215, w: 800, h: 540 }
  const rodas = encara ? 0 : P(tt - 0.5, 0.45, quica)
  // Antes das rodas, o quadro fica apoiado no trilho; elas o levantam.
  const alturaQ = encara ? 0 : (1 - rodas) * 118
  const tremeQ = encara ? solavanco(tf, 9) : solavanco(tt, 14)
  const pn = P(campos.tempoNome ?? 0.8, 0.35, quica), pn2 = P(campos.tempoNome2 ?? 1.9, 0.35, quica)

  const passo = 120, desl = mundo % passo
  const vapor = encara && T > tf ? interpolate(T, [tf, tf + 1], [0, 1], lim) : 0

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M ${i * passo - desl - 60} ${CHAO + 14} l 62 ${rnd(i) * 4 - 2} l -8 24 l -64 0 Z`} fill="#8B5A3C" stroke={cor} strokeWidth={5} strokeLinejoin="round" />)}
        <path d={`M -20 ${CHAO + 6} Q 480 ${CHAO + 2} 960 ${CHAO + 7} T 1940 ${CHAO + 5}`} fill="none" stroke={cor} strokeWidth={12} />
        {!encara ? (
          <g opacity={rodas > 0 ? 1 : 0}>
            <path d={`M ${Q.x + 24} ${CHAO - 106} L ${Q.x + Q.w + 74} ${CHAO - 102}`} stroke={cor} strokeWidth={24} strokeLinecap="round" />
            {[Q.x + 120, Q.x + 270, Q.x + Q.w - 270, Q.x + Q.w - 120].map((x, i) => <Roda key={i} x={x} y={CHAO - 55}r={55 * Math.max(0.01, rodas)} giro={(mundo / 55) * 57.3 + i * 20} cor={cor} />)}
          </g>
        ) : null}
        <g transform={`translate(${locoX} ${CHAO + balanco * 0.6}) rotate(${encara ? solavanco(tf, 2.2) + freio * (1 - P(tf, 0.5)) * 1.5 : 0} 300 0)`}>
          <Locomotiva giro={giro} T={T} cor={cor} brasa={Math.sin(T * 7)} />
        </g>
        {vapor > 0 && vapor < 1 ? Array.from({ length: 12 }, (_, i) => <circle key={i} cx={1020 - rnd(i) * 420 * vapor} cy={CHAO - 10 - rnd(i + 20) * 130 * vapor} r={14 + 44 * vapor * rnd(i + 5)} fill="#fff" stroke={cor} strokeWidth={5} opacity={1 - vapor} />) : null}
      </svg>

      <div style={{ position: 'absolute', left: Q.x, top: Q.y, width: Q.w, height: Q.h, transform: `translate(${encara ? tremeQ : 0}px, ${(1 - cai) * -980 + alturaQ + balanco + (encara ? 0 : tremeQ)}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}`, borderRadius: 10 }} />
      </div>

      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {to >= 0 && !encara ? Array.from({ length: 26 }, (_, i) => {
          // Pilha sobre a borda de cima do quadro: as de baixo chegam primeiro.
          const fila = i < 12 ? 0 : i < 20 ? 1 : 2, n = [12, 8, 6][fila], k = i - [0, 12, 20][fila]
          const p = P(to + i * 0.035, 0.42, Easing.bounce)
          if (T < to + i * 0.035) return null
          return <Moeda key={i} x={Q.x + Q.w / 2 + (k - (n - 1) / 2) * 50 + (rnd(i) - 0.5) * 14} y={-60 + (Q.y - 20 - fila * 34 + 60) * p + balanco} g={(rnd(i + 3) - 0.5) * 50} />
        }) : null}
        {to >= 0 && encara ? Array.from({ length: 11 }, (_, i) => {
          const p = P(to + i * 0.05, 1.1, Easing.linear)
          const s = Math.sin(p * Math.PI)
          return p > 0 && p < 1 ? <Moeda key={i} x={locoX + 90 + s * (560 + rnd(i) * 90)} y={CHAO - 340 - s * (190 + rnd(i + 4) * 130) + rnd(i + 8) * 40} g={p * 400 * (i % 2 ? 1 : -1)} /> : null
        }) : null}
        {tv >= 0 ? (() => {
          const p = P(tv, 0.55, Easing.inOut(Easing.cubic)), q = P(tv + 0.5, 0.2)
          return (
            <g fill="none" stroke={cor} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round">
              <path d="M 566 462 C 640 292 880 236 1086 330" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
              <path d="M 1030 268 L 1092 334 L 1010 356" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} opacity={q > 0 ? 1 : 0} />
            </g>
          )
        })() : null}
      </svg>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 940, display: 'flex', justifyContent: encara ? 'flex-end' : 'center', paddingRight: encara ? 170 : 0, boxSizing: 'border-box', columnGap: 22, fontSize: 80, lineHeight: 1.3, fontWeight: 700, color: cor }}>
        {campos.nome ? <span style={{ width: encara ? 620 : undefined, textAlign: 'center', opacity: Math.min(1, pn), transform: `translateY(${(1 - pn) * 50}px)` }}>{campos.nome}</span> : null}
        {campos.nome2 ? <span style={{ opacity: Math.min(1, pn2), transform: `translateY(${(1 - pn2) * 50}px)` }}>{campos.nome2}</span> : null}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
