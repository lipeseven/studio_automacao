import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Olá sem resposta',
  descricao: 'O personagem em círculo grita entre ruínas desenhadas; a palavra ecoa cada vez menor, um tufo de mato passa rolando e ele vai embora cabisbaixo, com uma nuvem de chuva em cima. Para o silêncio constrangedor depois do estrago.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte ou emote do personagem' },
    grito: { tipo: 'texto', rotulo: 'O que ele grita', padrao: 'olá?' }, tempoGrito: num('Grita em (s)', 0.8),
    tempoSilencio: num('Mato passa rolando em (s)', 1.7), tempoVai: num('Vai embora em (s)', 3.2), tempoChateia: num('Nuvem de chuva em (s)', 3.6),
    zoomDe: num('Zoom inicial', 1.05), zoomAte: num('Zoom final', 1.2),
    focoX: num('Foco X', 0.45), focoY: num('Foco Y', 0.45), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const D = 400, CHAO = 930

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.6))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.45 })
  const tg = campos.tempoGrito ?? 0.8, ts = campos.tempoSilencio ?? 1.7, tv = campos.tempoVai ?? 3.2, tc = campos.tempoChateia ?? 3.6
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.45, peso)
  const berra = T > tg ? Math.exp(-(T - tg) * 6) : 0
  // Olha para um lado e para o outro enquanto espera.
  const olha = (P(ts, 0.35, Easing.inOut(Easing.cubic)) - 2 * P(ts + 0.7, 0.4, Easing.inOut(Easing.cubic)) + P(tv - 0.3, 0.3)) * 11
  const fim = quadros / fps
  const anda = interpolate(T, [tv, Math.max(tv + 1, fim - 0.15)], [0, 1], lim)
  const x = 480 + (0.25 * anda + 0.75 * anda * anda) * 1750
  const passo = anda > 0 && anda < 1 ? Math.abs(Math.sin((T - tv) * 7)) * 30 : 0
  const triste = P(tc, 0.6)
  const rola = interpolate(T, [ts, ts + 2.1], [0, 1], lim)
  const nuvem = P(tc, 0.5, peso)
  const eco = (i: number) => {
    const t0 = tg + i * 0.42
    const e = P(t0, 0.3, peso), s = P(t0 + 0.8 + i * 0.1, 0.8, Easing.inOut(Easing.cubic))
    return <div key={i} style={{ position: 'absolute', left: [760, 1190, 1520][i], top: [330, 440, 560][i], fontSize: [210, 140, 92][i], fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', color: [cor, '#6d6d6d', '#a3a3a3'][i], opacity: Math.min(1, e * 1.5) * (1 - s), transform: `translateX(${(1 - e) * -190 + s * 60}px) rotate(${[-5, 3, -3][i]}deg)` }}>{campos.grito}</div>
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} stroke={cor} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
        <path d="M 1500 940 L 1512 650 L 1548 690 L 1584 610 L 1630 700 L 1672 640 L 1690 940 Z" fill="#D9D2C3" /><path d="M 1562 800 v -44 q 20 -28 40 0 v 44 Z" fill="#5C5470" />
        <path d="M 1090 940 V 800 L 1130 826 L 1166 772 L 1220 840 L 1262 816 V 940 Z" fill="#E2DCCF" /><path d="M 60 940 V 760 L 100 790 L 150 740 L 196 850 L 230 940 Z" fill="#D9D2C3" />
        <path d="M 1740 938 l 26 -44 l 58 -8 l 34 52 Z M 900 938 l 20 -32 l 46 4 l 20 28 Z" fill="#C9C0AE" />
        <path d={`M -20 ${CHAO + 8} Q 800 ${CHAO - 8} 1940 ${CHAO + 8} V 1100 H -20 Z`} fill="#EFE7D6" />
        <path d="M 260 1010 h 150 M 760 1030 h 190 M 1300 1000 h 160 M 1630 1040 h 120" stroke="#C4B99F" />
        {[1240, 1600, 140].map((sx, i) => (
          <g key={sx} fill="none" stroke="#9b95ab" strokeWidth={9}><path d={`M ${sx} ${[770, 600, 720][i]} ${Array.from({ length: 7 }, (_, k) => `L ${sx + Math.sin(T * 2 + k * 0.9 + i) * (6 + k * 5)} ${[770, 600, 720][i] - k * 26}`).join(' ')}`} opacity={0.6} /></g>
        ))}
        {rola > 0 && rola < 1 ? (
          <g transform={`translate(${2020 - rola * 2160} ${CHAO - 62 - Math.abs(Math.sin(rola * 15)) * 96}) rotate(${-rola * 1500})`} fill="none" stroke="#9A7440" strokeWidth={8}>
            {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} rx={66} ry={30 + (i % 3) * 14} transform={`rotate(${i * 31})`} />)}
          </g>
        ) : null}
      </svg>
      {[2, 1, 0].map(eco)}
      <div style={{ position: 'absolute', left: x - D / 2, top: CHAO - D + 6 - passo + (1 - chega) * 700, width: D, height: D, transform: `scale(${1 + berra * 0.14}) rotate(${-berra * 9 + olha + triste * 13}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#ddd', filter: `grayscale(${triste * 0.75}) brightness(${1 - triste * 0.12})` }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `10px solid ${cor}` }} />
      </div>
      {nuvem > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(${x - 20 + Math.sin(T * 3) * 8} ${440 - (1 - nuvem) * 90}) scale(${nuvem})`} stroke={cor} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
            {[0, 1, 2, 3, 4].map((i) => { const q = (T * 1.9 + i * 0.23) % 1; return <path key={i} d="M 0 0 l -9 30" stroke="#5AA9E0" strokeWidth={10} opacity={Math.sin(q * Math.PI)} transform={`translate(${-104 + i * 52 - q * 14} ${26 + q * 86})`} /> })}
            <path d="M -130 30 C -196 26 -190 -56 -122 -52 C -112 -118 -14 -128 10 -76 C 62 -110 136 -72 118 -20 C 172 -10 164 34 116 30 Z" fill="#B7BCCB" />
          </g>
        </svg>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
