import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Cidade murada',
  descricao: 'O quadro do personagem sobe para o céu, uma cidade murada se ergue, jovens desenhados jogam bola no pátio e o quadro desce para se meter no jogo. Para abrir um conto e situar o lugar.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem chega' },
    tempoSobe: num('O quadro vai para o céu em (s)', 1.7), tempoChega: num('Chega do alto em (s)', 2.6), tempoMuro: num('A cidade se ergue em (s)', 3),
    tempoJovens: num('Jovens aparecem em (s)', 4.3), tempoBrincam: num('Começam a jogar em (s)', 4.9), tempoEntra: num('Entra na brincadeira em (s)', 5.9),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.4),
    focoX: num('Foco X', 0.45), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const JOVENS = [{ x: 300, c: '#F2AE2E' }, { x: 560, c: '#6EC4F0' }, { x: 1360, c: '#8CCB6A' }, { x: 1620, c: '#F09BC4' }]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.4, focoY: 0.4 })
  const ts = campos.tempoSobe ?? 1.7, tc = campos.tempoChega ?? 2.6, tm = campos.tempoMuro ?? 3, tj = campos.tempoJovens ?? 4.3, tb = campos.tempoBrincam ?? 4.9, te = campos.tempoEntra ?? 5.9
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const sobe = P(ts, 0.6, Easing.in(Easing.back(1.2))), chega = P(tc, 0.9, Easing.out(Easing.poly(4))), pousa = P(te, 0.55, peso)
  const abre = P(0, 0.5, peso)
  const w = 1180 - 700 * sobe, h = w * 0.5625
  const cx = 960 + 430 * sobe - 430 * pousa
  const cy = 620 - 1000 * sobe + 710 * chega + 420 * pousa + Math.sin(T * 2.2) * 9
  const muro = P(tm, 0.6, peso)
  const bate = T > te + 0.4 ? Math.exp(-(T - te - 0.4) * 6) : 0
  // Bola vai e volta entre os dois jovens do meio; depois da chegada, quica em cima do quadro.
  const ida = Math.max(0, (T - tb) / 0.62), n = Math.floor(ida), q = ida - n
  const deX = n % 2 ? 1300 : 620, ateX = n % 2 ? 620 : 1300
  const bolaX = deX + (ateX - deX) * q, bolaY = 850 - Math.sin(q * Math.PI) * (170 + 260 * pousa)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} stroke={cor} strokeWidth={8} strokeLinejoin="round">
        <g transform={`translate(0 ${(1 - muro) * 760})`}>
          {[[380, 470, 190], [610, 420, 150], [800, 490, 200], [1060, 440, 170], [1290, 480, 210]].map(([x, y, l], i) => <g key={i}><path d={`M ${x} 800 V ${y} H ${x + l} V 800 Z`} fill="#F3E6CC" /><path d={`M ${x - 22} ${y} L ${x + l / 2} ${y - 92} L ${x + l + 22} ${y} Z`} fill={['#D98B5F', '#C9774E'][i % 2]} /><path d={`M ${x + l / 2 - 20} ${y + 80} v -44 h 40 v 44 Z`} fill="#7D6BB8" strokeWidth={6} /></g>)}
          <path d={`M -20 1100 V 630 ${Array.from({ length: 13 }, (_, i) => `H ${i * 160 - 20} V 582 H ${i * 160 + 68} V 630`).join(' ')} H 1950 V 1100 Z`} fill="#D9D2C3" />
          <path d="M 90 720 h 150 M 330 780 h 130 M 700 716 h 140 M 960 790 h 150 M 1200 716 h 130 M 1430 780 h 150 M 1690 720 h 140" stroke="#AFA691" strokeLinecap="round" />
          {[60, 1660].map((x) => <g key={x}><path d={`M ${x} 1100 V 440 H ${x + 200} V 1100 Z`} fill="#C9C0AE" /><path d={`M ${x - 26} 440 V 372 H ${x + 26} V 404 H ${x + 74} V 372 H ${x + 126} V 404 H ${x + 174} V 372 H ${x + 226} V 440 Z`} fill="#D9D2C3" /><path d={`M ${x + 78} 590 v -56 q 22 -34 44 0 v 56 Z`} fill="#5C5470" /></g>)}
          <path d="M -20 920 Q 900 900 1950 920 V 1100 H -20 Z" fill="#EFE7D6" />
        </g>
        {JOVENS.map((j, i) => {
          const e = P(tj + i * 0.1, 0.35, peso)
          if (e <= 0) return null
          const joga = P(tb, 0.2)
          const pulo = Math.abs(Math.sin(T * 8 + i * 1.3)) * 26 * joga + Math.sin(P(te + 0.3 + i * 0.05, 0.4, (t) => t) * Math.PI) * 60
          const lado = j.x < 960 ? 1 : -1
          const br = Math.sin(T * 9 + i * 2) * 34 * joga
          return (
            <g key={i} transform={`translate(${j.x - lado * bate * 26} ${1020 - pulo + (1 - e) * 420}) scale(${lado} 1) rotate(${Math.sin(T * 7 + i) * 4 * joga})`} strokeWidth={7} strokeLinecap="round">
              <path d="M -22 -60 L -30 0 M 20 -60 L 30 0" fill="none" strokeWidth={17} />
              <path d={`M 26 -138 Q 60 ${-150 - br} 84 ${-172 - br}`} fill="none" strokeWidth={15} /><path d={`M -26 -138 Q -56 ${-120 + br} -72 ${-96 + br}`} fill="none" strokeWidth={15} />
              <path d="M -30 -158 Q 0 -170 30 -158 L 46 -52 Q 0 -40 -46 -52 Z" fill={j.c} />
              <circle cy={-206} r={46} fill="#F1C9A0" /><path d="M -47 -210 Q -50 -262 0 -260 Q 50 -262 46 -214 Q 20 -238 -8 -232 Q -30 -230 -47 -210 Z" fill={['#5A3A22', '#2C2638', '#C2632D', '#5A3A22'][i]} />
              <circle cx={16} cy={-206} r={5} fill={cor} stroke="none" /><circle cx={34} cy={-206} r={5} fill={cor} stroke="none" /><path d="M 14 -186 q 12 10 22 -1" fill="none" strokeWidth={5} />
            </g>
          )
        })}
        {T > tb ? <g transform={`translate(${bolaX} ${bolaY}) rotate(${T * 380})`} strokeWidth={6}><circle r={36} fill="#fff" /><path d="M -36 0 Q 0 -22 36 0 Q 0 22 -36 0 Z" fill="#6B4FC0" /></g> : null}
      </svg>
      <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `scale(${abre * (1 + bate * 0.06)}, ${abre * (1 - bate * 0.08)}) rotate(${Math.sin(T * 1.9) * 2 - pousa * 3}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#111' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
