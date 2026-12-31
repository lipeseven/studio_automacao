import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Microfones e a convidada de fora',
  descricao: 'Quatro retratos em fila, apagados, ganham cor quando o microfone de cada cantora se liga à sua personagem; depois uma convidada tenta entrar, a fila se fecha e ela sobra do lado de fora com o cabo solto.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: 'K/DA' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: 'esfera/cap-01.png' },

    imagem1: { tipo: 'imagem', rotulo: 'Retrato 1' },
    personagem1: { tipo: 'texto', rotulo: 'Personagem 1', padrao: 'Ahri' },
    cantora1: { tipo: 'texto', rotulo: 'Cantora 1', padrao: 'Miyeon' },
    tempoCantora1: { tipo: 'numero', rotulo: 'Microfone 1 chega em (s)', padrao: 0 },
    tempoLiga1: { tipo: 'numero', rotulo: 'Microfone 1 se liga em (s)', padrao: 2.72 },
    zoomDe1: { tipo: 'numero', rotulo: 'Zoom inicial (retrato 1)', padrao: 4.3 },
    zoomAte1: { tipo: 'numero', rotulo: 'Zoom final (retrato 1)', padrao: 4.55 },
    focoX1: { tipo: 'numero', rotulo: 'Foco X (retrato 1)', padrao: 0.7415 },
    focoY1: { tipo: 'numero', rotulo: 'Foco Y (retrato 1)', padrao: 0.193 },
    focoXAte1: { tipo: 'numero', rotulo: 'Foco X no fim (retrato 1)', padrao: -1 },
    focoYAte1: { tipo: 'numero', rotulo: 'Foco Y no fim (retrato 1)', padrao: -1 },

    imagem2: { tipo: 'imagem', rotulo: 'Retrato 2' },
    personagem2: { tipo: 'texto', rotulo: 'Personagem 2', padrao: 'Akali' },
    cantora2: { tipo: 'texto', rotulo: 'Cantora 2', padrao: 'Soyeon' },
    tempoCantora2: { tipo: 'numero', rotulo: 'Microfone 2 chega em (s)', padrao: 0.62 },
    tempoLiga2: { tipo: 'numero', rotulo: 'Microfone 2 se liga em (s)', padrao: 3.22 },
    zoomDe2: { tipo: 'numero', rotulo: 'Zoom inicial (retrato 2)', padrao: 4.3 },
    zoomAte2: { tipo: 'numero', rotulo: 'Zoom final (retrato 2)', padrao: 4.55 },
    focoX2: { tipo: 'numero', rotulo: 'Foco X (retrato 2)', padrao: 0.959 },
    focoY2: { tipo: 'numero', rotulo: 'Foco Y (retrato 2)', padrao: 0.197 },
    focoXAte2: { tipo: 'numero', rotulo: 'Foco X no fim (retrato 2)', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Foco Y no fim (retrato 2)', padrao: -1 },

    imagem3: { tipo: 'imagem', rotulo: 'Retrato 3' },
    personagem3: { tipo: 'texto', rotulo: 'Personagem 3', padrao: 'Evelynn' },
    cantora3: { tipo: 'texto', rotulo: 'Cantora 3', padrao: 'Sophie Powers' },
    tempoCantora3: { tipo: 'numero', rotulo: 'Microfone 3 chega em (s)', padrao: 4.08 },
    tempoLiga3: { tipo: 'numero', rotulo: 'Microfone 3 se liga em (s)', padrao: 6.28 },
    zoomDe3: { tipo: 'numero', rotulo: 'Zoom inicial (retrato 3)', padrao: 4.3 },
    zoomAte3: { tipo: 'numero', rotulo: 'Zoom final (retrato 3)', padrao: 4.55 },
    focoX3: { tipo: 'numero', rotulo: 'Foco X (retrato 3)', padrao: 0.5346 },
    focoY3: { tipo: 'numero', rotulo: 'Foco Y (retrato 3)', padrao: 0.21 },
    focoXAte3: { tipo: 'numero', rotulo: 'Foco X no fim (retrato 3)', padrao: -1 },
    focoYAte3: { tipo: 'numero', rotulo: 'Foco Y no fim (retrato 3)', padrao: -1 },

    imagem4: { tipo: 'imagem', rotulo: 'Retrato 4' },
    personagem4: { tipo: 'texto', rotulo: 'Personagem 4', padrao: "Kai'Sa" },
    cantora4: { tipo: 'texto', rotulo: 'Cantora 4', padrao: 'Mimi Webb' },
    tempoCantora4: { tipo: 'numero', rotulo: 'Microfone 4 chega em (s)', padrao: 4.98 },
    tempoLiga4: { tipo: 'numero', rotulo: 'Microfone 4 se liga em (s)', padrao: 7.04 },
    zoomDe4: { tipo: 'numero', rotulo: 'Zoom inicial (retrato 4)', padrao: 4.3 },
    zoomAte4: { tipo: 'numero', rotulo: 'Zoom final (retrato 4)', padrao: 4.55 },
    focoX4: { tipo: 'numero', rotulo: 'Foco X (retrato 4)', padrao: 0.3346 },
    focoY4: { tipo: 'numero', rotulo: 'Foco Y (retrato 4)', padrao: 0.198 },
    focoXAte4: { tipo: 'numero', rotulo: 'Foco X no fim (retrato 4)', padrao: -1 },
    focoYAte4: { tipo: 'numero', rotulo: 'Foco Y no fim (retrato 4)', padrao: -1 },

    imagem5: { tipo: 'imagem', rotulo: 'Retrato da convidada' },
    convidada: { tipo: 'texto', rotulo: 'Nome da convidada', padrao: 'Seraphine' },
    zoomDe5: { tipo: 'numero', rotulo: 'Zoom inicial (convidada)', padrao: 2.25 },
    zoomAte5: { tipo: 'numero', rotulo: 'Zoom final (convidada)', padrao: 2.35 },
    focoX5: { tipo: 'numero', rotulo: 'Foco X (convidada)', padrao: 0.997 },
    focoY5: { tipo: 'numero', rotulo: 'Foco Y (convidada)', padrao: 0 },
    focoXAte5: { tipo: 'numero', rotulo: 'Foco X no fim (convidada)', padrao: -1 },
    focoYAte5: { tipo: 'numero', rotulo: 'Foco Y no fim (convidada)', padrao: -1 },
    tempoConvidada: { tipo: 'numero', rotulo: 'A convidada chega em (s)', padrao: 7.62 },
    tempoNomeConvidada: { tipo: 'numero', rotulo: 'Nome da convidada em (s)', padrao: 8.04 },
    tempoTenta: { tipo: 'numero', rotulo: 'Primeiro empurrão dela em (s)', padrao: 9.16 },
    tempoInsiste: { tipo: 'numero', rotulo: 'Segundo empurrão dela em (s)', padrao: 9.8 },
    tempoFecha: { tipo: 'numero', rotulo: 'A fila se fecha em (s)', padrao: 10.5 },
    tempoFora: { tipo: 'numero', rotulo: 'Ela é posta para fora em (s)', padrao: 11.06 },
    corCabo: { tipo: 'cor', rotulo: 'Cor dos cabos', padrao: '#4F6BE0' },
  },
}

