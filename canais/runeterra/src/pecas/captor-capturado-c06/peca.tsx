import React from 'react'
import { interpolateColors } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { C, cai, cam, Chama, Corrente, Desenho, num, OURO, pag, Pagina, pousa, quica, Quadro, ROXO, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Captor capturado',
  descricao: 'Um cavaleiro desenhado laça o quadro da personagem com uma corrente de ferro e puxa; ela responde pela mesma corrente, que muda de cor elo por elo, enrola o atacante e o derruba. Para a captura que se volta contra quem tentou.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem' as const, rotulo: 'Quem é atacada', padrao: '' }, ...cam(),
    maoX: num('Mão na arte, X (0 a 1)', 0.815), maoY: num('Mão na arte, Y (0 a 1)', 0.558),
    nome: txt('Nome do atacante'),
    corElmo: cor('Cor do elmo', OURO), corCapa: cor('Cor da capa', '#2B3A78'), corPenacho: cor('Cor do penacho', '#C2342C'),
    corFerro: cor('Corrente do atacante', '#A9B0BD'), corResposta: cor('Corrente da resposta', ROXO), corRisco: cor('Risco sobre o nome', '#D62828'),
    tempoEntra: num('O cavaleiro entra em (s)', 0.34), tempoNome: num('O nome aparece em (s)', 0.34), tempoBate: num('Ele bate no peito em (s)', 1.78),
    tempoGira: num('Ele gira o laço em (s)', 2.15), tempoLaca: num('Ele lança a corrente em (s)', 2.78), tempoPuxa: num('Ele puxa o quadro em (s)', 3.34),
    tempoResposta: num('A corrente muda de cor em (s)', 3.6), tempoEnrola: num('A corrente o enrola em (s)', 3.9), tempoMorre: num('A corrente aperta em (s)', 4.16),
    tempoCai: num('Ele tomba em (s)', 4.66), tempoRisco: num('O nome é riscado em (s; -1 = não)', 4.9),
  },
}

type V = [number, number]
const TINTA = '#111', ACO = '#C9D0DE'
const QX = 130, QY = 165, QW = 960, QH = 740, CHAO = 905
const limita = (x: number) => Math.max(0, Math.min(1, x))
const mistura = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const gira = ([x, y]: V, graus: number): V => { const r = (graus * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)] }
const dist = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1])

// Junta (cotovelo ou joelho) de um membro com dois segmentos iguais.
function junta(a: V, b: V, seg: number, lado: number): V {
  const d = Math.max(1, dist(a, b)), h = Math.sqrt(Math.max(0, seg * seg - (d * d) / 4))
  return [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / d) * h * lado, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / d) * h * lado]
}

function Membro({ a, b, seg, lado, larg, fill }: { a: V; b: V; seg: number; lado: number; larg: number; fill: string }) {
  const j = junta(a, b, seg, lado), d = `M ${a[0]} ${a[1]} L ${j[0]} ${j[1]} L ${b[0]} ${b[1]}`
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={TINTA} strokeWidth={larg + 18} />
      <path d={d} stroke={fill} strokeWidth={larg} />
      <circle cx={j[0]} cy={j[1]} r={larg * 0.42} fill="#8E97AA" stroke={TINTA} strokeWidth={6} />
    </g>
  )
}

