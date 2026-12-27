import React from 'react'
import { interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cabecalho, camposDeFundo, chegar, cores, corDosPilotos, MAO, Quadro, tempoDeVolta, useTelemetria, valorEm, type CamposDeFundo, type Medida } from '../../../horizontal/telemetria/desenho'

export const meta: MetaDaPeca = {
  nome: 'Gráfico de telemetria',
  descricao: 'Só no horizontal. Linha de velocidade (ou acelerador, freio, marcha, rotação) de até 3 pilotos ao longo de uma volta real, com um trecho destacado. Precisa de um arquivo de dados já buscado (campo "dados"); sem ele, não use.',
  motor: 'remotion',
  campos: {
    dados: { tipo: 'texto', rotulo: 'Arquivo de telemetria', padrao: '' },
    titulo: { tipo: 'texto', rotulo: 'Título', padrao: '' },
    medida: { tipo: 'opcao', rotulo: 'O que mostrar', padrao: 'velocidade', opcoes: ['velocidade', 'acelerador', 'freio', 'marcha', 'rotacao'] },
    de: { tipo: 'numero', rotulo: 'Começa em (% da volta)', padrao: 0 },
    ate: { tipo: 'numero', rotulo: 'Termina em (% da volta)', padrao: 100 },
    destaqueDe: { tipo: 'numero', rotulo: 'Destaque começa em (% da volta)', padrao: -1 },
    destaqueAte: { tipo: 'numero', rotulo: 'Destaque termina em (% da volta)', padrao: -1 },
    valorDoDestaque: { tipo: 'opcao', rotulo: 'Número do destaque', padrao: 'minima', opcoes: ['minima', 'maxima', 'nenhum'] },
    anotacao: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    cor1: { tipo: 'cor', rotulo: 'Cor do 1º piloto', padrao: '' },
    cor2: { tipo: 'cor', rotulo: 'Cor do 2º piloto', padrao: '' },
    cor3: { tipo: 'cor', rotulo: 'Cor do 3º piloto', padrao: '' },
    tempoEntrada: { tipo: 'numero', rotulo: 'Entrada', padrao: 0 },
    tempoTraco: { tipo: 'numero', rotulo: 'Linhas começam', padrao: 0.4 },
    tempoFimDoTraco: { tipo: 'numero', rotulo: 'Linhas terminam', padrao: 2.6 },
    tempoDestaque: { tipo: 'numero', rotulo: 'Destaque', padrao: 2.8 },
    ...camposDeFundo,
  },
}

type Campos = CamposDeFundo & {
  dados: string; titulo?: string; medida?: Medida; de?: number; ate?: number; destaqueDe?: number; destaqueAte?: number; valorDoDestaque?: 'minima' | 'maxima' | 'nenhum'
  anotacao?: string; cor1?: string; cor2?: string; cor3?: string; tempoEntrada?: number; tempoTraco?: number; tempoFimDoTraco?: number; tempoDestaque?: number
}