type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; convidada?: string; corCabo?: string
  tempoConvidada?: number; tempoNomeConvidada?: number; tempoTenta?: number; tempoInsiste?: number; tempoFecha?: number; tempoFora?: number
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const L = 370, A = 500, TOPO = 190 // quadros da fila
const LC = 270, AC = 365, TOPO_C = 262 // quadro da convidada
const CX = L / 2
const FOCOS = [[0.7415, 0.193], [0.959, 0.197], [0.5346, 0.21], [0.3346, 0.198]]
const MOLA = Easing.out(Easing.back(1.4))
const SUAVE = Easing.inOut(Easing.cubic)

// Enquadramento de cada arte, com os nomes numerados dos campos.
const camposDaArte = (c: Campos, n: number, zoomDe: number, fx: number, fy: number): CamposEnquadre => ({
  zoomDe: (c[`zoomDe${n}`] as number) ?? zoomDe,
  zoomAte: c[`zoomAte${n}`] as number | undefined,
  focoX: (c[`focoX${n}`] as number) ?? fx,
  focoY: (c[`focoY${n}`] as number) ?? fy,
  focoXAte: c[`focoXAte${n}`] as number | undefined,
  focoYAte: c[`focoYAte${n}`] as number | undefined,
  temposEnquadre: c[`temposEnquadre${n}`] as string | undefined,
  pontosEnquadre: c[`pontosEnquadre${n}`] as string | undefined,
})

// Balanço que começa em zero e morre sozinho.
const tranco = (u: number, vel = 14, freio = 6) => (u <= 0 ? 0 : Math.exp(-freio * u) * Math.sin(vel * u))

// Cabo do microfone até o pé do quadro (coordenadas da coluna; y a partir do pé do quadro).
const CABO: [number, number][] = [[CX + 16, 170], [CX + 30, 203], [CX + 137, 200], [CX + 130, 12]]
const noCabo = (t: number): [number, number] => {
  const u = 1 - t
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [k.reduce((s, v, i) => s + v * CABO[i][0], 0), k.reduce((s, v, i) => s + v * CABO[i][1], 0)]
}

