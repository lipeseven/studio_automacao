import React from 'react'
import { Easing, interpolate, interpolateColors } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, Desenho, Espada, mix, num, pag, Pagina, Penas, pousa, Pt, quica, rnd, solta, suave, useCena } from '../nasce-depois-c07/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Boneca larga a luta e ampara o caído',
  descricao: 'Duas bonecas aladas se encaram; a da esquerda atira a meia espada na outra, mergulha até os escombros e pega no colo o homem caído, que toca o rosto dela enquanto a luz dele se apaga.',
  motor: 'remotion',
  campos: {
    ...pag,
    tempoAtira: num('Arma o arremesso em (s)', 0.6), tempoSolta: num('Solta a espada em (s)', 1.5), tempoAcerta: num('A espada acerta em (s)', 2.56),
    tempoMergulha: num('Mergulha em (s)', 3.34), tempoChao: num('Chega aos escombros em (s)', 4.14), tempoSegura: num('Pega no colo em (s)', 5.08),
    tempoToque: num('Ele toca o rosto dela em (s)', 5.46), tempoApaga: num('A luz começa a apagar em (s)', 5.92), tempoMorre: num('Ele morre em (s)', 6.5),
    zoomFinal: num('Aproximação da câmera no fim', 1.25),
    corVestido: cor('Morgana: vestido', '#7A35B8'), corCabelo: cor('Morgana: cabelo', '#3A1D5C'), corAsas: cor('Morgana: asas', '#46345F'), corLamina: cor('Morgana: meia espada', '#C98BFF'),
    corArmadura: cor('Kayle: armadura', '#F0AE2B'), corCabelo2: cor('Kayle: cabelo', '#FFF0B8'), corAsas2: cor('Kayle: asas', '#FFCB55'), corLamina2: cor('Kayle: meia espada', '#FFE7A8'),
    corRoupa: cor('Kilam: roupa', '#8E6238'), corLuz: cor('Kilam: luz', '#FFC23D'),
  },
}

