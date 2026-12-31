import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Guerreira, mix, num, pag, Pagina, Pt, Quadro, quica, rnd, suave, Traco, useArte, useCena } from '../nega-pergunta-c09/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Ascendido de energia em pedras e correntes',
  descricao: 'Guerreiros marcham ao lado do quadro do personagem até dar de cara com um Ascendido de energia azul, enorme, que se ergue atrás de uma cidade; na palavra, o sarcófago de pedra que o cobre se parte e as correntes seguram os pedaços no ar; depois as mãos dele descem sobre a cidade.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoMarcham: num('Os guerreiros entram em (s)', 0.26), tempoErgue: num('O Ascendido se ergue em (s)', 2.42),
    tempoQuebra: num('O sarcófago se parte em (s)', 3.9), tempoToma: num('Ele toma a cidade em (s)', 4.92),
    corEnergia: cor('Cor da energia', '#2F9BFF'), corEnergiaFunda: cor('Cor da borda da energia', '#1440C4'),
    corPedra: cor('Cor das pedras', '#BDB094'), corCorrente: cor('Cor das correntes', '#687083'),
  },
}

// Placas do sarcófago: (x, y) fechado, (dx, dy, giro) quando se parte. Desenhadas em volta do próprio centro.
type Placa = { d: string; x: number; y: number; dx: number; dy: number; giro: number; racha: string; ouro?: string }
const ESPIRAL = 'M -30 24 L -34 -22 L 26 -26 L 28 16 L -12 18 L -13 -5 L 9 -7'
const PLACAS: Placa[] = [
  { d: 'M -88 -50 L -52 -56 L -44 -46 L -18 -66 L 62 -48 L 74 8 L 52 28 L 40 66 L -30 58 L -70 22 Z', x: -85, y: -70, dx: -36, dy: -14, giro: -9, racha: 'M 62 -20 L 38 -8 L 44 14 L 14 30 L 18 58', ouro: ESPIRAL },
  { d: 'M -66 -50 L 10 -62 L 30 -50 L 44 -60 L 86 -46 L 72 20 L 28 52 L -44 66 L -58 40 L -76 10 Z', x: 85, y: -76, dx: 40, dy: -8, giro: 8, racha: 'M 14 -60 L 4 -30 L 24 -12 L 2 12 L 10 34 L -12 58 M 24 -12 L 54 -4' },
  { d: 'M -58 -28 L -8 -44 L 4 -34 L 56 -30 L 38 30 L 4 52 L -36 34 Z', x: 2, y: 30, dx: 4, dy: 34, giro: 6, racha: 'M -52 -14 L -26 -6 L -30 14 L -8 22 L -4 44', ouro: 'M -8 -16 L 12 -18 L 26 -4 L 12 14' },
  { d: 'M -42 -34 L 28 -28 L 24 -8 L 38 30 L -8 46 L -36 22 Z', x: -46, y: 112, dx: -50, dy: 16, giro: -15, racha: 'M -34 -8 L -10 -2 L -14 18 L 8 32' },
  { d: 'M -32 -30 L 40 -38 L 36 20 L 14 30 L 4 48 L -36 28 Z', x: 46, y: 118, dx: 52, dy: 20, giro: 13, racha: 'M 34 -12 L 12 -4 L 16 14 L -6 24', ouro: 'M -20 -14 L 2 -18 M -22 0 L -4 -4' },
  { d: 'M -76 16 L -66 -14 L -50 -16 L -44 -44 L 6 -58 L 62 -30 L 66 22 L 18 42 L -30 34 Z', x: -200, y: -132, dx: -26, dy: -30, giro: -12, racha: 'M 2 -54 L -8 -28 L 12 -14 L -4 10 L 6 36' },
  { d: 'M -64 -28 L -8 -60 L 48 -46 L 60 -18 L 78 14 L 34 34 L 22 24 L -16 44 L -68 22 Z', x: 200, y: -136, dx: 28, dy: -26, giro: 13, racha: 'M 58 -20 L 36 -14 L 40 6 L 22 22', ouro: ESPIRAL },
  { d: 'M -28 -46 L 22 -40 L 30 8 L 8 52 L -10 34 L -30 20 Z', x: -30, y: 212, dx: -46, dy: 8, giro: -17, racha: 'M 24 -16 L 2 -10 L 8 12 L -10 28' },
  { d: 'M -20 -44 L 30 -48 L 26 14 L 6 26 L -6 54 L -28 6 Z', x: 28, y: 262, dx: 50, dy: 8, giro: 18, racha: 'M -22 -12 L 0 -8 L -4 12 L 12 16' },
]
const ANTEBRACOS = [
  { d: 'M -68 -28 L -30 -40 L -20 -30 L 52 -34 L 70 6 L 34 36 L -50 30 Z', racha: 'M -20 -28 L -12 -6 L -30 8 L -22 28' },
  { d: 'M -64 -34 L 14 -42 L 62 -26 L 66 12 L 24 32 L 12 24 L -56 34 Z', racha: 'M 16 -38 L 8 -14 L 28 2 L 18 26' },
]
const LASCA = 'M -15 -11 L 13 -14 L 18 5 L -3 16 Z'