const MEDIDAS: Record<Medida, { nome: string; unidade: string; passo: number; piso?: number; teto?: number; degrau?: boolean }> = {
  velocidade: { nome: 'Velocidade', unidade: 'km/h', passo: 50 },
  acelerador: { nome: 'Acelerador', unidade: '%', passo: 25, piso: 0, teto: 100 },
  freio: { nome: 'Freio', unidade: '%', passo: 50, piso: 0, teto: 100, degrau: true },
  marcha: { nome: 'Marcha', unidade: '', passo: 1, piso: 1, teto: 8, degrau: true },
  rotacao: { nome: 'Rotação', unidade: 'rpm', passo: 2000 },
}
const X0 = 210
const X1 = 1810
const Y0 = 340
const Y1 = 900

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const dados = useTelemetria(campos.dados)
  if (!dados) return null
  const c = cores(identidade)
  const medida = MEDIDAS[campos.medida as Medida] ? (campos.medida as Medida) : 'velocidade'
  const m = MEDIDAS[medida]
  const de = Math.max(0, Math.min(99, campos.de ?? 0)) / 100
  const ate = Math.max(de + 0.01, Math.min(1, (campos.ate ?? 100) / 100))
  const pilotos = dados.pilotos
  const tintas = corDosPilotos(pilotos, c, [campos.cor1, campos.cor2, campos.cor3])

  // Pontos visíveis: as amostras da faixa e as duas pontas, calculadas entre as vizinhas.
  const linhas = pilotos.map((p) => {
    const d = p.serie.d
    const v = p.serie[medida]
    return [{ d: de, v: valorEm(d, v, de, m.degrau) }, ...d.map((x, i) => ({ d: x, v: v[i] })).filter((x) => x.d > de && x.d < ate), { d: ate, v: valorEm(d, v, ate, m.degrau) }]
  })
  const valores = linhas.flat().map((p) => p.v).filter((v): v is number => v !== null)
  const piso = m.piso ?? Math.floor(Math.min(...valores) / m.passo) * m.passo
  const teto = Math.max(piso + m.passo, m.teto ?? Math.ceil(Math.max(...valores) / m.passo) * m.passo)
  const x = (d: number) => X0 + ((d - de) / (ate - de)) * (X1 - X0)
  const y = (v: number) => Y1 - ((v - piso) / (teto - piso)) * (Y1 - Y0)
  const caminho = (pontos: { d: number; v: number | null }[]) => {
    let s = ''
    let solto = true
    for (const p of pontos) {
      if (p.v === null) { solto = true; continue } // amostra que faltou: a linha se interrompe
      s += solto ? `M${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}` : m.degrau ? `H${x(p.d).toFixed(1)}V${y(p.v).toFixed(1)}` : `L${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}`
      solto = false
    }
    return s
  }

  const entrada = campos.tempoEntrada ?? 0
  const entra = chegar(frame, fps, entrada)
  const t0 = campos.tempoTraco ?? 0.4
  const t1 = Math.max(t0 + 0.1, campos.tempoFimDoTraco ?? 2.6)
  const andou = interpolate(frame / fps, [t0, t1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const cabeca = de + (ate - de) * andou
  const correndo = andou > 0 && andou < 1

  const zonaDe = Math.max(de, (campos.destaqueDe ?? -1) / 100)
  const zonaAte = Math.min(ate, (campos.destaqueAte ?? -1) / 100)
  const temZona = (campos.destaqueDe ?? -1) >= 0 && zonaAte > zonaDe
  const zona = temZona ? chegar(frame, fps, campos.tempoDestaque ?? 2.8) : 0
  const extremo = campos.valorDoDestaque ?? 'minima'
  const achados = temZona && extremo !== 'nenhum' ? linhas.map((l) => {
    const dentro = l.filter((p): p is { d: number; v: number } => p.v !== null && p.d >= zonaDe && p.d <= zonaAte)
    return dentro.length ? dentro.reduce((a, b) => ((extremo === 'minima' ? b.v < a.v : b.v > a.v) ? b : a)) : null
  }) : []
  const marcasY = Array.from({ length: Math.round((teto - piso) / m.passo) + 1 }, (_, i) => piso + i * m.passo)
  const marcasX = [0, 0.25, 0.5, 0.75, 1].map((k) => de + (ate - de) * k)
  const meio = x((zonaDe + zonaAte) / 2)
  const caixa = Math.min(X1 - 200, Math.max(X0 + 200, meio))

  return (
    <Quadro campos={campos} quadros={quadros} dados={dados} c={c}>
      <Cabecalho titulo={campos.titulo} dados={dados} c={c} entra={entra} largura={1050} />
      <div style={{ position: 'absolute', right: 110, top: 64, opacity: entra, display: 'grid', gridTemplateColumns: 'auto auto auto', columnGap: 22, rowGap: 8, alignItems: 'center', fontSize: 44 }}>
        {pilotos.map((p, i) => (
          <React.Fragment key={p.sigla}>
            <svg width={64} height={10}><line x1={3} x2={61} y1={5} y2={5} stroke={tintas[i].cor} strokeWidth={8} strokeLinecap="round" strokeDasharray={tintas[i].partido ? '12 14' : undefined} /></svg>
            <span>{p.sigla}</span>
            <span style={{ color: c.apoio, textAlign: 'right' }}>{tempoDeVolta(p.tempo)}</span>
          </React.Fragment>
        ))}
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs><clipPath id="ate-a-cabeca"><rect x={X0 - 10} y={0} width={Math.max(0, x(cabeca) - X0 + 10)} height={1080} /></clipPath></defs>
        <g opacity={entra}>
          {marcasY.map((v) => (
            <g key={v}>
              <line x1={X0} x2={X0 + (X1 - X0) * entra} y1={y(v)} y2={y(v)} stroke={c.grade} strokeWidth={2} />
              <text x={X0 - 22} y={y(v) + 11} textAnchor="end" fontSize={32} fill={c.apoio}>{v.toLocaleString('pt-BR')}</text>
            </g>
          ))}
          {marcasX.map((d, i) => <text key={i} x={x(d)} y={Y1 + 48} textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'} fontSize={32} fill={c.apoio}>{`${(d * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%${i === 4 ? ' da volta' : ''}`}</text>)}
          <text x={X0} y={Y0 - 28} fontSize={32} fill={c.apoio}>{m.nome}{m.unidade ? ` (${m.unidade})` : ''}</text>
        </g>
        {temZona ? (
          <g opacity={zona}>
            <rect x={x(zonaDe)} width={x(zonaAte) - x(zonaDe)} y={Y1 - (Y1 - Y0) * zona} height={(Y1 - Y0) * zona} fill={c.destaque} opacity={0.16} />
            <line x1={x(zonaDe)} x2={x(zonaDe)} y1={Y0} y2={Y1} stroke={c.destaque} strokeWidth={3} />
            <line x1={x(zonaAte)} x2={x(zonaAte)} y1={Y0} y2={Y1} stroke={c.destaque} strokeWidth={3} />
          </g>
        ) : null}
        <g clipPath="url(#ate-a-cabeca)">
          {linhas.map((l, i) => <path key={i} d={caminho(l)} fill="none" stroke={tintas[i].cor} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={tintas[i].partido ? '14 12' : undefined} />).reverse()}
        </g>
        {correndo ? pilotos.map((p, i) => {
          const v = valorEm(p.serie.d, p.serie[medida], cabeca, m.degrau)
          return v === null ? null : <circle key={p.sigla} cx={x(cabeca)} cy={y(v)} r={11} fill={tintas[i].cor} stroke={c.fundo} strokeWidth={3} />
        }) : null}
        {achados.map((a, i) => (a ? <circle key={i} cx={x(a.d)} cy={y(a.v)} r={11 * zona} fill={tintas[i].cor} stroke={c.fundo} strokeWidth={3} /> : null))}
      </svg>
      {temZona && (achados.some(Boolean) || campos.anotacao) ? (
        <div style={{ position: 'absolute', left: caixa, top: Y0 - 8, transform: `translate(-50%, ${-100 + (1 - zona) * 12}%)`, opacity: zona, textAlign: 'center', whiteSpace: 'nowrap' }}>
          {campos.anotacao ? <div style={{ fontFamily: MAO, fontStretch: 'normal', fontWeight: 700, fontSize: 42, lineHeight: 1.6 }}>{campos.anotacao}</div> : null}
          {achados.some(Boolean) ? (
            <div style={{ display: 'inline-flex', gap: 26, background: c.texto, color: c.fundo, padding: '6px 20px', fontSize: 38 }}>
              {achados.map((a, i) => (a ? <span key={i}>{pilotos[i].sigla} {Math.round(a.v).toLocaleString('pt-BR')}{i === achados.length - 1 && m.unidade ? ` ${m.unidade}` : ''}</span> : null))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Quadro>
  )
}
