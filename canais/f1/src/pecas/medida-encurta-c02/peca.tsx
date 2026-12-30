import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Medida que encurta sobre a foto',
  descricao: 'Vistoria de uma foto real: uma faixa presa à peça encurta de uma medida para outra e o pedaço perdido fica em tracejado; sem corte, a câmera segue até um segundo ponto, onde uma contagem cai.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    proporcao: N('Largura ÷ altura da foto', 1.778),
    x1: N('Medida: começo X', 0.4), y1: N('Medida: começo Y', 0.5), x2: N('Medida: fim X', 0.6), y2: N('Medida: fim Y', 0.5),
    larguraDaFaixa: N('Medida: largura da faixa', 0.05),
    nome: T('Nome da medida'), valorDe: N('Valor antigo', 0), valorAte: N('Valor novo', 0), unidade: T('Unidade'),
    nome2: T('Nome da contagem'), contaDe: N('Contagem antiga', 0), contaAte: N('Contagem nova', 0),
    x3: N('Contagem: ponto X', 0.5), y3: N('Contagem: ponto Y', 0.5), raio3: N('Contagem: tamanho do círculo', 0.06),
    tempoMedida: N('Medida aparece', 0.8), tempoEncurta: N('Medida encurta', 3), tempoFimEncurta: N('Medida chega', 4.3),
    tempoTroca: N('Câmera segue para a contagem', 6), tempoCai: N('Contagem cai', 8.4),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.5), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const suave = Easing.inOut(Easing.cubic)
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + Math.max(0.05, d)) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.5 })
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const prop = c.proporcao ?? 1.778
  const L = Math.max(1920, 1080 * prop)
  const A = L / prop
  const tela = (u: number, v: number) => [((1920 - L) * fx + u * L - 1920 * fx) * z + 1920 * fx, ((1080 - A) * fy + v * A - 1080 * fy) * z + 1080 * fy]
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const [ax, ay] = tela(c.x1, c.y1)
  const [bx, by] = tela(c.x2, c.y2)
  const [cx, cy] = tela(c.x3 ?? 0.5, c.y3 ?? 0.5)
  const compr = Math.hypot(bx - ax, by - ay) || 1
  const [dx, dy] = [(bx - ax) / compr, (by - ay) / compr]
  const meia = ((c.larguraDaFaixa ?? 0.05) * L * z) / 2
  const surge = p(c.tempoMedida ?? 0.8, 0.8, suave)
  const enc = p(c.tempoEncurta ?? 3, (c.tempoFimEncurta ?? 4.3) - (c.tempoEncurta ?? 3), suave)
  const tt = c.tempoTroca ?? 6
  const troca = p(tt, 0.7, suave)
  const razao = (c.valorAte ?? 0) / (c.valorDe || 1)
  const s = surge * (1 - (1 - razao) * enc)
  const faixa = (de: number, ate: number) => [[de, -1], [ate, -1], [ate, 1], [de, 1]].map(([k, l]) => `${ax + dx * compr * k - dy * meia * l},${ay + dy * compr * k + dx * meia * l}`).join(' ')
  const circulo = p(tt + 0.6, 0.8, suave)
  const cai = p((c.tempoCai ?? 8.4) - 0.05, 0.4, suave)
  const rx = (c.raio3 ?? 0.06) * L * z
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const caixa: React.CSSProperties = { position: 'absolute', left: 70, top: 70, background: fundo, color: texto, padding: '20px 36px 14px', boxShadow: '0 24px 60px rgba(0,0,0,.4)' }
  const H = 250
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g opacity={1 - troca}>
          {enc > 0 ? <polygon points={faixa(razao, 1)} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeDasharray="16 14" opacity={enc} /> : null}
          <polygon points={faixa(0, s)} fill={destaque} fillOpacity={0.62} stroke="#fff" strokeWidth={4} opacity={surge > 0 ? 1 : 0} />
        </g>
        {c.nome2 ? <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.8} fill="none" stroke={destaque} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - circulo} opacity={circulo > 0 ? 1 : 0} /> : null}
      </svg>
      <div style={{ ...caixa, opacity: surge * (1 - troca), transform: `translateY(${-troca * 90}px)` }}>
        <div style={{ ...dado, fontSize: 56, color: apoio }}>{c.nome}</div>
        <div style={{ fontSize: 200, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{Math.round(c.valorDe + (c.valorAte - c.valorDe) * enc)} {c.unidade}</div>
      </div>
      {c.nome2 ? (
        <div style={{ ...caixa, opacity: troca, transform: `translateY(${(1 - troca) * 90}px)` }}>
          <div style={{ ...dado, fontSize: 56, color: apoio }}>{c.nome2}</div>
          <div style={{ height: H, overflow: 'hidden' }}>
            <div style={{ transform: `translateY(${-cai * H}px)`, fontSize: 200, lineHeight: `${H}px` }}>
              <div style={{ height: H }}>{c.contaDe}</div>
              <div style={{ height: H, color: destaque }}>{c.contaAte}</div>
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
