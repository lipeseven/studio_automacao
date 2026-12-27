import React from 'react'
import { interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cabecalho, camposDeFundo, chegar, cores, corDosPilotos, GIGANTE, MAO, misturar, Quadro, tempoDeVolta, useTelemetria, valorEm, type CamposDeFundo } from '../../../horizontal/telemetria/desenho'

export const meta: MetaDaPeca = {
  nome: 'Traçado da volta',
  descricao: 'Só no horizontal. Desenho da pista pela posição real do carro numa volta, colorido pela velocidade, com o velocímetro correndo e um trecho destacado. Precisa de um arquivo de dados já buscado (campo "dados"); sem ele, não use.',
  motor: 'remotion',
  campos: {
    dados: { tipo: 'texto', rotulo: 'Arquivo de telemetria', padrao: '' },
    titulo: { tipo: 'texto', rotulo: 'Título', padrao: '' },
    piloto: { tipo: 'texto', rotulo: 'Piloto (sigla)', padrao: '' },
    todos: { tipo: 'booleano', rotulo: 'Mostrar os outros pilotos', padrao: false },
    rotacao: { tipo: 'numero', rotulo: 'Giro do desenho (graus)', padrao: 0 },
    destaqueDe: { tipo: 'numero', rotulo: 'Destaque começa em (% da volta)', padrao: -1 },
    destaqueAte: { tipo: 'numero', rotulo: 'Destaque termina em (% da volta)', padrao: -1 },
    anotacao: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    tempoEntrada: { tipo: 'numero', rotulo: 'Entrada', padrao: 0 },
    tempoVolta: { tipo: 'numero', rotulo: 'Volta começa', padrao: 0.5 },
    tempoFimDaVolta: { tipo: 'numero', rotulo: 'Volta termina', padrao: 5 },
    tempoDestaque: { tipo: 'numero', rotulo: 'Destaque', padrao: 2 },
    ...camposDeFundo,
  },
}

type Campos = CamposDeFundo & {
  dados: string; titulo?: string; piloto?: string; todos?: boolean; rotacao?: number; destaqueDe?: number; destaqueAte?: number; anotacao?: string
  tempoEntrada?: number; tempoVolta?: number; tempoFimDaVolta?: number; tempoDestaque?: number
}

