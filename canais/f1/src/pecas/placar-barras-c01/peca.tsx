import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const linhas = Object.fromEntries([1, 2, 3, 4].flatMap((n) => [
  [`nome${n}`, { tipo: 'texto', rotulo: `Nome ${n}`, padrao: '' }],
  [`valor${n}`, { tipo: 'numero', rotulo: `Valor ${n}`, padrao: 0 }],
  [`tempoLinha${n}`, { tipo: 'numero', rotulo: `Linha ${n} entra`, padrao: n }],
])) as MetaDaPeca['campos']

export const meta: MetaDaPeca = {
  nome: 'Placar em barras sobre a foto',
  descricao: 'Até quatro valores que entram na palavra em que são ditos, em barras deitadas ou em colunas, sobre a foto real desfocada. Só a linha do assunto fica na cor de destaque.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda foto (opcional)', padrao: '' },
    tempoTroca: { tipo: 'numero', rotulo: 'Segunda foto entra', padrao: 4 },
    titulo: { tipo: 'texto', rotulo: 'Título', padrao: '' },
    unidade: { tipo: 'texto', rotulo: 'Unidade', padrao: '' },
    disposicao: { tipo: 'opcao', rotulo: 'Disposição', padrao: 'barras', opcoes: ['barras', 'colunas'] },
    assunto: { tipo: 'numero', rotulo: 'Linha em destaque (1 a 4)', padrao: 1 },
    ...linhas,
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CLARO = '#F4F1EA'

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.2, focoY: 0.6 })
  const { destaque } = identidade.paleta
  const dados = [1, 2, 3, 4].map((n) => ({ n, nome: c[`nome${n}`], valor: Number(c[`valor${n}`] ?? 0), em: c[`tempoLinha${n}`] ?? n })).filter((d) => d.nome)
  const maximo = Math.max(1, ...dados.map((d) => d.valor))
  const troca = c.imagem2 ? p(c.tempoTroca ?? 4, 0.7, Easing.inOut(Easing.cubic)) : 0
  const abre = p(0, 0.8)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2, color: CLARO }
  const foto = (src: string) => <Img src={staticFile(src)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
  const colunas = c.disposicao === 'colunas'
  const passo = colunas ? 1740 / Math.max(1, dados.length) : Math.min(190, 760 / Math.max(1, dados.length))
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ filter: `blur(${abre * 7}px) brightness(${1 - abre * 0.62})` }}>
        {foto(c.imagem)}
        {c.imagem2 ? <AbsoluteFill style={{ opacity: troca }}>{foto(c.imagem2)}</AbsoluteFill> : null}
      </AbsoluteFill>
      <div style={{ ...dado, position: 'absolute', left: 90, top: 70, fontSize: 68, opacity: abre }}>{c.titulo}</div>
      {dados.map((d, i) => {
        const k = p(d.em, 0.9)
        const nome = p(d.em - 0.15, 0.45)
        const cor = d.n === (c.assunto ?? 1) ? destaque : '#C9C5BC'
        const valor = Math.round(d.valor * k)
        if (colunas) {
          const h = (d.valor / maximo) * 520 * k
          const x = 90 + i * passo
          return (
            <div key={d.n} style={{ position: 'absolute', left: x, top: 0, width: passo, height: 1080, opacity: nome }}>
              <div style={{ position: 'absolute', left: 30, right: 30, top: 900 - h, height: h, background: cor }} />
              <div style={{ position: 'absolute', left: 0, right: 0, top: 900 - h - 172, textAlign: 'center', fontSize: 140, lineHeight: 1.18, color: CLARO, fontVariantNumeric: 'tabular-nums' }}>{valor}</div>
              <div style={{ ...dado, position: 'absolute', left: 0, right: 0, top: 916, textAlign: 'center', fontSize: 64 }}>{d.nome}</div>
            </div>
          )
        }
        const l = (d.valor / maximo) * 960 * k
        const y = 220 + i * passo
        return (
          <div key={d.n} style={{ position: 'absolute', left: 90, top: y, height: passo, width: 1740, opacity: nome }}>
            <div style={{ ...dado, position: 'absolute', left: 0, top: passo / 2 - 42, width: 450, fontSize: 70 }}>{d.nome}</div>
            <div style={{ position: 'absolute', left: 460, top: passo / 2 - 46, width: l, height: 92, background: cor }} />
            <div style={{ position: 'absolute', left: 460 + l + 26, top: passo / 2 - 77, fontSize: 130, lineHeight: 1.18, color: CLARO, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{valor}{c.unidade ? <span style={{ ...dado, fontSize: 60, marginLeft: 14 }}>{c.unidade}</span> : null}</div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
