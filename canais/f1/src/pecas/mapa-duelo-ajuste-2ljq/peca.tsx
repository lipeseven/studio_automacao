import React from 'react'
import { Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cabecalho, camposDeFundo, chegar, cores, corDosPilotos, GIGANTE, Quadro, tempoDeVolta, useTelemetria, valorEm, type CamposDeFundo } from '../../../horizontal/telemetria/desenho'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Mapa do duelo',
  descricao: 'Só no horizontal. Dois pilotos no traçado real da pista. No modo "duelo", cada trecho ganha a cor de quem passou mais rápido; no modo "setores", os três setores acendem um a um com a diferença. Precisa de um arquivo de telemetria com dois pilotos.',
  motor: 'remotion',
  campos: {
    dados: { tipo: 'texto', rotulo: 'Arquivo de telemetria', padrao: '' },
    titulo: { tipo: 'texto', rotulo: 'Título', padrao: '' },
    modo: { tipo: 'opcao', rotulo: 'O que o mapa mostra', padrao: 'duelo', opcoes: ['duelo', 'setores'] },
    tema: { tipo: 'opcao', rotulo: 'Página', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    rotacao: N('Giro do desenho (graus)', 0),
    nota: { tipo: 'texto', rotulo: 'Tarja', padrao: '' },
    tempoVolta: N('Volta começa', 0.4),
    tempoFimDaVolta: N('Volta termina', 4),
    tempoSetor1: N('Setor 1 acende', 1),
    tempoSetor2: N('Setor 2 acende', 2.5),
    tempoSetor3: N('Setor 3 acende', 4),
    tempoNota: N('Tarja entra', 2),
    ...camposDeFundo,
  },
}

type Campos = CamposDeFundo & {
  dados: string; titulo?: string; modo?: string; tema?: string; rotacao?: number; nota?: string
  tempoVolta?: number; tempoFimDaVolta?: number; tempoSetor1?: number; tempoSetor2?: number; tempoSetor3?: number; tempoNota?: number
}