type Pos = { x: number; y: number; r: number }
const grau = Math.PI / 180
const preso = (p: Pos, ax: number, ay: number): Pt => {
  const c = Math.cos(p.r * grau), s = Math.sin(p.r * grau)
  return [p.x + ax * c - ay * s, p.y + ax * s + ay * c]
}

function Pedra({ p, d, racha, ouro, fundo, brilho }: { p: Pos; d: string; racha: string; ouro?: string; fundo: string; brilho: number }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.r})`} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d={d} transform="translate(5 10)" fill="#746A57" stroke="#111" strokeWidth={9} />
      <path d={d} fill={fundo} stroke="#111" strokeWidth={8} />
      {ouro ? <><path d={ouro} stroke="#5E4C27" strokeWidth={12} /><path d={ouro} stroke="#C39A45" strokeWidth={6} strokeDasharray="38 7 21 5" /></> : null}
      <path d={racha} stroke="#2B261E" strokeWidth={8} />
      <path d={racha} stroke="#9BE8FF" strokeWidth={3.5} opacity={brilho} />
    </g>
  )
}

// Corrente de ferro com número fixo de elos e comprimento próprio: frouxa faz barriga, esticada fica reta.
function Elos({ de, ate, n, comp, ferro, vibra = 0 }: { de: Pt; ate: Pt; n: number; comp: number; ferro: string; vibra?: number }) {
  const dx = ate[0] - de[0], dy = ate[1] - de[1], dist = Math.hypot(dx, dy) || 1
  const barriga = Math.sqrt(Math.max(0, comp * comp - dist * dist))
  const cx = (de[0] + ate[0]) / 2 - (dy / dist) * vibra, cy = (de[1] + ate[1]) / 2 + barriga + (dx / dist) * vibra
  const rx = (Math.max(dist, comp) / n) * 0.62
  return (
    <g fill="none">
      {Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n, u = 1 - t
        const x = u * u * de[0] + 2 * u * t * cx + t * t * ate[0], y = u * u * de[1] + 2 * u * t * cy + t * t * ate[1]
        const ang = Math.atan2(u * (cy - de[1]) + t * (ate[1] - cy), u * (cx - de[0]) + t * (ate[0] - cx)) / grau
        const ry = i % 2 ? 3 : 12
        return <g key={i} transform={`translate(${x} ${y}) rotate(${ang})`}><ellipse rx={rx} ry={ry} stroke="#111" strokeWidth={15} /><ellipse rx={rx} ry={ry} stroke={ferro} strokeWidth={7.5} /></g>
      })}
    </g>
  )
}

// Raio que ondula de forma contínua entre dois pontos.
function Raio({ de, ate, T, semente, o, funda, amp = 20 }: { de: Pt; ate: Pt; T: number; semente: number; o: number; funda: string; amp?: number }) {
  if (o <= 0) return null
  const dx = ate[0] - de[0], dy = ate[1] - de[1], dist = Math.hypot(dx, dy) || 1, n = 7
  const d = Array.from({ length: n + 1 }, (_, j) => {
    const t = j / n, f = j === 0 || j === n ? 0 : (j % 2 ? 1 : -1) * amp * (0.55 + 0.45 * Math.sin(T * 11 + semente * 3.1 + j * 2.3))
    return `${j ? 'L' : 'M'} ${de[0] + dx * t - (dy / dist) * f} ${de[1] + dy * t + (dx / dist) * f}`
  }).join(' ')
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={Math.min(1, o)}><path d={d} stroke={funda} strokeWidth={13} /><path d={d} stroke="#D9F7FF" strokeWidth={5} /></g>
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoMarcham ?? 0.26, te = campos.tempoErgue ?? 2.42, tq = campos.tempoQuebra ?? 3.9, tt = campos.tempoToma ?? 4.92
  const energia = campos.corEnergia || '#2F9BFF', funda = campos.corEnergiaFunda || '#1440C4', pedra = campos.corPedra || '#BDB094', ferro = campos.corCorrente || '#687083'
  const chega = P(0, 0.5, quica), cidade = P(0.5, 0.6, quica), ergue = P(te, 1.1, quica), susto = P(te + 0.25, 0.3, quica), quebra = P(tq, 0.4, quica), toma = P(tt, 0.7, suave)
  const aberto = Math.min(1, quebra)
  const treme = T > te && ergue < 1 ? Math.sin(T * 50) * 5 : 0

  // Origem do Ascendido (centro do peito) na tela.
  const gx = 1480 + abalo(tq, 16), gy = mix(1420, 400, ergue) + Math.sin(T * 1.5) * 8 + toma * 60

  const bracos = [-1, 1].map((s) => {
    const oscila = Math.sin(T * 1.7 + s) * 4
    const ang = mix(s > 0 ? -72 : -64, 100, toma) + oscila, L = mix(155, 175, toma)
    const ex = s * (mix(275, 290, toma) - 65 * Math.sin(Math.PI * toma)), ey = mix(s > 0 ? -10 : 4, 85, toma) + oscila
    const dir = (g: number): Pt => [s * Math.cos(g * grau), Math.sin(g * grau)]
    const [ux, uy] = dir(ang), mao: Pt = [ex + ux * L, ey + uy * L]
    const dedos = [-52, -20, 8, 36].map((g, i) => {
      const abre = g * (1 + 0.2 * toma) + Math.sin(T * 3 + i + s) * 3, m = dir(ang + abre), f = dir(ang + abre * 0.45), c = i === 0 ? 26 : 36
      return `M ${mao[0]} ${mao[1]} L ${mao[0] + m[0] * 40} ${mao[1] + m[1] * 40} L ${mao[0] + m[0] * 40 + f[0] * c} ${mao[1] + m[1] * 40 + f[1] * c}`
    }).join(' ')
    const fora = 4 + 24 * quebra + Math.sin(T * 2.1 + s) * 4 * aberto
    const placa: Pos = { x: ex + ux * L * 0.48 - s * uy * fora, y: ey + uy * L * 0.48 + ux * s * fora, r: Math.atan2(uy, ux) / grau + s * 7 * quebra }
    return { s, d: `M ${s * 140} -108 L ${ex} ${ey} L ${mao[0]} ${mao[1]}`, mao, dedos, placa, ponta: [mao[0] + ux * 66, mao[1] + uy * 66] as Pt }
  })

  const pos: Pos[] = PLACAS.map((c, i) => ({
    x: c.x + c.dx * quebra + Math.sin(T * 1.6 + i * 1.7) * 4 * aberto,
    y: c.y + c.dy * quebra + Math.sin(T * 1.9 + i * 1.4) * 7 * aberto,
    r: c.giro * quebra + Math.sin(T * 1.4 + i) * 2 * aberto,
  }))

  const cauda = Math.sin(T * 2.2) * 16
  const tronco = (k: number) => {
    const w = 80 - k * 0.5, m = Math.max(4, 56 - k * 0.5), f = Math.max(2, 14 - k * 0.5)
    return `M ${-200 + k} ${-118 + k * 0.6} Q ${-140 + k * 0.6} ${-176 + k} 0 ${-166 + k} Q ${140 - k * 0.6} ${-176 + k} ${200 - k} ${-118 + k * 0.6} L ${w} 140 Q ${m + cauda} 310 ${-14 + f} 520 L ${-14 - f} 520 Q ${-m + cauda} 310 ${-w} 140 Z`
  }
  const pulso = 0.5 + 0.5 * Math.sin(T * 6)
  // Contorno, borda funda, energia e miolo: cada camada desenha o corpo inteiro, para virar uma forma só.
  const camadas = [
    { c: '#111', k: 0, borda: 18, braco: 80, dedo: 36, palma: 39, cabeca: 55 },
    { c: funda, k: 0, borda: 0, braco: 62, dedo: 20, palma: 30, cabeca: 46 },
    { c: energia, k: 24, borda: 0, braco: 42, dedo: 12, palma: 21, cabeca: 36 },
    { c: '#E9FBFF', k: 92 - pulso * 12 - aberto * 10, borda: 0, braco: 15 + pulso * 4, dedo: 5, palma: 11, cabeca: 22 },
  ]
  const vibra = abalo(tq, 26, 5)
  const pulsa = (i: number) => Math.max(0, Math.sin(T * 4.3 + i * 2.1))
  const naPagina = ([x, y]: Pt): Pt => [gx + x, gy + y]

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={170} w={620} h={730} transform={`translate(${-susto * 34 + treme * 0.5}px, ${(1 - chega) * 1000}px) rotate(${-susto * 2.4}deg)`} />
      <Desenho>
        <defs>
          <clipPath id="acima-do-chao-c26"><rect x={-200} y={-600} width={2400} height={1606} /></clipPath>
          <radialGradient id="halo-energia-c26"><stop offset="0%" stopColor={energia} stopOpacity={0.6} /><stop offset="55%" stopColor={energia} stopOpacity={0.22} /><stop offset="100%" stopColor={energia} stopOpacity={0} /></radialGradient>
        </defs>
        {ergue > 0 ? <g clipPath="url(#acima-do-chao-c26)"><g transform={`translate(${gx} ${gy})`}>
          <ellipse cx={0} cy={10} rx={400} ry={430} fill="url(#halo-energia-c26)" opacity={0.45 + aberto * 0.4 + pulso * 0.12} />
          {quebra > 0 ? Array.from({ length: 14 }, (_, i) => {
            const g = i * 0.45 + T * 0.5, r = 240 + rnd(i) * 120
            return <path key={i} transform={`translate(${Math.cos(g) * r * quebra} ${Math.sin(g) * r * 0.72 * quebra}) rotate(${T * 45 + i * 40}) scale(${0.65 + rnd(i + 9) * 0.6})`} d={LASCA} fill={i % 3 ? pedra : '#8F846D'} stroke="#111" strokeWidth={6} strokeLinejoin="round" opacity={aberto} />
          }) : null}
          <Raio de={[-150, 40]} ate={[bracos[0].placa.x, bracos[0].placa.y]} T={T} semente={1} o={aberto * pulsa(0)} funda={funda} />
          <Raio de={[150, 30]} ate={[bracos[1].placa.x, bracos[1].placa.y]} T={T} semente={2} o={aberto * pulsa(1)} funda={funda} />

          {camadas.map((m, i) => (
            <g key={i} fill="none" stroke={m.c} strokeLinecap="round" strokeLinejoin="round">
              {bracos.map((b) => <React.Fragment key={b.s}><path d={b.d} strokeWidth={m.braco} /><path d={b.dedos} strokeWidth={m.dedo} /><circle cx={b.mao[0]} cy={b.mao[1]} r={m.palma} fill={m.c} stroke="none" /></React.Fragment>)}
              <path d={tronco(m.k)} fill={m.c} strokeWidth={m.borda} />
              <ellipse cx={0} cy={-182} rx={m.cabeca} ry={m.cabeca + 6} fill={m.c} stroke="none" />
            </g>
          ))}

          {PLACAS.map((c, i) => <Pedra key={i} p={pos[i]} d={c.d} racha={c.racha} ouro={c.ouro} fundo={pedra} brilho={0.35 + aberto * (0.35 + 0.3 * pulso)} />)}
          {bracos.map((b, i) => <Pedra key={b.s} p={b.placa} d={ANTEBRACOS[i].d} racha={ANTEBRACOS[i].racha} fundo={pedra} brilho={0.35 + aberto * (0.35 + 0.3 * pulso)} />)}

          <Elos de={preso(pos[5], 24, 10)} ate={preso(pos[4], 6, 0)} n={11} comp={360} ferro={ferro} vibra={vibra} />
          <Elos de={preso(pos[6], -24, 10)} ate={preso(pos[3], -4, 0)} n={11} comp={360} ferro={ferro} vibra={-vibra} />
          <Elos de={preso(pos[4], 4, 22)} ate={preso(pos[7], 0, 0)} n={6} comp={170} ferro={ferro} vibra={vibra * 0.6} />
          {bracos.map((b, i) => {
            const topo = preso(b.placa, 40, 0), vai = Math.sin(T * 2.3 + i * 1.3) * 16 + abalo(tq, 14, 3) * 0.4, fim: Pt = [topo[0] + b.s * 10 + vai, topo[1] + 128]
            return (
              <React.Fragment key={b.s}>
                <Elos de={preso(pos[5 + i], b.s * 34, 6)} ate={preso(b.placa, -34, 0)} n={7} comp={205} ferro={ferro} vibra={vibra * 0.5} />
                <Elos de={topo} ate={fim} n={4} comp={128} ferro={ferro} />
                <path transform={`translate(${fim[0]} ${fim[1] + 24}) rotate(${vai * 1.4 + i * 50}) scale(1.35)`} d={LASCA} fill={pedra} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
              </React.Fragment>
            )
          })}

          {/* Elmo de pedra rachado, encaixado entre os ombros e virado para os guerreiros. */}
          <g transform={`translate(${-susto * 7} ${-186 + toma * 10}) rotate(${-susto * 5 + Math.sin(T * 1.3) * 1.5})`} stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
            <path d="M -50 38 L -57 -10 L -40 -48 L 2 -62 L 12 -32 L 30 -20 L 54 -12 L 49 36 L 22 57 L -18 60 Z" fill={pedra} />
            <path transform={`translate(${13 * quebra} ${(-13 + Math.sin(T * 2) * 3) * quebra}) rotate(${10 * quebra})`} d="M 2 -62 L 36 -52 L 54 -12 L 30 -20 L 12 -32 Z" fill={pedra} />
            <path d="M -42 -10 L -10 0 L 8 0 L 42 -8 L 36 16 L 8 21 L -10 21 L -37 15 Z" fill="#0A1645" strokeWidth={6} />
            <g fill="#D9F7FF" stroke={energia} strokeWidth={4 + aberto * 2 + pulso * 1.5}><path d="M -33 -1 L -11 7 L -14 14 L -30 11 Z" /><path d="M 33 0 L 10 7 L 13 14 L 30 11 Z" /></g>
            <path d="M -22 -50 L -15 -34 L -26 -24 L -18 -10 M -8 58 L -3 44 L -12 34" stroke="#2B261E" strokeWidth={6} fill="none" />
            <path d="M 26 32 L 14 34 M 30 41 L 18 44" stroke="#C39A45" strokeWidth={6} fill="none" />
          </g>
          <Raio de={[pos[0].x + 60, pos[0].y - 10]} ate={[pos[1].x - 60, pos[1].y + 10]} T={T} semente={4} o={aberto * pulsa(2)} funda={funda} amp={14} />
        </g></g> : null}

        <g transform={`translate(${treme} ${(1 - cidade) * 420})`} strokeLinejoin="round">
          {[[1140, 120, 130], [1264, 176, 104], [1372, 110, 150], [1528, 204, 110], [1642, 132, 124], [1770, 90, 96]].map(([x, h, w], i) => {
            const cede = toma * (8 + rnd(i) * 22), casa = `M 0 0 L 8 ${-h} L ${w - 8} ${-h} L ${w} 0 Z`, domo = `M 18 ${-h} Q ${w / 2} ${-h - 74} ${w - 18} ${-h} Z`
            const janela = { x: w / 2 - 13, y: -h * 0.62, width: 26, height: 34, rx: 12 }
            return (
              <g key={i} transform={`translate(${x} ${1004 + cede * 0.5}) rotate(${(rnd(i + 4) - 0.5) * toma * 16})`}>
                <path d={casa} fill="#E0BE7A" stroke="#111" strokeWidth={8} /><path d={casa} fill="#14235C" opacity={toma * 0.82} />
                {i % 2 ? <><path d={domo} fill="#EDB021" stroke="#111" strokeWidth={8} /><path d={domo} fill="#14235C" opacity={toma * 0.7} /></> : null}
                <rect {...janela} fill="#5A3A22" /><rect {...janela} fill="#9BE8FF" opacity={toma} />
              </g>
            )
          })}
        </g>
        {toma > 0.5 ? <>
          <Raio de={naPagina(bracos[0].ponta)} ate={[1316, 806]} T={T} semente={5} o={(toma - 0.5) * 2 * (0.35 + 0.65 * pulsa(3))} funda={funda} amp={13} />
          <Raio de={naPagina(bracos[0].ponta)} ate={[1200, 890]} T={T} semente={6} o={(toma - 0.5) * 2 * (0.35 + 0.65 * pulsa(4))} funda={funda} amp={13} />
          <Raio de={naPagina(bracos[1].ponta)} ate={[1704, 878]} T={T} semente={7} o={(toma - 0.5) * 2 * (0.35 + 0.65 * pulsa(5))} funda={funda} amp={13} />
          <Raio de={naPagina(bracos[1].ponta)} ate={[1816, 884]} T={T} semente={8} o={(toma - 0.5) * 2 * (0.35 + 0.65 * pulsa(6))} funda={funda} amp={13} />
        </> : null}
        <Traco de={[90, 1008]} ate={[1880, 1004]} q={P(0.1, 0.7)} s={6} w={10} />
        {[0, 1, 2].map((i) => { const q = P(tg + i * 0.16, 1.5, suave), m = q > 0 && q < 1; return q > 0 ? <Guerreira key={i} x={mix(-220, 1040 - i * 104, q) - susto * (56 + i * 12)} y={1006 - (m ? Math.abs(Math.sin(T * 10 + i)) * 16 : 0)} s={1.12} giro={m ? 4 : -susto * 11} lanca={susto * 48} /> : null })}
      </Desenho>
    </Pagina>
  )
}
