import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.3), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Apagar a ideia',
  descricao: 'Num quadro largo, a ideia de uma personagem brilha como símbolo; o círculo de outra esfrega o símbolo até apagá-lo, mas ele volta maior e a joga para fora. Para pedidos ignorados e ideias que não saem da cabeça.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem tem a ideia', padrao: '' }, ...cam('', 'Quadro'),
    imagem2: { tipo: 'imagem', rotulo: 'Arte do círculo que apaga', padrao: '' }, ...cam('2', 'Círculo'),
    simboloX: num('Símbolo no quadro, X (0 a 1)', 0.27), simboloY: num('Símbolo no quadro, Y (0 a 1)', 0.42),
    fala: txt('Fala de quem apaga'),
    tempoApaga: num('Começa a esfregar em (s)', 1),
    tempoVolta: num('A ideia volta em (s)', 2.5),
  },
}

const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]
const W = 1580, H = 780, D = 270
const LUA = 'M 62 -108 C -104 -90 -108 98 66 112 C -14 62 -18 -58 62 -108 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.3 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.2 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const ta = campos.tempoApaga ?? 1, tv = campos.tempoVolta ?? 2.5
  const entra = p(0, 0.45, Easing.out(Easing.back(1.1)))
  const chega = p(0.15, 0.5, Easing.out(Easing.back(1.4)))
  const vai = p(ta - 0.25, 0.35, Easing.inOut(Easing.cubic))
  const some = p(ta, 0.75, Easing.linear)
  const volta = p(tv, 0.5, Easing.out(Easing.back(2)))
  const expulsa = p(tv + 0.05, 0.6, Easing.out(Easing.quad))
  const sx = (campos.simboloX ?? 0.27) * W, sy = (campos.simboloY ?? 0.42) * H
  const esfrega = p(ta, 0.15) * (1 - p(ta + 0.75, 0.25))
  const cx = 170 + (sx + 40 - 170) * vai + Math.sin((T - ta) * 17) * 105 * esfrega - expulsa * 1000
  const cy = 640 + (sy + 30 - 640) * vai + Math.cos((T - ta) * 11) * 34 * esfrega + expulsa * 190 - Math.sin(expulsa * Math.PI) * 120
  const forca = Math.max(1 - some, volta)
  const tam = 1 + volta * 0.75 + Math.sin(T * 4) * 0.03
  const fala = p(ta, 0.25), falaSai = p(tv, 0.75, Easing.inOut(Easing.cubic))
  const treme = T > tv ? Math.sin((T - tv) * 50) * 9 * Math.exp(-(T - tv) * 6) : 0

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 170, top: 160, width: W, height: H, transform: `translate(${treme}px, ${(1 - entra) * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a1.origem, transform: `scale(${a1.z})`, transformOrigin: a1.origem }} />
          <div style={{ position: 'absolute', left: sx - 700, top: sy - 700, width: 1400, height: 1400, opacity: Math.min(1, forca) * 0.4 + volta * 0.35, mixBlendMode: 'screen', background: 'radial-gradient(circle, rgba(190,215,255,0.9) 0%, rgba(110,150,255,0.35) 30%, rgba(80,110,255,0) 65%)' }} />
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
            <g transform={`translate(${sx} ${sy}) scale(${tam}) rotate(${-8 + Math.sin(T * 1.7) * 4})`} opacity={Math.min(1, forca)}>
              <path d={LUA} fill="#EAF2FF" stroke="#7FB0FF" strokeWidth={12} strokeLinejoin="round" />
              {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M 0 ${-150} L ${i % 2 ? 4 : -4} ${-150 - 50 * volta}`} transform={`rotate(${i * 51 + 12})`} stroke="#EAF2FF" strokeWidth={9} strokeLinecap="round" opacity={volta} />)}
            </g>
          </svg>
          {campos.fala ? <div style={{ position: 'absolute', left: 90, top: 610, fontSize: 92, fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(6), opacity: fala * (1 - falaSai), transform: `translate(${-falaSai * 160}px, ${(1 - fala) * 40 + falaSai * 70}px)` }}>{campos.fala}</div> : null}
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        {campos.imagem2 ? (
          <div style={{ position: 'absolute', left: cx - D / 2, top: cy - D / 2, width: D, height: D, transform: `translateX(${(1 - chega) * -700}px) rotate(${-expulsa * 200 + Math.sin((T - ta) * 17) * 8 * esfrega}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#ddd' }}>
              <Img src={staticFile(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a2.origem, transform: `scale(${a2.z})`, transformOrigin: a2.origem }} />
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '8px solid #111' }} />
          </div>
        ) : null}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
