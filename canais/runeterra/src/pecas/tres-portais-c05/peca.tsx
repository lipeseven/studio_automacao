import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre
const cam = (s: string, x: number, y: number) => ({
  [`zoomDe${s}`]: num(`Portal ${s || 1}: zoom inicial`, 2.2), [`zoomAte${s}`]: num(`Portal ${s || 1}: zoom final`, 2), [`focoX${s}`]: num(`Portal ${s || 1}: foco X`, x), [`focoY${s}`]: num(`Portal ${s || 1}: foco Y`, y),
  [`focoXAte${s}`]: num(`Portal ${s || 1}: foco X no fim`, -1), [`focoYAte${s}`]: num(`Portal ${s || 1}: foco Y no fim`, -1),
})

export const meta: MetaDaPeca = {
  nome: 'Três portais',
  descricao: 'Três janelas ovais de portal se abrem na página, uma por palavra, e uma estrela salta de uma para a outra. Para passeios entre lugares ou mundos.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do portal 1' }, imagem2: { tipo: 'imagem', rotulo: 'Arte do portal 2' }, imagem3: { tipo: 'imagem', rotulo: 'Arte do portal 3' },
    tempo2: num('Portal 2 abre em (s)', 0.7), tempo3: num('Portal 3 abre em (s)', 1.3),
    ...cam('', 1, 0.17), ...cam('2', 0.43, 0.17), ...cam('3', 1, 0.59),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 460, H = 720, CX = [400, 960, 1520], CY = [620, 600, 625]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const a = [
    enquadre(daArte(campos, ''), frame, quadros, { zoomAte: 2, focoY: 0.17 }),
    enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 2, focoY: 0.17 }),
    enquadre(daArte(campos, '3'), frame, quadros, { zoomAte: 2, focoY: 0.59 }),
  ]
  const src = [campos.imagem, campos.imagem2 || campos.imagem, campos.imagem3 || campos.imagem]
  const ts = [0, campos.tempo2 ?? 0.7, campos.tempo3 ?? 1.3]
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  // A estrela sai de um portal pouco antes de o seguinte abrir.
  const salto = (n: number) => {
    const d = 0.42
    const q = interpolate(T, [ts[n] - d, ts[n]], [0, 1], lim)
    if (q <= 0 || q >= 1) return null
    const ponto = (k: number) => [CX[n - 1] + (CX[n] - CX[n - 1]) * k, 560 - Math.sin(k * Math.PI) * 300]
    return (
      <g key={n}>
        {Array.from({ length: 9 }, (_, i) => { const [x, y] = ponto(Math.max(0, q - i * 0.035)); return <circle key={i} cx={x} cy={y} r={24 - i * 2.3} fill={i % 2 ? '#F08CF0' : '#FFC93C'} opacity={1 - i / 9} /> })}
        <path transform={`translate(${ponto(q)[0]} ${ponto(q)[1]}) rotate(${q * 400})`} d="M 0 -52 L 14 -16 L 52 -14 L 22 10 L 33 48 L 0 26 L -33 48 L -22 10 L -52 -14 L -14 -16 Z" fill="#FFE066" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
      </g>
    )
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {[0, 1, 2].map((i) => {
        const e = P(ts[i], 0.42, peso)
        if (e <= 0) return null
        const empurra = i < 2 && T > ts[i + 1] ? Math.exp(-(T - ts[i + 1]) * 7) * Math.sin((T - ts[i + 1]) * 20) * -22 : 0
        return (
          <div key={i} style={{ position: 'absolute', left: CX[i] - W / 2 + empurra, top: CY[i] - H / 2 + Math.sin(T * 2 + i * 1.8) * 9, width: W, height: H, transform: `scale(${e}, ${0.6 + 0.4 * e}) rotate(${[-4, 2, 5][i] + Math.sin(T * 1.6 + i) * 1.3}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#6B2FA8' }}>
              <Img src={staticFile(src[i])} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a[i].origem, transform: `scale(${a[i].z})`, transformOrigin: a[i].origem }} />
            </div>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <g fill="none" transform={`translate(${W / 2} ${H / 2})`}>
                <ellipse rx={W / 2 + 4} ry={H / 2 + 4} stroke={cor} strokeWidth={32} /><ellipse rx={W / 2 + 4} ry={H / 2 + 4} stroke="#FFC93C" strokeWidth={20} />
                {[0, 1, 2, 3, 4].map((k) => {
                  const g = k * 1.257 + T * 0.9
                  return <circle key={k} cx={Math.cos(g) * (W / 2 + 4)} cy={Math.sin(g) * (H / 2 + 4)} r={k % 2 ? 17 : 24} fill="#FFE79A" stroke={cor} strokeWidth={6} />
                })}
              </g>
            </svg>
          </div>
        )
      })}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{salto(1)}{salto(2)}</svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