const PRETO = '#111', L1 = 84, L2 = 80
const linha = { stroke: PRETO, strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

// ---------- contas ----------
const gira = ([x, y]: Pt, g: number): Pt => { const r = (g * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c] }
const soma = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
const mixP = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
// Valor por instantes-chave; instantes fora de ordem (edição do Felipe) são empurrados para a frente.
const kf = (T: number, ts: number[], vs: number[], easing: (t: number) => number = suave) => {
  const s: number[] = []
  ts.forEach((t, i) => s.push(i ? Math.max(t, s[i - 1] + 0.01) : t))
  return interpolate(T, s, vs, { easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
}
const kp = (T: number, ts: number[], ps: Pt[]): Pt => [kf(T, ts, ps.map((p) => p[0])), kf(T, ts, ps.map((p) => p[1]))]
// Interpola dois caminhos com a mesma sequência de comandos.
const morfa = (a: string, b: string, t: number) => { const nb = b.match(/-?\d+(\.\d+)?/g) ?? []; let i = 0; return a.replace(/-?\d+(\.\d+)?/g, (n) => mix(Number(n), Number(nb[i++] ?? n), t).toFixed(1)) }
// Braço ou perna de dois ossos: devolve a junta do meio e a ponta. dobra de -1 a 1 diz para que lado o cotovelo vai.
const ossos = (s: Pt, alvo: Pt, l1: number, l2: number, dobra: number): [Pt, Pt] => {
  const dx = alvo[0] - s[0], dy = alvo[1] - s[1], real = Math.max(0.001, Math.hypot(dx, dy)), d = Math.min(l1 + l2 - 1, Math.max(24, real))
  const ux = dx / real, uy = dy / real, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * dobra
  return [[s[0] + ux * a - uy * h, s[1] + uy * a + ux * h], [s[0] + ux * d, s[1] + uy * d]]
}

// ---------- partes do corpo ----------
function Membro({ de, alvo, dobra, w = 23, c1, c2, l1 = L1, l2 = L2, mao, bota }: { de: Pt; alvo: Pt; dobra: number; w?: number; c1: string; c2: string; l1?: number; l2?: number; mao?: string; bota?: string }) {
  const [m, f] = ossos(de, alvo, l1, l2, dobra)
  const seg = (a: Pt, b: Pt) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${seg(de, m)} L ${f[0]} ${f[1]}`} stroke={PRETO} strokeWidth={w + 14} />
      <path d={seg(m, f)} stroke={c2} strokeWidth={w} />
      <path d={seg(de, m)} stroke={c1} strokeWidth={w} />
      {bota ? <ellipse cx={f[0]} cy={f[1] - 4} rx={18} ry={23} fill={bota} {...linha} /> : null}
      {mao ? <Mao p={f} pele={mao} /> : null}
    </g>
  )
}
const Mao = ({ p, pele }: { p: Pt; pele: string }) => <circle cx={p[0]} cy={p[1]} r={15} fill={pele} {...linha} strokeWidth={6} />

const PENA = (l: number, w: number) => `M 0 ${-w * 0.6} Q ${l * 0.62} ${-w * 1.25} ${l} 0 Q ${l * 0.62} ${w * 1.25} 0 ${w * 0.6} Z`
// Uma asa com a raiz em (0, 0), aberta para a direita. abre: 0 recolhida junto ao corpo, 1 toda aberta.
function Asa({ abre, clara, escura }: { abre: number; clara: string; escura: string }) {
  const bx = mix(34, 92, abre), by = mix(-34, -92, abre)
  const fila = (n: number, comp: number, queda: number, w: number, fill: string) => Array.from({ length: n }, (_, i) => {
    const k = 1 - i / (n - 1), ang = mix(72 + i * 3, -62 + (i * 119) / (n - 1), abre)
    return <path key={i} transform={`translate(${bx * k} ${by * k}) rotate(${ang})`} d={PENA(comp - i * queda, w)} fill={fill} {...linha} strokeWidth={6} />
  }).reverse()
  return <g>{fila(8, 202, 13, 17, escura)}{fila(6, 98, 7, 14, clara)}<path d={`M 0 0 L ${bx} ${by}`} stroke={PRETO} strokeWidth={38} strokeLinecap="round" /><path d={`M 0 0 L ${bx} ${by}`} stroke={clara} strokeWidth={25} strokeLinecap="round" /></g>
}

type Cara = { brava?: number; triste?: number; olhar?: Pt; fecha?: number; aberta?: number; iris?: string }
// Olhos, sobrancelhas e boca, no espaço da cabeça (pescoço em 0, 0).
function Rosto({ brava = 0, triste = 0, olhar = [0, 0], fecha = 0, aberta = 0, iris = PRETO }: Cara) {
  const dentro = brava * 8 - triste * 9, fora = triste * 4 - brava * 3, c = triste * 6 + brava * 3 - 1, ry = 11 * (1 - fecha)
  return (
    <g strokeLinecap="round" strokeLinejoin="round" stroke={PRETO} fill="none">
      {[-8, 26].map((x) => ry > 1.8
        ? <g key={x}><ellipse cx={x} cy={-50} rx={9} ry={ry} fill="#fff" strokeWidth={4} /><ellipse cx={x + olhar[0] * 0.7} cy={-50 + olhar[1] * 0.6 * (1 - fecha)} rx={5} ry={Math.min(6, ry * 0.7)} fill={iris} strokeWidth={2} /></g>
        : <path key={x} d={`M ${x - 10} -51 Q ${x} -42 ${x + 10} -51`} strokeWidth={5} />)}
      <path d={`M -21 ${-70 + fora} L 1 ${-70 + dentro} M 17 ${-70 + dentro} L 38 ${-70 + fora}`} strokeWidth={6} />
      {aberta > 0.08 ? <ellipse cx={10} cy={-23} rx={8 + aberta * 3} ry={aberta * 12} fill="#5A1A2A" strokeWidth={5} /> : <path d={`M -2 ${-25 + c} Q 10 ${-25 - c * 1.3} 22 ${-25 + c}`} strokeWidth={5} />}
    </g>
  )
}

const TRONCO = 'M -33 -117 Q 0 -134 33 -117 Q 38 -72 27 -42 Q 31 -20 37 -2 Q 0 8 -37 -2 Q -31 -20 -27 -42 Q -38 -72 -33 -117 Z'
const SAIA = 'M -36 -8 Q 0 2 36 -8 Q 58 70 94 188 Q 62 214 36 194 Q 8 222 -18 198 Q -48 222 -94 194 Q -56 70 -36 -8 Z'
const SAIA_JOELHO = 'M -36 -8 Q 0 2 36 -8 Q 116 6 152 66 Q 166 110 118 108 Q 60 118 0 108 Q -70 118 -132 104 Q -84 40 -36 -8 Z'
const SAIOTE = 'M -37 -8 Q 0 2 37 -8 Q 54 40 74 104 Q 50 122 30 106 Q 6 126 -16 108 Q -42 124 -74 106 Q -54 40 -37 -8 Z'

type Pose = { q: Pt; giro: number; tronco: number; cabeca: number; joelho?: number; asaE: number; asaD: number; giraAsa?: number; vento?: number; cara: Cara; lagrima?: number }
type Cores = { roupa: string; cabelo: string; asa: string; asaClara: string; pele: string; metal: string }
const juntas = (p: { q: Pt; giro: number; tronco: number; cabeca: number }) => {
  const g = p.giro + p.tronco, em = (v: Pt) => soma(p.q, gira(v, g))
  return { g, gc: g + p.cabeca, ombroP: em([-24, -108]), ombroL: em([24, -110]), pescoco: em([0, -130]) }
}

// Figura alada olhando para a direita, sem o braço da frente (ele é desenhado depois, para poder abraçar).
function Alada({ p, c, luz, maoL, dobraL = 1 }: { p: Pose; c: Cores; luz?: boolean; maoL: Pt; dobraL?: number }) {
  const j = juntas(p), jo = p.joelho ?? 0, [qx, qy] = p.q, v = p.vento ?? 0
  const pe = (x: number) => soma(p.q, gira([x, mix(222, 92, jo)], p.giro + v * 0.4 * (1 - jo)))
  const qdr = (x: number) => soma(p.q, gira([x, 20], p.giro))
  return (
    <g>
      <g transform={`translate(${qx} ${qy}) rotate(${j.g}) translate(0 -100)`}>
        <g transform="scale(-1 1)"><Asa abre={p.asaE} clara={c.asaClara} escura={c.asa} /></g>
        <g transform={`rotate(${p.giraAsa ?? 0})`}><Asa abre={p.asaD} clara={c.asaClara} escura={c.asa} /></g>
      </g>
      <g transform={`translate(${j.pescoco[0]} ${j.pescoco[1]}) rotate(${mix(j.gc, p.giro, 0.5) + v})`}>
        {luz
          ? <path d="M -46 -58 Q -54 -112 2 -112 Q 56 -110 48 -54 Q 58 -10 46 34 Q 28 22 14 38 Q -8 22 -24 42 Q -44 28 -66 38 Q -52 -4 -46 -58 Z" fill={c.cabelo} {...linha} />
          : <path d="M -46 -58 Q -54 -114 2 -114 Q 56 -112 48 -54 Q 60 14 50 78 Q 34 62 24 96 Q 4 74 -10 122 Q -30 92 -46 142 Q -62 108 -88 124 Q -58 40 -46 -58 Z" fill={c.cabelo} {...linha} />}
      </g>
      <Membro de={j.ombroL} alvo={maoL} dobra={dobraL} c1={c.roupa} c2={luz ? c.roupa : c.pele} mao={c.pele} />
      {[20, -18].map((x) => <Membro key={x} de={qdr(x)} alvo={pe(x * 1.2)} dobra={-0.35} w={luz ? 27 : 22} l1={104} l2={104} c1={luz ? c.roupa : c.pele} c2={luz ? c.roupa : c.pele} bota={luz ? c.metal : c.cabelo} />)}
      <g transform={`translate(${qx} ${qy}) rotate(${p.giro + v * 0.5 * (1 - jo)})`}>
        {luz ? <><path d={SAIOTE} fill="#FFF8E6" {...linha} /><path d="M -30 0 L -38 74 L -12 88 L -6 2 Z M 30 0 L 38 74 L 14 88 L 8 2 Z" fill={c.roupa} {...linha} strokeWidth={6} /></>
          : <><path d={morfa(SAIA, SAIA_JOELHO, jo)} fill={c.roupa} {...linha} /><path d={morfa('M -12 20 Q -22 90 -34 160 M 14 20 Q 24 90 34 158', 'M -24 20 Q -46 50 -72 84 M 24 16 Q 60 40 88 82', jo)} fill="none" stroke={PRETO} strokeWidth={5} strokeLinecap="round" opacity={0.55} /></>}
      </g>
      <g transform={`translate(${qx} ${qy}) rotate(${j.g})`}>
        <path d="M -12 -148 L 12 -148 L 14 -110 L -14 -110 Z" fill={c.pele} {...linha} />
        <path d={TRONCO} fill={c.roupa} {...linha} />
        {luz ? <><path d="M -26 -86 Q -12 -62 2 -78 Q 16 -62 28 -86" fill="none" {...linha} strokeWidth={5} /><path d="M 2 -118 L 13 -100 L 2 -82 L -9 -100 Z" fill="#FFF8E6" {...linha} strokeWidth={5} /></>
          : <path d="M -18 -123 Q 2 -84 22 -123 Q 2 -130 -18 -123 Z" fill={c.pele} {...linha} strokeWidth={5} />}
        <path d="M -33 -20 Q 0 -10 33 -20 L 37 -2 Q 0 8 -37 -2 Z" fill={c.metal} {...linha} strokeWidth={6} />
      </g>
      <g transform={`translate(${j.pescoco[0]} ${j.pescoco[1]}) rotate(${j.gc})`}>
        {luz ? null : <path d="M 38 -60 L 78 -84 Q 70 -46 38 -34 Z" fill={c.pele} {...linha} strokeWidth={6} />}
        <path d="M -41 -56 Q -40 -100 2 -100 Q 46 -98 45 -52 Q 42 -8 8 -4 Q -34 -8 -41 -56 Z" fill={c.pele} {...linha} />
        <path d="M -46 -40 Q -58 -112 0 -112 Q 56 -110 47 -50 Q 40 -78 20 -88 Q -6 -74 -26 -78 Q -36 -62 -46 -40 Z" fill={c.cabelo} {...linha} />
        {luz
          ? <><path d="M -48 -80 Q 4 -112 49 -78 L 49 -67 Q 4 -98 -49 -68 Z" fill={c.roupa} {...linha} strokeWidth={5} /><path d="M -6 -92 L 6 -130 L 18 -92 Z" fill={c.roupa} {...linha} strokeWidth={6} /></>
          : <><path d="M -34 -60 L -86 -88 Q -76 -44 -36 -32 Z" fill={c.pele} {...linha} strokeWidth={6} /><path d="M -44 -42 Q -58 -6 -48 40 Q -30 22 -32 -26 Z" fill={c.cabelo} {...linha} strokeWidth={6} /></>}
        <Rosto {...p.cara} />
        {(p.lagrima ?? 0) > 0 ? <path transform={`translate(32 ${-38 + (p.lagrima ?? 0) * 26}) scale(${Math.min(1, (p.lagrima ?? 0) * 4)})`} d="M 0 -11 Q 10 3 0 9 Q -10 3 0 -11 Z" fill="#8FD0FF" stroke={PRETO} strokeWidth={3} /> : null}
      </g>
    </g>
  )
}

const Lamina = ({ p, a, pivo = -70, fio, guarda }: { p: Pt; a: number; pivo?: number; fio: string; guarda: string }) => <g transform={`translate(${p[0]} ${p[1]}) rotate(${a}) scale(0.7) translate(6 ${pivo})`}><Espada parte="esq" cor={fio} guarda={guarda} /></g>

const PEDRA = 'M -70 40 L -84 -30 L -10 -58 L 66 -34 L 80 34 L 6 56 Z'
const Pedras = ({ lista }: { lista: [number, number, number, number, string][] }) => <>{lista.map(([x, y, s, g, f], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${g}) scale(${s})`} d={PEDRA} fill={f} {...linha} strokeWidth={7 / s} />)}</>

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(campos, quadros, fps)
  const v = (k: string) => campos[k] ?? (meta.campos[k].padrao as any)
  const ta: number = v('tempoAtira'), ts: number = v('tempoSolta'), tk: number = v('tempoAcerta'), tm: number = v('tempoMergulha'), tc: number = v('tempoChao'), tg: number = v('tempoSegura'), tt: number = v('tempoToque'), tp: number = v('tempoApaga'), tx: number = v('tempoMorre')

  const seg = P(tg, 0.55, suave), chega = P(tc, 0.38, suave), apaga = P(tp, Math.max(0.3, tx - tp + 0.25), suave), morre = P(tx, 0.34, suave), chao = P(0, 0.42, pousa)

  // ---------- Morgana ----------
  const quadril = (t: number): Pt => {
    const antes = kf(t, [tm - 0.34, tm], [0, 1]), dx = kf(t, [tm, tc], [0, 1], Easing.inOut(Easing.quad)), dy = kf(t, [tm, tc], [0, 1], cai)
    const x = 480 - 22 * antes + kf(t, [ta, ts - 0.14, ts + 0.05, ts + 0.6], [0, -26, 44, 0])
    const y = 560 + (1 - kf(t, [0, 0.55], [0, 1], quica)) * 860 - 46 * antes + Math.sin(t * 2.6) * 8
    return [mix(x, 1000, dx) + 52 * kf(t, [tg, tg + 0.55], [0, 1]), mix(y, 855, dy) + kf(t, [tc, tc + 0.09, tc + 0.32], [0, 12, 0])]
  }
  const mergulho = kf(T, [tm, tm + 0.28, tc - 0.14, tc + 0.1], [0, 1, 1, 0])
  const joelho = P(tc - 0.1, 0.3, quica), bate = Math.sin(T * 7) * 0.1 * (1 - mergulho) * (1 - joelho * 0.75)
  const asaM = kf(T, [ta, ta + 0.5, ts, tm - 0.3, tm, tm + 0.25, tc - 0.08, tc + 0.25, tg, tg + 0.6], [0.88, 1, 0.8, 0.88, 1.05, 0.12, 0.2, 1, 0.8, 0.86]) + bate
  const olhaPai = kf(T, [ta + 0.1, ta + 0.28, ts - 0.36, ts - 0.2, tk - 0.1, tk + 0.25], [0, 1, 1, 0, 0, 1])
  const M: Pose = {
    q: quadril(T), giro: mergulho * 62, joelho,
    tronco: kf(T, [ta, ta + 0.45, ts - 0.13, ts + 0.05, ts + 0.5, tc, tc + 0.38, tg, tg + 0.55], [0, -13, -17, 20, 3, 6, 42, 42, 20]) + Math.sin(T * 2.4) * joelho * 0.8,
    cabeca: mergulho * -30 + olhaPai * 9 * (1 - chega) + kf(T, [tc, tc + 0.38, tg, tg + 0.55, tx, tx + 0.34], [0, 18, 18, 10, 10, 16]),
    asaE: asaM, asaD: asaM, giraAsa: seg * 30, vento: Math.sin(T * 3) * 4 * (1 - joelho) + mergulho * 8,
    lagrima: P(tt + 0.25, 1.1, suave),
    cara: {
      brava: kf(T, [ts + 0.1, ts + 0.5], [1, 0]) * (1 - olhaPai), triste: Math.max(olhaPai, chega),
      olhar: [mix(6, 4, olhaPai), kf(T, [tc, tc + 0.3], [-2 + olhaPai * 9, 7])],
      aberta: kf(T, [ts - 0.14, ts, ts + 0.45, tm, tm + 0.2, tc, tc + 0.5], [0, 1, 0, 0, 0.75, 0.6, 0]), fecha: morre, iris: '#6B1FB0',
    },
  }
  const coresM: Cores = { roupa: v('corVestido'), cabelo: v('corCabelo'), asa: v('corAsas'), asaClara: interpolateColors(0.28, [0, 1], [v('corAsas'), '#FFFFFF']), pele: '#EBD0E2', metal: '#D9A93C' }
  const j = juntas(M)
  const noCorpo = (r: Pt, t = T) => soma(quadril(t), gira(r, t === T ? M.giro : 0))

  // ---------- Kilam ----------
  const chama = Math.sin(T * 9) * 3, respira = Math.sin(T * 3.4) * (1 - morre)
  const K = { q: [mix(1300, 1255, seg), 905 + (1 - chao) * 420] as Pt, giro: 0, tronco: mix(-84, -50, seg) + respira, cabeca: mix(6, 15, seg) - morre * 20 }
  const k = juntas(K), emK = (r: Pt) => soma(K.q, gira(r, k.g))
  const vivo = (a: string, b: string) => interpolateColors(apaga, [0, 1], [a, b])
  const peleK = vivo('#E2AE85', '#C3B7AC'), roupaK = vivo(v('corRoupa'), '#827A70'), calcaK = vivo('#5F452E', '#5C5751'), peloK = vivo('#B9B9BE', '#CFCFD1')
  const rostoM = soma(j.pescoco, gira([43, -32], j.gc))
  const maoK = (() => {
    const chamando = soma(k.ombroL, [-4 + chama, -106 + Math.sin(T * 2.2) * 12]), peito = emK([22, -62]), solo: Pt = [1292, 926]
    const a = mixP(chamando, peito, P(tc + 0.15, 0.45, suave)), b = mixP(a, rostoM, P(tt, 0.36, suave)), q = P(tx, 0.36, cai)
    return soma(mixP(b, solo, q), [Math.sin(q * Math.PI) * 26, abalo(tx + 0.36, 5, 12)])
  })()
  const peitoK = emK([4, -78])

  // ---------- mãos de Morgana: soltas na luta, presas em Kilam depois do pouso ----------
  const maoP = mixP(
    noCorpo(kp(T, [ta, ta + 0.45, ts - 0.13, ts, ts + 0.32, tm - 0.05, tm + 0.25], [[62, -72], [-74, -172], [-82, -166], [112, -132], [84, -28], [58, -30], [-62, -246]])),
    mixP(soma(k.pescoco, gira([-20, -90], k.gc)), emK([-30, -104]), seg), chega)
  const maoL = mixP(
    noCorpo(kp(T, [ta, ta + 0.45, ts - 0.13, ts + 0.05, ts + 0.5, tm, tm + 0.25], [[72, -48], [140, -128], [144, -132], [38, -34], [92, -36], [86, -40], [84, -232]])),
    k.ombroL, chega)
  const dobraP = kf(T, [ta, ta + 0.3, ts - 0.1, ts + 0.04], [1, -1, -1, 1])
  const angM = kf(T, [ta, ta + 0.45, ts - 0.13, ts], [24, -72, -84, 64])

  // ---------- Kayle (espaço espelhado: ela olha para a esquerda) ----------
  const golpe = P(tk, 0.75, pousa), ve = P(tm + 0.1, 0.7, suave)
  const kx = 1500 + golpe * 140, ky = 470 + (1 - P(0, 0.75, pousa)) * -860 + golpe * 30 + Math.sin(T * 2.1 + 1) * 10
  const susto = kf(T, [tk - 0.55, tk - 0.3], [0, 1])
  const Ka: Pose = {
    q: [0, ky], giro: kf(T, [tk - 0.02, tk + 0.12, tk + 0.8], [0, -26, 0]), tronco: kf(T, [tk - 0.5, tk - 0.2, tk + 0.6, tm + 0.8], [4, -8, -4, 9]), cabeca: ve * 12,
    asaE: 0.94 + Math.sin(T * 6) * 0.08 - ve * 0.2, asaD: 0.94 + Math.sin(T * 6) * 0.08 - ve * 0.2, vento: Math.sin(T * 2.7) * 4 - kf(T, [tk, tk + 0.12, tk + 0.8], [0, 14, 0]),
    cara: { brava: 1 - susto, triste: Math.max(ve, susto * 0.45 * (1 - ve)), olhar: [mix(6, 5, ve), ve * 8], aberta: kf(T, [tk - 0.5, tk - 0.3, tk + 0.7, tk + 1.1], [0, 0.9, 0.7, 0]), fecha: kf(T, [tk - 0.02, tk + 0.06, tk + 0.3, tk + 0.5, tx + 0.02, tx + 0.34], [0, 1, 1, 0, 0, 1]), iris: '#B06A00' },
  }
  const coresK: Cores = { roupa: v('corArmadura'), cabelo: v('corCabelo2'), asa: v('corAsas2'), asaClara: '#FFE9AE', pele: '#F7DCC2', metal: '#C98A1E' }
  const jk = juntas(Ka)
  const maoKa = soma(Ka.q, gira(kp(T, [tk - 0.45, tk - 0.12, tk, tk + 0.14, tk + 0.7, tm + 0.8], [[70, -66], [82, -118], [82, -118], [20, -160], [60, -70], [52, 6]]), Ka.giro))
  const angKa = kf(T, [tk - 0.45, tk - 0.12, tk, tk + 0.14, tk + 0.7, tm + 0.9], [22, -8, -8, -58, 20, 142])

  // ---------- meia espada: na mão, no ar, ricocheteia e crava nos escombros ----------
  const alvo: Pt = [1500 - 105, 275], crava: Pt = [1800, 792]
  const voo = kf(T, [ts, tk], [0, 1], (t) => t), queda = kf(T, [tk, tk + 0.66], [0, 1], (t) => t)
  const espada: Pt = T < tk
    ? soma(mixP(noCorpo([112, -132], ts), alvo, voo), [0, -4 * voo * (1 - voo) * 62])
    : soma(mixP(alvo, crava, queda), [0, -4 * queda * (1 - queda) * 170])
  const angE = 64 + voo * 716 + queda * 112 + abalo(tk + 0.66, 7, 5)

  // ---------- câmera ----------
  const cam = P(tc, Math.max(0.6, tg - tc + 0.7), suave), z = mix(1, v('zoomFinal'), cam) + P(tg, 3, solta) * 0.02
  const sx = abalo(tc, 9) + abalo(tk, 7)
  const camera = `translate(960 ${mix(540, 660, cam) + sx}) scale(${z}) translate(${-mix(960, 1120, cam)} ${-mix(540, 760, cam)})`
  const riscos = kf(T, [tm + 0.08, tm + 0.25, tc - 0.12, tc + 0.05], [0, 1, 1, 0])

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <defs><radialGradient id="luz-do-caido"><stop offset="0%" stopColor={v('corLuz')} stopOpacity={0.95} /><stop offset="45%" stopColor={v('corLuz')} stopOpacity={0.45} /><stop offset="100%" stopColor={v('corLuz')} stopOpacity={0} /></radialGradient></defs>
        <g transform={camera}>
          {/* Kayle */}
          <g transform={`translate(${kx} 0) scale(-1 1)`}>
            <Alada p={Ka} c={coresK} luz maoL={soma(Ka.q, gira(kp(T, [tk - 0.45, tk - 0.15, tk + 0.14, tk + 0.8, tm + 0.8], [[78, -30], [96, -96], [120, -170], [84, -40], [34, -84]]), Ka.giro))} />
            <Lamina p={maoKa} a={angKa} fio={v('corLamina2')} guarda="#C98A1E" />
            <Membro de={jk.ombroP} alvo={maoKa} dobra={1} c1={coresK.roupa} c2={coresK.roupa} mao={coresK.pele} />
            <ellipse cx={jk.ombroP[0]} cy={jk.ombroP[1]} rx={27} ry={22} transform={`rotate(${jk.g - 20} ${jk.ombroP[0]} ${jk.ombroP[1]})`} fill={coresK.roupa} {...linha} />
          </g>
          <Penas T={T} t0={tk} n={8} x0={1400} x1={1800} y0={260} v={260} cor="#FFE39A" />
          <Penas T={T} t0={tm} n={6} x0={400} x1={680} y0={470} v={210} cor={coresM.asaClara} />
          {T >= ts ? <Lamina p={espada} a={angE} pivo={mix(-70, 160, Math.min(1, voo * 5))} fio={v('corLamina')} guarda="#5B2A8C" /> : null}
          {T >= tk && T < tk + 0.34 ? Array.from({ length: 9 }, (_, i) => { const q = (T - tk) / 0.34, a = i * 40 + rnd(i) * 22, r0 = 26 + solta(q) * 90, r1 = 60 + solta(q) * (90 + rnd(i + 3) * 60); const [x0, y0] = gira([r0, 0], a), [x1, y1] = gira([r1, 0], a); return <g key={i} strokeLinecap="round"><path d={`M ${alvo[0] + x0} ${alvo[1] + y0} L ${alvo[0] + x1} ${alvo[1] + y1}`} stroke={PRETO} strokeWidth={20 * (1 - q)} /><path d={`M ${alvo[0] + x0} ${alvo[1] + y0} L ${alvo[0] + x1} ${alvo[1] + y1}`} stroke={i % 2 ? v('corLamina') : v('corLuz')} strokeWidth={10 * (1 - q)} /></g> }) : null}

          {/* escombros de trás */}
          <g transform={`translate(0 ${(1 - chao) * 420})`}>
            <Pedras lista={[[210, 965, 1.25, 12, '#A9A294'], [610, 965, 0.9, 74, '#756F63'], [1590, 905, 1.35, 40, '#A9A294'], [1880, 935, 1.2, 100, '#756F63']]} />
            <path d="M -400 1400 L -400 1000 L -20 1000 L 180 962 L 330 990 L 520 946 L 700 975 L 880 938 L 1040 946 L 1240 930 L 1420 934 L 1560 916 L 1740 948 L 1900 930 L 2300 980 L 2300 1400 Z" fill="#8A8578" {...linha} strokeWidth={8} />
            <path d="M 1610 930 L 1650 735 L 1712 752 L 1690 800 L 1722 815 L 1704 940 Z" fill="#C9C1B0" {...linha} />
          </g>
          <circle cx={peitoK[0]} cy={peitoK[1]} r={(210 + Math.sin(T * 5) * 12) * (1 - apaga * 0.6)} fill="url(#luz-do-caido)" opacity={chao * (1 - apaga)} />

          {/* rastro do mergulho */}
          {riscos > 0 ? [-86, -34, 26, 80].map((d, i) => { const a = soma(M.q, gira([d, 190 + rnd(i) * 60], 58)), b = soma(M.q, gira([d, 190 + rnd(i) * 60 + riscos * (120 + rnd(i + 5) * 130)], 58)); return <path key={d} d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={PRETO} strokeWidth={8 * riscos} strokeLinecap="round" /> }) : null}

          {/* Morgana, atrás de Kilam */}
          <Alada p={M} c={coresM} maoL={maoL} />

          {/* Kilam */}
          <Membro de={k.ombroP} alvo={emK([-36, -8])} dobra={1} c1={roupaK} c2={roupaK} mao={peleK} />
          <Membro de={emK([-8, -2])} alvo={[mix(1488, 1462, seg), 934 + (1 - chao) * 420]} dobra={-1} w={28} l1={110} l2={108} c1={calcaK} c2={calcaK} bota="#3E2E22" />
          <Membro de={emK([10, -4])} alvo={[mix(1506, 1478, seg), 916 + (1 - chao) * 420]} dobra={-1} w={28} l1={110} l2={108} c1={calcaK} c2={calcaK} bota="#3E2E22" />
          <g transform={`translate(${K.q[0]} ${K.q[1]}) rotate(${k.g})`}>
            <path d="M -12 -148 L 12 -148 L 14 -110 L -14 -110 Z" fill={peleK} {...linha} />
            <path d="M -35 -116 Q 0 -134 35 -116 Q 42 -70 38 -30 L 44 26 Q 0 38 -44 26 L -38 -30 Q -42 -70 -35 -116 Z" fill={roupaK} {...linha} />
            <path d="M -14 -124 L 4 -84 L 20 -123" fill={peleK} {...linha} strokeWidth={5} />
            <path d="M -39 -26 Q 0 -16 39 -26 L 41 -8 Q 0 2 -41 -8 Z" fill={calcaK} {...linha} strokeWidth={5} />
          </g>
          <g transform={`translate(${k.pescoco[0]} ${k.pescoco[1]}) rotate(${k.gc})`}>
            <path d="M -41 -56 Q -40 -100 2 -100 Q 46 -98 45 -52 Q 42 -8 8 -4 Q -34 -8 -41 -56 Z" fill={peleK} {...linha} />
            <path d="M -42 -44 Q -46 4 -14 12 L -4 26 L 8 14 L 20 22 Q 50 4 46 -42 Q 32 -30 24 -38 Q 10 -44 -4 -37 Q -24 -28 -42 -44 Z" fill={peloK} {...linha} strokeWidth={6} />
            <path d="M -46 -34 Q -62 -106 -8 -110 Q 38 -112 45 -76 Q 18 -94 -12 -86 Q -30 -74 -31 -42 Z" fill={peloK} {...linha} />
            <ellipse cx={-39} cy={-48} rx={10} ry={13} fill={peleK} {...linha} strokeWidth={5} />
            <path d="M 40 -58 L 47 -62 M -20 -36 L -10 -34" stroke={PRETO} strokeWidth={3} strokeLinecap="round" />
            <Rosto triste={0.8 - seg * 0.5} olhar={[mix(4, -4, seg), -5]} fecha={Math.max(morre, 0.3 + apaga * 0.25, kf(T, [2.8, 2.88, 2.98], [0, 1, 0]))} aberta={kf(T, [tc, tc + 0.4], [0.45 + Math.sin(T * 6) * 0.12, 0])} iris="#4A2F1A" />
          </g>

          {/* o contato: mão dela no ombro dele, mão dele no rosto dela, braço dela por baixo */}
          <Membro de={k.ombroL} alvo={maoK} dobra={1} c1={roupaK} c2={roupaK} mao={peleK} />
          {chega > 0.6 ? <g opacity={Math.min(1, (chega - 0.6) / 0.25)}><Mao p={ossos(j.ombroL, maoL, L1, L2, 1)[1]} pele={coresM.pele} /></g> : null}
          {T < ts ? <Lamina p={ossos(j.ombroP, maoP, L1, L2, dobraP)[1]} a={angM} fio={v('corLamina')} guarda="#5B2A8C" /> : null}
          <Membro de={j.ombroP} alvo={maoP} dobra={dobraP} c1={coresM.roupa} c2={coresM.pele} mao={coresM.pele} />

          {/* a luz dele: pulsa no peito, sobe e some */}
          <circle cx={peitoK[0] + Math.sin(T * 4) * 14 * apaga} cy={peitoK[1] - apaga * 250} r={(17 + Math.sin(T * 5) * 2.5) * (1 - apaga * 0.7)} fill={v('corLuz')} stroke={PRETO} strokeWidth={5} opacity={chao * (1 - apaga * apaga * apaga)} />

          {/* pouso e escombros da frente */}
          {T > tc && T < tc + 1 ? Array.from({ length: 14 }, (_, i) => { const t = T - tc, lado = i % 2 ? 1 : -1, x = 1000 + lado * (50 + t * (170 + rnd(i) * 330)), y = 955 - t * (420 + rnd(i + 4) * 380) + t * t * 1150; return <path key={i} transform={`translate(${x} ${y}) rotate(${t * 260 * lado + i * 40}) scale(${0.13 + rnd(i + 2) * 0.17})`} d={PEDRA} fill="#A9A294" stroke={PRETO} strokeWidth={26} strokeLinejoin="round" /> }) : null}
          {T > tc && T < tc + 0.7 ? [-1, 1, -1, 1].map((l, i) => { const q = (T - tc) / 0.7; return <circle key={i} cx={1000 + l * (90 + i * 26 + solta(q) * 150)} cy={952 - solta(q) * (18 + i * 12)} r={18 + solta(q) * 30} fill="#E4DFD3" stroke={PRETO} strokeWidth={6} opacity={1 - q * q} /> }) : null}
          <g transform={`translate(0 ${(1 - chao) * 420})`}>
            <Pedras lista={[[40, 1050, 1.3, 20, '#756F63'], [400, 1040, 1.1, 60, '#A9A294'], [760, 1040, 1.2, 8, '#756F63'], [985, 1036, 0.95, 96, '#A9A294'], [1230, 1032, 1.05, 14, '#9A9385'], [1508, 988, 0.85, 30, '#A9A294'], [1420, 1055, 1, 110, '#756F63'], [1720, 1035, 1.25, 52, '#A9A294'], [1930, 1050, 1.1, 10, '#756F63']]} />
          </g>
        </g>
      </Desenho>
    </Pagina>
  )
}
