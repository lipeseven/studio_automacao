import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const Txt = ({ x, y, s, p = 1, o = 1, cor = '#fff', g = 0, children }: any) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${g}deg) scale(${p})`, opacity: o, fontSize: s, fontWeight: 700, color: cor, whiteSpace: 'nowrap', lineHeight: 1, ...borda(s / 16) }}>{children}</div>
)

export const meta: MetaDaPeca = {
  nome: 'Posto vazio',
  descricao: 'O lugar vago é personagem: um contorno tracejado de pessoa se desenha no cenário, o recorte da pessoa se encaixa nele e depois vai embora, deixando o contorno vazio. Para anunciar saída, demissão ou ausência.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Cenário' },
    zoomDe: num('Zoom inicial', 1.04), zoomAte: num('Zoom final', 1.24), focoX: num('Foco X', 0.3), focoY: num('Foco Y', 0.7), focoXAte: num('Foco X final', 0.62), focoYAte: num('Foco Y final', 0.6),
    pessoa: { tipo: 'imagem', rotulo: 'Pessoa (foto a recortar)' },
    recorte: txt('Contorno da pessoa (caminho em 640x360)', 'M190,362 L200,305 Q214,265 262,236 Q262,215 262,206 Q240,196 238,165 Q229,130 236,88 Q250,40 312,31 Q362,34 381,86 Q388,140 378,164 Q408,176 408,190 Q470,210 502,244 Q530,290 548,362 Z'),
    texto1: txt('Primeira palavra', 'VICE'), tempo1: num('Primeira palavra em (s)', 0),
    texto2: txt('Segunda palavra', 'SEM CHEFE'), tempo2: num('Contorno e segunda palavra em (s)', 0.62),
    data: txt('Data na folha', '14 DEZ 2026'), tempoData: num('Folha da data em (s)', 1.26),
    nome: txt('Nome da pessoa', 'FRED VASSEUR'), cargo: txt('Cargo', 'chefe da Ferrari'), tempoPessoa: num('Pessoa chega em (s)', 4.72),
    golpe: txt('Palavra do golpe', 'DEMISSÃO'), tempoGolpe: num('Golpe em (s)', 7.52), tempoSaida: num('Pessoa vai embora em (s)', 8.24),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.2, focoY: 0.6 })
  const K = 2.55
  const chega = bate(t, c.tempoPessoa, 0.7)
  const s = r(t, c.tempoSaida, c.tempoSaida + 0.85)
  const vai = s * s * (2.6 * s - 1.6) // recua um pouco antes de partir
  const troca = suave(t, c.tempoPessoa - 0.05, c.tempoPessoa + 0.4)
  const golpe = bate(t, c.tempoGolpe, 0.5)
  const tremor = Math.sin((t - c.tempoGolpe) * 60) * 14 * (t > c.tempoGolpe ? Math.exp(-(t - c.tempoGolpe) * 9) : 0)
  const desenho = suave(t, c.tempo2, c.tempo2 + 1.3)
  const caixa = { position: 'absolute' as const, left: 600 - 370 * K, top: 1088 - 360 * K, width: 640, height: 360, transformOrigin: '0 0' }
  const paralaxe = Math.sin(t * 0.7) * 10
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateY(${tremor}px) scale(1.03)` }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(20,22,28,.72), rgba(20,22,28,.25) 60%, rgba(20,22,28,.55))', opacity: 0.75 + 0.25 * troca }} />
        <AbsoluteFill style={{ background: '#14161C', opacity: 0.45 * r(t, c.tempoGolpe, c.tempoGolpe + 0.3) }} />
      </AbsoluteFill>

      <div style={{ opacity: 1 - troca, transform: `translateX(${troca * 160}px)` }}>
        <Txt x={1430} y={270} s={210} p={c.tempo1 <= 0 ? 1 : bate(t, c.tempo1, 0.5)}>{c.texto1}</Txt>
        <Txt x={1430} y={470} s={140} cor={V} p={bate(t, c.tempo2, 0.5)}>{c.texto2}</Txt>
        <div style={{ position: 'absolute', left: 1180, top: 640, width: 520, height: 210, background: '#F1ECDF', color: '#14161C', borderTop: `44px solid ${V}`, boxShadow: '0 18px 40px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 76, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateY(${(1 - bate(t, c.tempoData, 0.7)) * 620}px) rotate(${-3 + Math.sin(t * 1.6) * 0.8}deg)` }}>{c.data}</div>
      </div>

      <div style={{ transform: `translateX(${tremor}px)` }}>
        <Txt x={1430} y={430} s={104} p={bate(t, c.tempoPessoa + 0.1, 0.55)}>{c.nome}</Txt>
        <Txt x={1430} y={545} s={62} p={bate(t, c.tempoPessoa + 1.38, 0.5)}>{c.cargo}</Txt>
        <Txt x={1400} y={760} s={168} g={-4} cor={V} p={golpe} o={r(t, c.tempoGolpe, c.tempoGolpe + 0.08)}>{c.golpe}</Txt>
      </div>

      <div style={{ ...caixa, transform: `translateX(${paralaxe}px) scale(${K})` }}>
        <svg width={640} height={364} viewBox="0 0 640 364" style={{ position: 'absolute', overflow: 'visible' }}>
          <mask id="posto-traco" maskUnits="userSpaceOnUse" x={0} y={-20} width={640} height={420}><path d={c.recorte} fill="none" stroke="#fff" strokeWidth={14} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - desenho} /></mask>
          <path d={c.recorte} fill={`rgba(20,22,28,${0.4 * desenho})`} />
          <g mask="url(#posto-traco)">
            <path d={c.recorte} fill="none" stroke="#000" strokeWidth={6} strokeDasharray="13 8" />
            <path d={c.recorte} fill="none" stroke={A} strokeWidth={3.4} strokeDasharray="13 8" />
          </g>
        </svg>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 640, height: 364, transform: `translate(${-vai * 640}px, ${(1 - chega) * 400}px) rotate(${-vai * 5}deg)`, transformOrigin: '370px 360px', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))' }}>
          <div style={{ position: 'absolute', width: 640, height: 364, clipPath: `path('${c.recorte}')` }}>
            <Img src={staticFile(c.pessoa)} style={{ width: 640, height: 364, objectFit: 'cover' }} />
          </div>
          <svg width={640} height={364} viewBox="0 0 640 364" style={{ position: 'absolute', overflow: 'visible' }}><path d={c.recorte} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" /></svg>
        </div>
      </div>
    </AbsoluteFill>
  )
}