const AREA = { x: 760, y: 130, l: 1040, a: 800 }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const dados = useTelemetria(campos.dados)
  if (!dados) return null
  const c = cores(identidade)
  const tintas = corDosPilotos(dados.pilotos, c)
  const sigla = (campos.piloto ?? '').trim().toUpperCase()
  const qual = sigla ? dados.pilotos.findIndex((p) => p.sigla === sigla) : 0
  if (qual < 0) throw new Error(`O piloto "${sigla}" não está no arquivo de telemetria desta cena.`)
  const p = dados.pilotos[qual]

  // A pista cabe inteira na área, na proporção real. O y da OpenF1 cresce para cima.
  const giro = ((campos.rotacao ?? 0) * Math.PI) / 180
  const girar = (x: number, y: number) => ({ x: x * Math.cos(giro) - y * Math.sin(giro), y: -(x * Math.sin(giro) + y * Math.cos(giro)) })
  const soltos = p.pista.x.map((x, i) => girar(x, p.pista.y[i]))
  const [minX, maxX] = [Math.min(...soltos.map((q) => q.x)), Math.max(...soltos.map((q) => q.x))]
  const [minY, maxY] = [Math.min(...soltos.map((q) => q.y)), Math.max(...soltos.map((q) => q.y))]
  const escala = Math.min(AREA.l / (maxX - minX), AREA.a / (maxY - minY))
  const naTela = (q: { x: number; y: number }) => ({ x: AREA.x + AREA.l / 2 + (q.x - (minX + maxX) / 2) * escala, y: AREA.y + AREA.a / 2 + (q.y - (minY + maxY) / 2) * escala })
  const pontos = soltos.map(naTela)
  const inteiro = `M${pontos.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`

  const entra = chegar(frame, fps, campos.tempoEntrada ?? 0)
  const t0 = campos.tempoVolta ?? 0.5
  const t1 = Math.max(t0 + 0.1, campos.tempoFimDaVolta ?? 5)
  const agora = interpolate(frame / fps, [t0, t1], [0, p.tempo], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const velocidade = valorEm(p.serie.t, p.serie.velocidade, agora) ?? 0
  // Uma cor só, do apagado (devagar) ao destaque (rápido).
  const lento = misturar(c.fundo, c.destaque, 0.28)
  const corDa = (v: number) => misturar(lento, c.destaque, (v - p.minima) / Math.max(1, p.maxima - p.minima))
  const onde = (q: typeof p, t: number) => naTela(girar(valorEm(q.pista.t, q.pista.x, t) ?? 0, valorEm(q.pista.t, q.pista.y, t) ?? 0))

  const temZona = (campos.destaqueDe ?? -1) >= 0 && (campos.destaqueAte ?? -1) > (campos.destaqueDe ?? -1)
  const zona = temZona ? chegar(frame, fps, campos.tempoDestaque ?? 2) : 0
  const naZona = temZona ? pontos.filter((_, i) => { const d = (valorEm(p.serie.t, p.serie.d, p.pista.t[i]) ?? 0) * 100; return d >= campos.destaqueDe! && d <= campos.destaqueAte! }) : []
  const meio = naZona[Math.floor(naZona.length / 2)]
  // A anotação sai para fora da pista, do lado oposto ao centro do desenho.
  const centro = { x: AREA.x + AREA.l / 2, y: AREA.y + AREA.a / 2 }
  const lado = meio && meio.x < centro.x ? -1 : 1
  const outros = !campos.todos ? [] : dados.pilotos.map((q, i) => ({ q, i })).filter(({ i }) => i !== qual)
  const largada = pontos[0]
  const rumo = Math.atan2(pontos[1].y - largada.y, pontos[1].x - largada.x)

  return (
    <Quadro campos={campos} quadros={quadros} dados={dados} c={c}>
      <Cabecalho titulo={campos.titulo} dados={dados} c={c} entra={entra} largura={760} />
      <div style={{ position: 'absolute', left: 110, bottom: 250, opacity: entra }}>
        <div style={{ fontFamily: GIGANTE, fontWeight: 400, fontStretch: 'normal', fontSize: 260, lineHeight: 0.95 }}>{Math.round(velocidade)}</div>
        <div style={{ fontSize: 48, color: c.apoio }}>km/h</div>
        <div style={{ fontSize: 48, marginTop: 26 }}>{p.sigla} <span style={{ marginLeft: 14 }}>{tempoDeVolta(agora)}</span></div>
      </div>
      <div style={{ position: 'absolute', left: 110, bottom: 130, opacity: entra, fontSize: 30, color: c.apoio, display: 'flex', alignItems: 'center', gap: 16 }}>
        <span>{p.minima}</span>
        <span style={{ width: 300, height: 14, borderRadius: 7, background: `linear-gradient(90deg, ${lento}, ${c.destaque})` }} />
        <span>{p.maxima} km/h</span>
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={inteiro} fill="none" stroke={c.grade} strokeWidth={22} strokeLinejoin="round" opacity={entra} />
        {naZona.length > 1 ? <path d={`M${naZona.map((q) => `${q.x} ${q.y}`).join('L')}`} fill="none" stroke={c.texto} strokeWidth={34} strokeLinejoin="round" strokeLinecap="round" opacity={zona} /> : null}
        {pontos.slice(1).map((q, i) => {
          const [ta, tb] = [p.pista.t[i], p.pista.t[i + 1]]
          if (agora <= ta) return null
          const fim = agora >= tb ? q : onde(p, agora)
          return <line key={i} x1={pontos[i].x} y1={pontos[i].y} x2={fim.x} y2={fim.y} stroke={corDa(valorEm(p.serie.t, p.serie.velocidade, (ta + tb) / 2) ?? p.minima)} strokeWidth={14} strokeLinecap="round" />
        })}
        <line x1={largada.x - Math.sin(rumo) * 26} y1={largada.y + Math.cos(rumo) * 26} x2={largada.x + Math.sin(rumo) * 26} y2={largada.y - Math.cos(rumo) * 26} stroke={c.texto} strokeWidth={6} opacity={entra} />
        {[...outros, { q: p, i: qual }].map(({ q, i }) => {
          const l = onde(q, Math.min(agora, q.tempo))
          const chave = i === qual
          return (
            <g key={q.sigla} opacity={entra}>
              <circle cx={l.x} cy={l.y} r={chave ? 17 : 13} fill={tintas[i].cor} stroke={c.texto} strokeWidth={4} />
              {outros.length ? <text x={l.x + 28} y={l.y + (chave ? -14 : 38)} fontSize={34} fill={c.texto} stroke={c.fundo} strokeWidth={8} strokeLinejoin="round" paintOrder="stroke">{q.sigla}</text> : null}
            </g>
          )
        })}
      </svg>
      {campos.anotacao && meio ? <div style={{ position: 'absolute', left: meio.x + lado * 44, top: meio.y, transform: `translate(${lado < 0 ? '-100%' : '0'}, -50%)`, opacity: zona, whiteSpace: 'nowrap', fontFamily: MAO, fontStretch: 'normal', fontWeight: 700, fontSize: 42, textShadow: `0 0 14px ${c.fundo}` }}>{campos.anotacao}</div> : null}
    </Quadro>
  )
}