const Elo = ({ p, ang, fino, c, s = 1 }: { p: V; ang: number; fino: boolean; c: string; s?: number }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${ang}) scale(${s})`} fill="none">
    <ellipse rx={28} ry={fino ? 6 : 15} stroke={TINTA} strokeWidth={19} />
    <ellipse rx={28} ry={fino ? 6 : 15} stroke={c} strokeWidth={10} />
  </g>
)

// Elos sobre um caminho, contados da ponta para trás: no lançamento a corrente inteira anda com a ponta.
function Elos({ pontos, ate, corDe }: { pontos: V[]; ate: number; corDe: (d: number) => { c: string; s: number } }) {
  const soma = [0]
  for (let i = 1; i < pontos.length; i++) soma.push(soma[i - 1] + dist(pontos[i - 1], pontos[i]))
  const total = soma[soma.length - 1], ponta = total * ate
  if (ate <= 0) return null
  const elos: React.ReactNode[] = []
  for (let k = 0; ponta - k * 42 >= 0; k++) {
    const d = ponta - k * 42
    let i = 1
    while (i < pontos.length - 1 && soma[i] < d) i++
    const a = pontos[i - 1], b = pontos[i], p = mistura(a, b, (d - soma[i - 1]) / Math.max(1, soma[i] - soma[i - 1]))
    const { c, s } = corDe(d)
    elos.push(<Elo key={k} p={p} ang={(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI} fino={k % 2 === 1} c={c} s={s} />)
  }
  return <g>{elos}</g>
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.35)
  const t = (k: string, p: number): number => campos[k] ?? p
  const tEntra = t('tempoEntra', 0.34), tBate = t('tempoBate', 1.78), tGira = t('tempoGira', 2.15), tLaca = t('tempoLaca', 2.78), tPuxa = t('tempoPuxa', 3.34)
  const tResp = t('tempoResposta', 3.6), tEnrola = t('tempoEnrola', 3.9), tMorre = t('tempoMorre', 4.16), tCai = t('tempoCai', 4.66)
  const ferro = campos.corFerro || '#A9B0BD', roxo = campos.corResposta || ROXO

  // Tempos da ação
  const passos = [0, 1, 2].map((i) => P(tEntra + i * 0.28, 0.27, suave)), andou = passos[0] + passos[1] + passos[2]
  const assenta = P(tEntra + 0.84, 0.35, quica)
  const ergue = P(tGira, 0.3, suave), lanca = P(tLaca, 0.16, pousa), voo = P(tLaca, 0.36, suave), segunda = P(tLaca + 0.26, 0.26, suave)
  const puxa = P(tPuxa, 0.22, quica), resp = P(tResp, Math.max(0.1, tEnrola - tResp), (x) => x), revida = P(tEnrola - 0.08, 0.3, quica)
  const enrola = P(tEnrola, 0.34, (x) => x), preso = P(tEnrola, 0.22, suave), aperta = P(tMorre, 0.18, quica), ajoelha = P(tMorre, 0.36, cai), tomba = P(tCai, 0.42, cai)
  const morto = P(tMorre + 0.1, 0.7, suave)

  // Quadro: treme com os passos, é arrastado pelo puxão e volta quando ela responde.
  const tranco = passos.reduce((s, _, i) => s + abalo(tEntra + i * 0.28 + 0.25, 5, 14), 0)
  const forca = puxa * (1 - revida), esforco = Math.sin(T * 44) * 2.5 * limita(forca)
  const qdx = forca * 48 + esforco - Math.sin(limita(revida) * Math.PI) * 14, qdy = tranco + abalo(tLaca + 0.3, 7, 10) + abalo(tCai + 0.4, 6, 10), qg = forca * 2.4
  const noQuadro = (p: V): V => { const c: V = [QX + QW / 2, QY + QH / 2], r = gira([p[0] - c[0], p[1] - c[1]], qg); return [c[0] + r[0] + qdx, c[1] + r[1] + qdy] }
  const [ox, oy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const mx = (ox + (t('maoX', 0.815) - ox) * a.z) * QW, my = (oy + (t('maoY', 0.558) - oy) * a.z) * QH // a mão acompanha o zoom da arte

  // Cavaleiro: pés no chão, quadril e tronco com giro próprio.
  const X = 2130 - andou * 198 + assenta * 24 - limita(revida) * 30 + Math.sin(T * 52) * 5 * preso * (1 - ajoelha)
  const amp = 75 - assenta * 29, fase = andou * Math.PI, anda = 1 - assenta
  const pe = (m: number, xk: number, xt: number): V => {
    const emPe: V = [Math.cos(fase) * amp * m, -24 - Math.max(0, Math.sin(fase) * m) * 38 * anda]
    return mistura(mistura(emPe, [xk, -20], limita(ajoelha)), [xt, -22], tomba)
  }
  const quadril: V = mistura(mistura([0, -207 + anda * 12 + Math.sin(T * 3) * 2], [0, -112], limita(ajoelha)), [-30, -95], tomba)
  const pancada = [tBate, tBate + 0.26]
  const soco = pancada.reduce((s, x) => s + abalo(x, 3, 9), 0)
  const giro = -5 * anda + soco + ergue * 5 * (1 - lanca) - lanca * 13 * (1 - limita(puxa)) + forca * 15 - limita(revida) * 9 * (1 - ajoelha) - ajoelha * 14 * (1 - tomba) - tomba * 84 + abalo(tCai + 0.42, 3, 9)
  const balanco = Math.sin(T * 5) * 7 * (1 - morto) + anda * 26 - forca * 14

  // Mãos no espaço do tronco (quadril em 0,0).
  let e: V = [-112 + Math.sin(fase) * 22 * anda, -28]
  e = mistura(e, [-118 + Math.cos(T * 15) * 12, -334 + Math.sin(T * 15) * 6], ergue)
  e = mistura(e, [-218, -196], lanca)
  e = mistura(e, [-122 + esforco, -112], puxa)
  e = mistura(e, [-36, -72], preso)
  let d: V = [112 - Math.sin(fase) * 22 * anda, -28]
  d = mistura(d, [128, -120], P(tBate - 0.2, 0.13, suave))
  d = mistura(d, [8, -126], P(tBate - 0.06, 0.06, cai))
  d = mistura(d, [84, -118], P(tBate + 0.08, 0.1, suave))
  d = mistura(d, [8, -126], P(tBate + 0.2, 0.06, cai))
  d = mistura(d, [112, -40], P(tGira + 0.1, 0.3, suave))
  d = mistura(d, [-54, -108], P(tPuxa - 0.14, 0.2, suave))
  d = mistura(d, [36, -58], preso)
  const mundo = (p: V): V => { const r = gira(p, giro); return [X + quadril[0] + r[0], CHAO + quadril[1] + r[1]] }

  // Corrente: mão dele → borda direita do quadro → mão dela → borda esquerda.
  const H = mundo(e), E = noQuadro([QX + QW + 6, QY + my - 18]), M = noQuadro([QX + mx, QY + my]), L = noQuadro([QX - 8, QY + my + 92])
  const bamba = 70 * (1 - limita(puxa)) + 24 * limita(ajoelha) * (1 - tomba) + 4
  const solto: V[] = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12, p = mistura(H, E, u)
    return [p[0], p[1] + bamba * 4 * u * (1 - u) * 0.6 + Math.sin(u * 9 - T * 32) * 20 * Math.sin(u * Math.PI) * (1 - limita(puxa))]
  })
  const ateBorda = solto.slice(1).reduce((s, p, i) => s + dist(solto[i], p), 0), ateMao = ateBorda + dist(E, M), resto = dist(M, L)
  const tinge = (k: number) => ({ c: interpolateColors(limita(k), [0, 1], [ferro, roxo]), s: 1 + 0.32 * Math.sin(limita(k) * Math.PI) })
  const corDaCorrente = (x: number) => {
    const alcance = x <= ateMao ? resp * (ateMao + 90) : resp * (resto + 90), longe = Math.abs(x - ateMao)
    return tinge((alcance - longe) / 90)
  }
  const laco = ergue * (1 - lanca)
  const roda = T * 13, topo: V = [H[0] + Math.cos(T * 15) * 10, H[1] - 40]

  const abre = limita(assenta), fogoOlho = P(tBate, 0.12) * (1 - morto)
  const cx = 116 - aperta * 12, capa = 150 - ajoelha * 45

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={QX} y={QY} w={QW} h={QH} transform={`translate(${qdx}px, ${qdy}px) rotate(${qg}deg)`}
        dentro={<div style={{ position: 'absolute', left: mx - 420, top: my - 420, width: 840, height: 840, opacity: resp * (0.75 + 0.12 * Math.sin(T * 12)), mixBlendMode: 'screen', background: `radial-gradient(circle, ${roxo} 0%, rgba(0,0,0,0) 66%)` }} />} />
      <Desenho>
        <path d="M 1880 909 Q 1690 901 1520 910 T 1170 907" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(tEntra, 0.9)} opacity={T > tEntra ? 1 : 0} fill="none" stroke={TINTA} strokeWidth={9} strokeLinecap="round" />

        {/* Segunda volta do laço e corrente principal, por cima do quadro */}
        <Elos pontos={[noQuadro([QX + QW + 6, QY + my + 150]), noQuadro([QX - 8, QY + my + 222])]} ate={segunda} corDe={() => tinge(P(tEnrola - 0.1, 0.35))} />
        <Elos pontos={[...solto, M, L]} ate={voo} corDe={corDaCorrente} />

        {/* Laço girando acima da cabeça */}
        {laco > 0.02 ? Array.from({ length: 14 }, (_, i) => {
          const g = roda + (i / 14) * Math.PI * 2, rx = 128 * laco, ry = 38 * laco
          return <Elo key={i} p={[topo[0] + Math.cos(g) * rx, topo[1] + Math.sin(g) * ry]} ang={(Math.atan2(Math.cos(g) * ry, -Math.sin(g) * rx) * 180) / Math.PI} fino={i % 2 === 1} c={ferro} s={0.8 * laco} />
        }) : null}

        <g transform={`translate(${X} ${CHAO})`} strokeLinejoin="round" strokeLinecap="round">
          <g style={{ filter: `grayscale(${morto * 0.9}) brightness(${1 - morto * 0.18})` }}>
            {/* Capa, atrás de tudo */}
            <g transform={`translate(${quadril[0]} ${quadril[1]}) rotate(${giro})`}>
              <path d={`M -52 -196 L 62 -196 Q ${128 + balanco * 0.5} -70 ${122 + balanco} ${capa - 16} Q ${70 + balanco} ${capa + 14} ${20 + balanco} ${capa} Q -44 40 -52 -196 Z`} fill={campos.corCapa || '#2B3A78'} stroke={TINTA} strokeWidth={10} />
              <path d={`M 74 -120 Q ${92 + balanco * 0.5} 0 ${82 + balanco} ${capa - 24}`} fill="none" stroke={TINTA} strokeWidth={6} />
            </g>
            {/* Pernas */}
            {([[-1, 72, 112, 24], [1, 98, 140, -24]] as const).map(([m, xk, xt, q]) => {
              const f = pe(m, xk, xt), raiz: V = [quadril[0] + q * (1 - tomba * 0.6), quadril[1]]
              return (
                <g key={m}>
                  <Membro a={raiz} b={[f[0] + q * 0.4, f[1]]} seg={96} lado={1} larg={40} fill={ACO} />
                  <path d="M 24 -16 L 25 24 L -52 24 Q -54 0 -20 -10 Z" transform={`translate(${f[0] + q * 0.4} ${f[1]}) rotate(${-14 * ajoelha})`} fill="#6E778C" stroke={TINTA} strokeWidth={9} />
                </g>
              )
            })}
            {/* Tronco, cabeça e braços */}
            <g transform={`translate(${quadril[0]} ${quadril[1]}) rotate(${giro})`}>
              <path d="M -72 -200 Q 0 -224 72 -200 L 62 -70 Q 56 0 50 16 L -50 16 Q -56 0 -62 -70 Z" fill={ACO} stroke={TINTA} strokeWidth={10} />
              <path d="M -32 -206 L 32 -206 L 37 46 L 0 66 L -37 46 Z" fill="#F4EDD8" stroke={TINTA} strokeWidth={8} />
              <path d="M 0 -160 L 15 -122 L 0 -58 L -15 -122 Z M -27 -126 L 27 -126" fill={OURO} stroke={TINTA} strokeWidth={6} />
              <path d="M -58 -22 L 58 -22" stroke={TINTA} strokeWidth={30} /><path d="M -54 -22 L 54 -22" stroke="#8A5A2B" strokeWidth={15} />
              <rect x={-16} y={-38} width={32} height={32} rx={6} fill={OURO} stroke={TINTA} strokeWidth={7} />
              <g transform={`rotate(${-20 * morto + soco * 1.5 - forca * 6 + Math.sin(T * 2.4) * 1.5 * (1 - morto)} 0 -205)`}>
                <path d={`M 2 -324 Q ${8 + balanco * 0.3} -388 ${70 + balanco * 0.6} -381 Q ${134 + balanco} -368 ${122 + balanco * 1.3} -284 Q 96 -334 52 -334 Q 32 -334 20 -320 Z`} fill={campos.corPenacho || '#C2342C'} stroke={TINTA} strokeWidth={9} />
                <path d="M -56 -214 L -61 -275 Q -56 -328 0 -330 Q 56 -328 61 -275 L 54 -214 Q 0 -194 -56 -214 Z" fill={campos.corElmo || OURO} stroke={TINTA} strokeWidth={10} />
                <path d="M -58 -282 L 26 -286 L 23 -250 L -8 -248 L -12 -212 L -30 -212 L -33 -248 L -58 -250 Z" fill={TINTA} />
                {[-41, 4].map((x, i) => (
                  <g key={x} transform={`translate(${x} -267)`}>
                    <path d={i ? 'M -12 -3 L 13 -10 L 10 8 L -9 8 Z' : 'M -11 -10 L 11 -3 L 8 8 L -9 8 Z'} fill={interpolateColors(limita(fogoOlho), [0, 1], ['#FFFFFF', '#FFD23D'])} opacity={1 - limita(morto * 2)} transform={`scale(${1 + fogoOlho * 0.25})`} />
                    <path d="M -9 -9 L 9 8 M 9 -8 L -8 9" stroke="#fff" strokeWidth={6} fill="none" opacity={limita(morto * 2 - 0.6)} />
                  </g>
                ))}
              </g>
              {([[[62, -184], d, -1], [[-62, -184], e, 1]] as [V, V, number][]).map(([o, m, lado]) => (
                <g key={lado}>
                  <Membro a={o} b={m} seg={88} lado={lado} larg={32} fill={ACO} />
                  <circle cx={m[0]} cy={m[1]} r={25} fill="#6E778C" stroke={TINTA} strokeWidth={9} />
                  <path d={`M ${o[0] - 42} ${o[1] + 18} Q ${o[0] - 40} ${o[1] - 38} ${o[0]} ${o[1] - 38} Q ${o[0] + 40} ${o[1] - 38} ${o[0] + 42} ${o[1] + 18} Z`} fill={campos.corElmo || OURO} stroke={TINTA} strokeWidth={9} />
                </g>
              ))}
            </g>
          </g>

          {/* O que não perde a cor: faíscas do soco e a corrente enrolada nele */}
          <g transform={`translate(${quadril[0]} ${quadril[1]}) rotate(${giro})`}>
            {pancada.map((x, j) => {
              const k = (T - x) / 0.3
              return k > 0 && k < 1 ? <g key={j} opacity={1 - k * k}>{[-150, -105, -60, -15, 35, 165].map((g) => <path key={g} d={`M ${34 + k * 46} 0 L ${58 + k * 74} 0`} transform={`translate(8 -126) rotate(${g + j * 18})`} stroke={TINTA} strokeWidth={11} />)}</g> : null
            })}
            {enrola > 0 ? [-168, -124, -80, -36].map((y, i) => {
              const m = i % 2 ? -1 : 1
              return <Corrente key={y} de={[-cx * m, y - 13 * m]} ate={[cx * m, y + 13 * m]} q={limita(enrola * 2.2 - i * 0.4)} arco={16 - aperta * 12} cor={roxo} />
            }) : null}
            {enrola > 0 ? [-96, 100].map((x, i) => <Chama key={x} roxa x={x} y={-120 + i * 60} s={0.42 * limita(enrola * 2 - 0.8) * (1 - tomba)} T={T} i={i} />) : null}
          </g>
          {/* Poeira da queda */}
          {T > tCai + 0.38 ? [-330, -230, 60, 190].map((x, i) => {
            const k = limita((T - tCai - 0.38) / 0.6)
            return <circle key={x} cx={x + (i < 2 ? -1 : 1) * k * 46} cy={-10 - k * 26} r={12 + k * 20} fill="#fff" stroke={TINTA} strokeWidth={6} opacity={1 - k} />
          }) : null}
        </g>
      </Desenho>

      {campos.nome ? <Texto x={1540} y={1000} tam={100} o={P(campos.tempoNome ?? 0.34, 0.3)} dy={(1 - P(campos.tempoNome ?? 0.34, 0.45, quica)) * 110 + tranco * abre}>{campos.nome}</Texto> : null}
      <Desenho>
        <path d={caminhoDoTraco([1365, 1022], [1722, 984], 5, P(campos.tempoRisco, 0.3, suave))} opacity={P(campos.tempoRisco, 0.05)} stroke={campos.corRisco || '#D62828'} strokeWidth={15} fill="none" strokeLinecap="round" />
      </Desenho>
    </Pagina>
  )
}