const AREA = { x: 860, y: 130, l: 940, a: 800 }
const FATIAS = 40 // pedaços da volta em que as velocidades são comparadas
const AMOSTRAS = 6
const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const dados = useTelemetria(campos.dados)
  if (!dados) return null
  if (dados.pilotos.length < 2) throw new Error('O mapa do duelo precisa de dois pilotos no arquivo de telemetria.')
  const c = cores(campos.tema === 'escuro' ? { ...identidade, paleta: { ...identidade.paleta, fundo: '#17191C', texto: '#F4F1EA' } } : identidade)
  const [a, b] = dados.pilotos
  const tintas = corDosPilotos([a, b], c)
  const emSetores = campos.modo === 'setores'

  const giro = ((campos.rotacao ?? 0) * Math.PI) / 180
  const girar = (x: number, y: number) => ({ x: x * Math.cos(giro) - y * Math.sin(giro), y: -(x * Math.sin(giro) + y * Math.cos(giro)) })
  const soltos = a.pista.x.map((x, i) => girar(x, a.pista.y[i]))
  const [minX, maxX] = [Math.min(...soltos.map((q) => q.x)), Math.max(...soltos.map((q) => q.x))]
  const [minY, maxY] = [Math.min(...soltos.map((q) => q.y)), Math.max(...soltos.map((q) => q.y))]
  const escala = Math.min(AREA.l / (maxX - minX), AREA.a / (maxY - minY))
  const centro = { x: AREA.x + AREA.l / 2, y: AREA.y + AREA.a / 2 }
  const naTela = (q: { x: number; y: number }) => ({ x: centro.x + (q.x - (minX + maxX) / 2) * escala, y: centro.y + (q.y - (minY + maxY) / 2) * escala })
  const pontos = soltos.map(naTela)
  const caminho = (lista: { x: number; y: number }[]) => `M${lista.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}`
  const onde = (q: typeof a, t: number) => naTela(girar(valorEm(q.pista.t, q.pista.x, t) ?? 0, valorEm(q.pista.t, q.pista.y, t) ?? 0))

  // Quem passou mais rápido em cada fatia: média da velocidade dos dois nos mesmos pontos da pista.
  const media = (p: typeof a, n: number) => {
    let soma = 0
    for (let i = 0; i < AMOSTRAS; i++) soma += valorEm(p.serie.d, p.serie.velocidade, (n + (i + 0.5) / AMOSTRAS) / FATIAS) ?? 0
    return soma / AMOSTRAS
  }
  const vence = emSetores ? [] : Array.from({ length: FATIAS }, (_, n) => (media(a, n) >= media(b, n) ? 0 : 1))

  const entra = chegar(frame, fps, 0)
  const t0 = campos.tempoVolta ?? 0.4
  const t1 = Math.max(t0 + 0.1, campos.tempoFimDaVolta ?? 4)
  const agora = interpolate(frame / fps, [t0, t1], [0, a.tempo], K)

  const s = (a as typeof a & { setores?: number[] }).setores
  const sb = (b as typeof b & { setores?: number[] }).setores
  if (emSetores && (!s || !sb)) throw new Error('O arquivo de telemetria não tem os tempos dos setores.')
  const tempos = [campos.tempoSetor1 ?? 1, campos.tempoSetor2 ?? 2.5, campos.tempoSetor3 ?? 4]
  const setores = !emSetores ? [] : [0, 1, 2].map((n) => {
    const de = s!.slice(0, n).reduce((x, y) => x + y, 0)
    const ate = n === 2 ? a.tempo : de + s![n]
    const k = interpolate(frame / fps, [tempos[n], tempos[n] + 0.9], [0, 1], { ...K, easing: Easing.inOut(Easing.cubic) })
    const fim = de + (ate - de) * k
    const lista = [onde(a, de), ...pontos.filter((_, i) => a.pista.t[i] > de && a.pista.t[i] < fim), onde(a, fim)]
    return { n, k, lista, meio: onde(a, (de + ate) / 2), dif: s![n] - sb![n] }
  })
  // A câmera se inclina para o setor que está sendo falado.
  let [vx, vy] = [0, 0]
  for (const q of setores) { vx += (q.meio.x - centro.x - vx) * q.k; vy += (q.meio.y - centro.y - vy) * q.k }
  const perto = setores.length ? 1 + 0.1 * setores[0].k : 1

  const nota = campos.nota ? chegar(frame, fps, campos.tempoNota ?? 2, 0.5) : 0
  const largada = pontos[0]
  const rumo = Math.atan2(pontos[1].y - largada.y, pontos[1].x - largada.x)
  return (
    <Quadro campos={campos} quadros={quadros} dados={dados} c={c}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${centro.x - vx * 0.18} ${centro.y - vy * 0.18}) scale(${perto}) translate(${-centro.x} ${-centro.y})`}>
          <path d={`${caminho(pontos)}Z`} fill="none" stroke={c.grade} strokeWidth={24} strokeLinejoin="round" opacity={entra} />
          {emSetores ? setores.map((q) => (q.k > 0 ? <path key={q.n} d={caminho(q.lista)} fill="none" stroke={tintas[q.dif <= 0 ? 0 : 1].cor} strokeWidth={18} strokeLinejoin="round" strokeLinecap="butt" /> : null)) : pontos.slice(1).map((q, i) => {
            const [ta, tb] = [a.pista.t[i], a.pista.t[i + 1]]
            if (agora <= ta) return null
            const fim = agora >= tb ? q : onde(a, agora)
            const d = valorEm(a.serie.t, a.serie.d, (ta + tb) / 2) ?? 0
            return <line key={i} x1={pontos[i].x} y1={pontos[i].y} x2={fim.x} y2={fim.y} stroke={tintas[vence[Math.min(FATIAS - 1, Math.max(0, Math.floor(d * FATIAS)))]].cor} strokeWidth={18} strokeLinecap="round" />
          })}
          <line x1={largada.x - Math.sin(rumo) * 28} y1={largada.y + Math.cos(rumo) * 28} x2={largada.x + Math.sin(rumo) * 28} y2={largada.y - Math.cos(rumo) * 28} stroke={c.texto} strokeWidth={6} opacity={entra} />
          {emSetores ? null : [b, a].map((p, i) => { const l = onde(p, Math.min(agora, p.tempo)); return <circle key={p.sigla} cx={l.x} cy={l.y} r={17} fill={tintas[1 - i].cor} stroke={c.texto} strokeWidth={5} opacity={entra} /> })}
        </g>
      </svg>
      <Cabecalho titulo={campos.titulo} dados={dados} c={c} entra={entra} largura={740} />
      {emSetores ? (
        <div style={{ position: 'absolute', left: 110, top: 390, width: 640 }}>
          <div style={{ fontSize: 42, lineHeight: 1.2, color: c.apoio, opacity: entra }}>{a.sigla} em relação a {b.sigla}, em segundos</div>
          {setores.map((q) => (
            <div key={q.n} style={{ display: 'flex', alignItems: 'center', gap: 28, height: 150, opacity: Math.min(1, q.k * 2), transform: `translateX(${(1 - q.k) * -50}px)` }}>
              <span style={{ width: 16, height: 112, background: tintas[q.dif <= 0 ? 0 : 1].cor }} />
              <span style={{ width: 170, fontSize: 48 }}>Setor {q.n + 1}</span>
              <span style={{ fontFamily: GIGANTE, fontWeight: 400, fontStretch: 'normal', fontSize: 116, lineHeight: 1.18, whiteSpace: 'nowrap' }}>{q.dif > 0 ? '+' : '−'}{Math.abs(q.dif).toFixed(3).replace('.', ',')}</span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ position: 'absolute', left: 110, top: 400, width: 680, opacity: entra }}>
          {[a, b].map((p, i) => (
            <div key={p.sigla} style={{ display: 'flex', alignItems: 'center', gap: 28, height: 140 }}>
              <span style={{ width: 16, height: 108, background: tintas[i].cor }} />
              <span style={{ width: 200, fontFamily: GIGANTE, fontWeight: 400, fontStretch: 'normal', fontSize: 100, lineHeight: 1.18 }}>{p.sigla}</span>
              <span style={{ fontSize: 76, whiteSpace: 'nowrap' }}>{tempoDeVolta(p.tempo)}</span>
            </div>
          ))}
          <div style={{ fontSize: 40, lineHeight: 1.25, marginTop: 24, color: c.apoio }}>A cor é de quem estava mais rápido em cada trecho</div>
        </div>
      )}
      {campos.nota ? <div style={{ position: 'absolute', left: 110, bottom: 110, fontSize: 60, lineHeight: 1.2, padding: '8px 26px', background: identidade.paleta.destaque, color: '#fff', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)` }}>{campos.nota}</div> : null}
    </Quadro>
  )
}