function Plugue({ x, y, giro }: { x: number; y: number; giro: number }) {
  // Pinos apontam para cima quando giro = 0.
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro})`}>
      <path d="M -6 -12 L -6 -24 M 6 -12 L 6 -23" stroke="#000" strokeWidth={5} strokeLinecap="round" />
      <path d="M -13 -12 Q 0 -15 13 -11 L 11 9 Q 0 15 -11 10 Z" fill="#2A2A33" stroke="#000" strokeWidth={4} strokeLinejoin="round" />
    </g>
  )
}

function Microfone({ T, chega, giro }: { T: number; chega: number; giro: number }) {
  return (
    <g>
      {[0, 1].map((k) => {
        const fase = Math.sin((T - chega) * 7 - k * 1.1)
        const op = interpolate(T, [chega + 0.35, chega + 0.6], [0, 1], lim) * (0.55 + 0.45 * fase)
        const r = 56 + k * 21
        return <path key={k} d={`M ${CX - 45 - r * 0.94} ${55 + r * 0.34} Q ${CX - 47 - r * 1.12} ${53 - r * 0.2} ${CX - 45 - r * 0.76} ${55 - r * 0.62}`} fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round" opacity={op} />
      })}
      <g transform={`rotate(${giro} ${CX + 16} 170) translate(${CX - 45} 55) rotate(-28)`}>
        <path d="M -21 38 Q -19 90 -12 129 Q 0 135 12 129 Q 20 88 21 38 Z" fill="#2A2A33" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
        <path d="M -9 54 Q -8 84 -5 110" fill="none" stroke="#8A8A9A" strokeWidth={5} strokeLinecap="round" />
        <path d="M -35 -3 Q -36 -36 1 -37 Q 37 -35 35 1 Q 33 32 0 34 Q -33 33 -35 -3 Z" fill="#C9CCD8" stroke="#000" strokeWidth={5} />
        <path d="M -25 -20 Q 2 -8 26 -18 M -33 2 Q 0 14 33 3 M -14 -33 Q -21 0 -12 30 M 13 -33 Q 21 -2 12 30" fill="none" stroke="#6E7080" strokeWidth={3.5} strokeLinecap="round" />
        <path d="M -27 29 Q 0 41 27 30 L 24 45 Q 0 54 -24 44 Z" fill="#5A5C6C" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
      </g>
    </g>
  )
}

function Retrato({ src, z, origem, largura, altura, nome, entraNome, tamanho, cinza }: { src: string; z: number; origem: string; largura: number; altura: number; nome: string; entraNome: number; tamanho: number; cinza: number }) {
  return (
    <>
      <div style={{ position: 'absolute', left: 0, top: 0, width: largura, height: altura, overflow: 'hidden', borderRadius: 8, background: '#ddd' }}>
        {src ? <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.28})` }} /> : null}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 0, width: largura, height: altura, boxSizing: 'border-box', border: '5px solid #000', borderRadius: 8 }} />
      {entraNome > 0 ? (
        <div style={{ position: 'absolute', left: 0, width: largura, bottom: 8, textAlign: 'center', whiteSpace: 'nowrap', fontSize: tamanho, fontWeight: 700, lineHeight: 1.3, color: '#fff', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', transform: `scale(${entraNome})`, transformOrigin: '50% 80%' }}>{nome}</div>
      ) : null}
    </>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = MOLA) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const num = (nome: string, padrao: number) => { const v = Number(campos[nome] ?? padrao); return Number.isFinite(v) ? v : padrao }
  const texto = (nome: string, padrao = '') => String(campos[nome] ?? padrao)
  const cor = identidade.paleta.texto ?? '#000'
  const cabo = campos.corCabo ?? '#4F6BE0'

  const tC = num('tempoConvidada', 7.62), tN = num('tempoNomeConvidada', 8.04)
  const tT = num('tempoTenta', 9.16), tI = num('tempoInsiste', 9.8)
  const tF = num('tempoFecha', 10.5), tX = num('tempoFora', 11.06)

  // A fila abre centralizada, cede espaço à convidada e depois se fecha.
  const cede = P(tC, 0.55, SUAVE), fecha = P(tF, 0.4)
  const vao = 40 - 18 * cede - 14 * fecha
  const investida = 34 * Math.sin(Math.PI * interpolate(T, [tX - 0.12, tX + 0.32], [0, 1], lim))
  const x0 = 160 - 136 * cede + investida
  const cutucao = P(tI + 0.08, 0.25) * (1 - fecha) // a última da fila sente o empurrão

  const fora = P(tX, 0.5)
  const xConv = 1980 - 380 * P(tC + 0.05, 0.5) - 48 * P(tT, 0.35) - 70 * P(tI, 0.35) + 135 * fora
  const giroConv = -3 * P(tT, 0.35) - 2 * P(tI, 0.35) + 10 * fora
  const enqConv = enquadre(camposDaArte(campos, 5, 2.25, 0.997, 0), frame, quadros, { zoomAte: 2.35, focoY: 0 })
  const balanco = 7 * Math.sin((T - tC) * 3.1) + 38 * tranco(T - tC - 0.3, 8, 2.4) - 30 * tranco(T - tI, 8, 2.6) + 62 * tranco(T - tX, 8, 2)
  const pontaX = LC / 2 + balanco * 1.5, pontaY = AC + 200 - Math.abs(balanco) * 0.35

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {[0, 1, 2, 3].map((i) => {
        const n = i + 1
        const { z, origem } = enquadre(camposDaArte(campos, n, 4.3, FOCOS[i][0], FOCOS[i][1]), frame, quadros, { zoomAte: 4.55, focoY: FOCOS[i][1] })
        const tc = num(`tempoCantora${n}`, [0, 0.62, 4.08, 4.98][i]), tl = num(`tempoLiga${n}`, [2.72, 3.22, 6.28, 7.04][i])
        const chega = P(tc, 0.5), liga = P(tl - 0.4, 0.4, SUAVE), acende = P(tl, 0.3, SUAVE)
        const x = x0 + i * (L + vao) - (i === 3 ? 14 * cutucao : 0)
        const sobe = (1 - P(i * 0.06, 0.45)) * 50
        // Quem volta sobe do palco; quem é nova na banda chega pela lateral.
        const dx = i < 2 ? 0 : (1 - chega) * (1920 - x), dy = i < 2 ? (1 - chega) * 400 : 0
        const ate = 0.3 + 0.7 * liga + (liga < 1 ? 0.03 * Math.sin((T - tc) * 5) * (1 - liga) : 0)
        const pontos = Array.from({ length: 25 }, (_, k) => noCabo((ate * k) / 24))
        const fim = pontos[24], antes = pontos[23]
        const giroPlugue = (Math.atan2(fim[1] - antes[1], fim[0] - antes[0]) * 180) / Math.PI + 90
        const pulso = T > tl ? ((T - tl) * 1.25) % 1 : 0
        const luz = noCabo(pulso)
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: TOPO, width: L, height: A, transform: `translateX(${x}px)` }}>
            {T >= tc ? (
              <div style={{ position: 'absolute', left: 0, top: A, width: L, height: 320, transform: `translate(${dx}px, ${dy}px)` }}>
                <svg width={L} height={320} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                  <path d={pontos.map((p, k) => `${k ? 'L' : 'M'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="#000" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={pontos.map((p, k) => `${k ? 'L' : 'M'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={cabo} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx={luz[0]} cy={luz[1]} r={9} fill="#fff" stroke="#000" strokeWidth={3} opacity={Math.sin(Math.PI * pulso)} />
                  <Plugue x={fim[0]} y={fim[1]} giro={giroPlugue} />
                  <Microfone T={T} chega={tc} giro={3 * Math.sin((T - tc) * 4 + i) + 10 * tranco(T - tc - 0.25, 13, 5)} />
                </svg>
                <div style={{ position: 'absolute', left: (L - 340) / 2, width: 340, top: 192, textAlign: 'center', fontSize: 54, fontWeight: 700, lineHeight: 1.08, color: cor }}>{texto(`cantora${n}`)}</div>
              </div>
            ) : null}
            <div style={{ position: 'absolute', left: 0, top: 0, width: L, height: A, transform: `translateY(${sobe}px) rotate(${i === 3 ? -1.5 * cutucao : 0}deg) scale(${1 + 0.07 * tranco(T - tl)})`, transformOrigin: '50% 100%' }}>
              <Retrato src={texto(`imagem${n}`)} z={z} origem={origem} largura={L} altura={A} nome={texto(`personagem${n}`)} entraNome={P(tl, 0.3)} tamanho={64} cinza={1 - acende} />
            </div>
          </div>
        )
      })}

      {T >= tC ? (
        <div style={{ position: 'absolute', left: 0, top: TOPO_C, width: LC, height: AC, transform: `translate(${xConv}px, ${18 * fora}px) rotate(${giroConv}deg)` }}>
          <svg width={LC} height={AC} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {[15, 8].map((w, k) => (
              <path key={k} d={`M ${LC / 2} ${AC - 6} C ${LC / 2 + 4} ${AC + 70} ${LC / 2 + balanco * 0.4 - 16} ${AC + 120} ${pontaX} ${pontaY}`} fill="none" stroke={k ? cabo : '#000'} strokeWidth={w} strokeLinecap="round" />
            ))}
            <Plugue x={pontaX} y={pontaY + 6} giro={180 - balanco * 0.7} />
          </svg>
          <Retrato src={texto('imagem5')} z={enqConv.z} origem={enqConv.origem} largura={LC} altura={AC} nome={campos.convidada ?? 'Seraphine'} entraNome={P(tN, 0.3)} tamanho={48} cinza={P(tX + 0.1, 0.5, SUAVE)} />
        </div>
      ) : null}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
