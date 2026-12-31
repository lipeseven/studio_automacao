import React from 'react'
import { Easing } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, mix, num, pag, Pagina, Pt, quica, Risca, rnd, suave, useCena } from '../nega-pergunta-c09/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Devora o sol e avança',
  descricao: 'Mundo desenhado à mão na página branca, em ação contínua: a mulher apagada voa até o sol, devora-o a mordidas e pega fogo; reparte a luz com uma fileira de cavaleiros e avança com eles contra os deuses.',
  motor: 'remotion',
  campos: {
    ...pag,
    tempoSalto: num('Ela salta até o sol em (s)', 0.28),
    tempoMordida1: num('Primeira mordida em (s)', 1.12), tempoMordida2: num('Segunda mordida em (s)', 1.46), tempoMordida3: num('Terceira mordida em (s)', 1.8),
    tempoEngole: num('Engole o resto em (s)', 2.1), tempoAcende: num('Ela pega fogo em (s)', 2.5),
    tempoEntrega: num('Começa a repartir a luz em (s)', 3.08), tempoCavaleiros: num('Último cavaleiro aceso em (s)', 4.9),
    tempoParte: num('O exército parte em (s)', 5.88), tempoDeuses: num('Os deuses rugem em (s)', 7.1), tempoGolpe: num('Golpe nos deuses em (s)', 7.8),
    corSol: cor('Cor do sol e da luz', '#FFC23D'), corFogo: cor('Cor do fogo', '#FF7A1F'), corCapa: cor('Cor das capas', '#8E2230'), corDeus: cor('Cor das penas do deus', '#2F6E78'),
  },
}

const PRETO = '#111111', CHAO = 950
const rad = (g: number) => (g * Math.PI) / 180

// ---------- Traço à mão ----------
// Contorno de lados levemente tortos. O tremor é fixo por ponto: não pisca nem salta quando os pontos se movem.
function forma(p: Pt[], s: number, k = 5, fecha = true) {
  const j = (i: number) => (rnd(s * 13.7 + i) - 0.5) * k
  const q = p.map(([x, y], i): Pt => [x + j(i), y + j(i + 50)])
  let d = `M ${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`
  for (let i = 1; i < q.length + (fecha ? 1 : 0); i++) {
    const a = q[i - 1], b = q[i % q.length]
    d += ` Q ${((a[0] + b[0]) / 2 + j(i + 100) * 1.6).toFixed(1)} ${((a[1] + b[1]) / 2 + j(i + 150) * 1.6).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
  }
  return fecha ? `${d} Z` : d
}
// Duas passadas de caneta: a grossa e uma fina que não coincide com ela.
function F({ p, c = 'none', s = 1, w = 7, k = 5, aberta }: { p: Pt[]; c?: string; s?: number; w?: number; k?: number; aberta?: boolean }) {
  return (
    <g stroke={PRETO} strokeLinejoin="round" strokeLinecap="round">
      <path d={forma(p, s, k, !aberta)} fill={aberta ? 'none' : c} strokeWidth={w} />
      <path d={forma(p, s + 31, k * 1.5, !aberta)} fill="none" strokeWidth={w * 0.4} />
    </g>
  )
}
const circulo = (x: number, y: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r])

function mixCor(a: string, b: string, t: number) {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) || 0)
  const x = h(a), y = h(b), u = Math.max(0, Math.min(1, t))
  return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], u))).join(',')})`
}

// Língua de fogo (ou pena) da base até a ponta.
function lingua(b: Pt, t: Pt, w: number, curva: number) {
  const dx = t[0] - b[0], dy = t[1] - b[1], l = Math.hypot(dx, dy) || 1
  const nx = -dy / l, ny = dx / l, mx = b[0] + dx * 0.5 + nx * curva, my = b[1] + dy * 0.5 + ny * curva
  const f = (v: number) => v.toFixed(1)
  return `M ${f(b[0] + nx * w)} ${f(b[1] + ny * w)} Q ${f(mx + nx * w * 1.15)} ${f(my + ny * w * 1.15)} ${f(t[0])} ${f(t[1])} Q ${f(mx - nx * w * 0.75)} ${f(my - ny * w * 0.75)} ${f(b[0] - nx * w)} ${f(b[1] - ny * w)} Z`
}
function Chama({ b, t, w, curva = 0, c, miolo, brasa = 0 }: { b: Pt; t: Pt; w: number; curva?: number; c: string; miolo?: string; brasa?: number }) {
  return (
    <g strokeLinejoin="round">
      <path d={lingua(b, t, w, curva)} fill={c} stroke={PRETO} strokeWidth={6} />
      {miolo && brasa > 0.02 ? <path d={lingua(b, [mix(b[0], t[0], 0.7 * brasa), mix(b[1], t[1], 0.7 * brasa)], w * 0.45 * brasa, curva * 0.6)} fill={miolo} /> : null}
    </g>
  )
}

// Articulação de dois ossos: devolve o cotovelo/joelho e a ponta alcançada.
function junta(a: Pt, alvo: Pt, l: number, dobra: 1 | -1): [Pt, Pt] {
  const dx = alvo[0] - a[0], dy = alvo[1] - a[1], d = Math.max(8, Math.min(l * 2 - 1, Math.hypot(dx, dy))), ang = Math.atan2(dy, dx)
  const g = ang + dobra * Math.acos(Math.min(1, d / (2 * l)))
  return [[a[0] + Math.cos(g) * l, a[1] + Math.sin(g) * l], [a[0] + Math.cos(ang) * d, a[1] + Math.sin(ang) * d]]
}
// Braço ou perna com placa pontuda na junta.
function Membro({ de, ate, l, dobra, c, w = 26, placa, pe }: { de: Pt; ate: Pt; l: number; dobra: 1 | -1; c: string; w?: number; placa: string; pe?: boolean }) {
  const [m, f] = junta(de, ate, l, dobra)
  const d = `M ${de[0]} ${de[1]} L ${m[0].toFixed(1)} ${m[1].toFixed(1)} L ${f[0].toFixed(1)} ${f[1].toFixed(1)}`
  const ga = (Math.atan2(f[1] - m[1], f[0] - m[0]) * 180) / Math.PI
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke={PRETO} strokeWidth={w + 12} /><path d={d} stroke={c} strokeWidth={w} />
      {pe ? <g transform={`translate(${f[0]} ${f[1]}) rotate(${ga - 90})`}><F p={[[-14, -26], [13, -26], [16, -10], [46, 2], [-16, 4]]} c={placa} s={3} w={6} k={3} /></g>
        : <g transform={`translate(${f[0]} ${f[1]})`}><F p={circulo(0, 0, w * 0.6, 8)} c={placa} s={4} w={6} k={3} /></g>}
      <g transform={`translate(${m[0]} ${m[1]}) rotate(${ga})`}><F p={[[-16, -15], [14, -17], [34, 0], [14, 15], [-14, 14], [-6, 0]]} c={placa} s={5} w={6} k={3} /></g>
    </g>
  )
}

// Espada de lâmina escura com miolo em brasa. Punho em (0, 0), lâmina para a direita.
const Espada = ({ x, y, ang, brasa, sol, fogo, e = 1 }: { x: number; y: number; ang: number; brasa: number; sol: string; fogo: string; e?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${e})`}>
    <F p={[[-42, -6], [10, -7], [10, 7], [-42, 6], [-54, 0]]} c="#4A4048" s={7} w={6} k={3} />
    <F p={[[24, -17], [70, -25], [196, -19], [268, 0], [198, 18], [70, 25], [24, 17]]} c="#2B2428" s={8} />
    <path d={forma([[52, -6], [120, -9], [212, -3], [236, 0], [208, 4], [118, 8], [52, 6]], 9, 3)} fill={mixCor('#55505A', fogo, brasa)} />
    <path d={forma([[60, -2], [140, -3], [200, 0], [140, 3], [60, 2]], 10, 1)} fill={mixCor('#55505A', '#FFF1B8', brasa)} />
    <F p={[[8, -12], [0, -46], [26, -30], [40, -42], [36, -8], [36, 8], [40, 42], [26, 30], [0, 46], [8, 12]]} c="#3A3036" s={11} w={6} k={3} />
    <circle cx={22} r={10} fill={mixCor('#6A646E', sol, brasa)} stroke={PRETO} strokeWidth={5} />
  </g>
)

// ---------- A mulher que devora o sol (pés em 0,0; cerca de 410 de altura; olha para a direita) ----------
type DaMulher = { x: number; y: number; s: number; giro: number; T: number; fogo: number; frente: Pt; tras: Pt; espada: number; peA: Pt; peB: Pt; agacha: number; boca: number; asa: number; gole: number; vento: number; sol: string; chama: string }
function Asa({ T, fogo, chama, sol, giro, e, s }: { T: number; fogo: number; chama: string; sol: string; giro: number; e: number; s: number }) {
  const osso: Pt[] = [[0, 0], [-62, -78], [-138, -128], [-222, -138]]
  const pontas: Pt[] = [[-96, 76], [-150, 62], [-202, 34], [-246, -8], [-280, -58], [-298, -112], [-288, -172]]
  return (
    <g transform={`translate(-14 -298) rotate(${giro}) scale(${e})`}>
      {pontas.map(([px, py], i) => {
        const u = (i / 6) * 2.99, k = Math.floor(u), f = u - k, b: Pt = [mix(osso[k][0], osso[k + 1][0], f), mix(osso[k][1], osso[k + 1][1], f)]
        const cresce = 1 + fogo * (0.16 + 0.06 * Math.sin(T * 7 + i * 1.9 + s)), bal = Math.sin(T * 5.2 + i * 1.3 + s) * (3 + 12 * fogo)
        return <Chama key={i} b={b} t={[px * cresce, py * cresce + bal]} w={30} curva={14 + bal * 0.6} c={mixCor(i % 2 ? '#2B2B31' : '#393940', chama, fogo)} miolo={sol} brasa={fogo} />
      })}
      <F p={[[-6, 16], [-70, -58], [-140, -106], [-214, -118], [-262, -152], [-222, -154], [-206, -196], [-184, -154], [-146, -148], [-130, -192], [-112, -136], [-74, -102], [-66, -142], [-42, -84], [12, -14]]} c={mixCor('#1F1F24', '#33211F', fogo)} s={12 + s} />
    </g>
  )
}
function Mulher(m: DaMulher) {
  const { T, fogo, sol, chama } = m
  const arm = mixCor('#3C3C43', '#2C2023', fogo), placa = mixCor('#5A5A62', '#5B3A32', fogo), pele = mixCor('#9A979E', '#E89150', fogo)
  const pano = mixCor('#4A4A51', '#A3301C', fogo), v = m.vento
  const bal = (i: number) => Math.sin(T * 6 + i * 1.7) * (3 + v * 8)
  const cabelo: { b: Pt; cai: Pt; arde: Pt }[] = [
    { b: [-14, -352], cai: [-46, -270], arde: [-104, -312] }, { b: [-22, -368], cai: [-60, -290], arde: [-140, -358] },
    { b: [-18, -388], cai: [-62, -318], arde: [-128, -412] }, { b: [-2, -400], cai: [-50, -352], arde: [-84, -446] },
  ]
  const quadril: Pt = [0, -192 + m.agacha]
  return (
    <g transform={`translate(${m.x} ${m.y}) scale(${m.s}) rotate(${m.giro} 0 -200)`}>
      <g transform={`translate(0 ${m.agacha})`}>
        {fogo > 0.01 ? (
          <g transform={`translate(4 -384) rotate(${T * 16}) scale(${fogo})`}>
            {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`rotate(${i * 36})`}><F p={[[-11, -64], [0, -100 - (i % 2) * 16], [11, -64]]} c={sol} s={i + 40} w={6} k={3} /></g>)}
            <circle r={62} fill="none" stroke={PRETO} strokeWidth={22} /><circle r={62} fill="none" stroke={sol} strokeWidth={11} />
          </g>
        ) : null}
        <Asa T={T + 0.4} fogo={fogo} chama={mixCor('#C8481A', chama, 0.35)} sol={chama} giro={m.asa * 1.15 + 20} e={0.86} s={2} />
        <Asa T={T} fogo={fogo} chama={chama} sol={sol} giro={m.asa} e={1} s={1} />
        <Espada x={junta([-22, -300], m.tras, 80, 1)[1][0]} y={junta([-22, -300], m.tras, 80, 1)[1][1]} ang={m.espada} brasa={fogo} sol={sol} fogo={chama} />
        <Membro de={[-22, -300]} ate={m.tras} l={80} dobra={1} c={arm} placa={placa} w={22} />
      </g>
      <Membro de={[quadril[0] - 12, quadril[1]]} ate={m.peB} l={98} dobra={-1} c={arm} placa={placa} pe />
      <Membro de={[quadril[0] + 12, quadril[1]]} ate={m.peA} l={98} dobra={-1} c={arm} placa={placa} pe />
      <g transform={`translate(0 ${m.agacha})`}>
        <F p={[[-27, -230], [27, -230], [46 - v * 26, -150 + bal(0)], [26 - v * 30, -166], [12 - v * 44, -108 + bal(1)], [-6 - v * 36, -148], [-30 - v * 60, -92 + bal(2)], [-38 - v * 36, -146], [-66 - v * 56, -118 + bal(3)]]} c={pano} s={14} />
        <F p={[[-36, -314], [38, -314], [34, -268], [22, -238], [28, -216], [0, -198], [-28, -216], [-22, -238], [-32, -268]]} c={arm} s={15} />
        <F p={[[-24, -232], [0, -222], [26, -232]]} s={16} aberta w={5} />
        {m.gole > 0.01 && m.gole < 0.99 ? <circle cx={6} cy={mix(-338, -262, m.gole)} r={14 + 16 * Math.sin(m.gole * Math.PI)} fill={sol} stroke={PRETO} strokeWidth={5} /> : null}
        <circle cx={4} cy={-282} r={13} fill={mixCor('#26262B', sol, fogo)} stroke={PRETO} strokeWidth={6} />
        <F p={[[-52, -330], [-84, -366], [-40, -346], [-34, -380], [-18, -340], [-14, -304], [-46, -294], [-86, -300], [-58, -312]]} c={placa} s={17} />
        {/* cabeça: avança e cresce a cada mordida */}
        <g transform={`translate(${m.boca * 16} ${m.boca * 4}) rotate(${-m.boca * 10} 0 -360) translate(0 -350) scale(${1 + m.boca * 0.22}) translate(0 350)`}>
          {cabelo.map((c, i) => <Chama key={i} b={c.b} t={[mix(c.cai[0], c.arde[0], fogo) - v * 26 + bal(i) * 0.6, mix(c.cai[1], c.arde[1], fogo) + v * 20 + bal(i + 4) * (0.4 + fogo)]} w={17} curva={-10 + bal(i) * 0.5} c={mixCor(i % 2 ? '#55555D' : '#48484F', i % 2 ? sol : chama, fogo)} miolo="#FFF1B8" brasa={fogo * 0.8} />)}
          <F p={[[-10, -340], [16, -340], [14, -318], [-12, -318]]} c={pele} s={18} w={6} k={2} />
          <F p={[[-24, -394], [4, -406], [30, -394], [37, -372], [44, -362], [35, -354], [30, -336], [10, -328], [-14, -338], [-28, -364]]} c={pele} s={19} k={3} />
          <F p={[[-14, -372], [-52, -398], [-28, -358], [-12, -354]]} c={pele} s={20} w={6} k={2} />
          <F p={[[-27, -384], [-22, -408], [-4, -400], [8, -430], [18, -402], [36, -408], [36, -384], [6, -390]]} c={mixCor('#6A6A72', sol, fogo)} s={21} w={6} k={3} />
          <path d="M 10 -376 L 32 -369" stroke={PRETO} strokeWidth={6} strokeLinecap="round" />
          <path d="M 13 -368 L 30 -364" stroke={mixCor('#EDEDF0', '#FFF6C8', fogo)} strokeWidth={6} strokeLinecap="round" />
          {m.boca > 0.03 ? <g><ellipse cx={30} cy={-346} rx={8 + 15 * m.boca} ry={3 + 21 * m.boca} fill="#3A0E12" stroke={PRETO} strokeWidth={5} /><path d={`M ${30 - 11 * m.boca} ${-346 - 15 * m.boca} L ${30 - 3 * m.boca} ${-346 - 3 * m.boca} L ${30 + 3 * m.boca} ${-346 - 16 * m.boca} L ${30 + 10 * m.boca} ${-346 - 3 * m.boca} L ${30 + 16 * m.boca} ${-346 - 14 * m.boca} Z`} fill="#fff" /></g>
            : <path d="M 20 -346 L 35 -348" stroke={PRETO} strokeWidth={5} strokeLinecap="round" />}
        </g>
        <Membro de={[16, -300]} ate={m.frente} l={86} dobra={1} c={arm} placa={placa} w={23} />
        <F p={[[0, -322], [10, -350], [28, -330], [54, -374], [50, -324], [84, -322], [52, -300], [40, -278], [6, -288]]} c={placa} s={22} />
      </g>
    </g>
  )
}

// ---------- Cavaleiro de armadura preta (pés em 0,0; cerca de 360 de altura; olha para a direita) ----------
function Cavaleiro({ x, dir, luz, ergue, corre, fase, T, i, sol, chama, capa }: { x: number; dir: number; luz: number; ergue: number; corre: number; fase: number; T: number; i: number; sol: string; chama: string; capa: string }) {
  const passo = (f: number): Pt => [Math.cos(f) * 78 * corre, -Math.max(0, -Math.sin(f)) * 56 * corre]
  const a = passo(fase), b = passo(fase + Math.PI)
  const pa: Pt = [a[0] + 24 * (1 - corre), a[1]], pb: Pt = [b[0] - 24 * (1 - corre), b[1]]
  const desce = corre * (18 - Math.abs(Math.sin(fase)) * 12) + Math.sin(T * 2.4 + i) * 2
  const arm = mixCor('#2A2A30', '#241D24', luz), placa = mixCor('#4B4B53', '#4A3B45', luz), cp = mixCor('#45424B', capa, luz)
  const mao: Pt = [mix(mix(56, 48, ergue), 78, corre), mix(mix(-206, -372, ergue), -262 + Math.sin(fase * 2) * 8, corre)]
  const ang = mix(mix(90, -82, ergue), -28 + Math.sin(fase) * 5, corre)
  const v = (n: number) => Math.sin(T * (4 + corre * 5) + n * 1.4 + i) * (4 + corre * 12)
  const recuo = corre * 110, sobe = corre * 74
  const ombro: Pt = [14, -278], [, punho] = junta(ombro, mao, 78, 1)
  return (
    <g transform={`translate(${x} ${CHAO}) scale(${dir} 1) rotate(${corre * 7} 0 -160)`}>
      <g transform={`translate(0 ${desce})`}>
        <F p={[[14, -296], [-28, -300], [-52 - recuo * 0.5, -190 - sobe * 0.5 + v(0)], [-74 - recuo, -34 - sobe * 1.6 + v(1)], [-50 - recuo * 0.9, -58 - sobe + v(2)], [-34 - recuo * 0.85, -16 - sobe * 1.1 + v(3)], [-14 - recuo * 0.6, -54 - sobe * 0.8 + v(4)], [8 - recuo * 0.4, -22 - sobe * 0.9 + v(5)], [16, -170]]} c={cp} s={60 + i} />
      </g>
      <Membro de={[-12, -164 + desce]} ate={pb} l={84} dobra={-1} c={arm} placa={placa} w={28} pe />
      <Membro de={[12, -164 + desce]} ate={pa} l={84} dobra={-1} c={arm} placa={placa} w={28} pe />
      <g transform={`translate(0 ${desce})`}>
        <F p={[[-40, -290], [40, -290], [36, -232], [26, -196], [40, -150], [14, -166], [0, -128], [-14, -166], [-40, -150], [-26, -196], [-36, -232]]} c={arm} s={24} />
        <F p={[[-30, -202], [0, -190], [30, -202]]} s={25} aberta w={5} />
        <circle cx={5} cy={-246} r={14 + 3 * luz * Math.sin(T * 6 + i)} fill={mixCor('#1C1C20', sol, luz)} stroke={PRETO} strokeWidth={6} />
        <F p={[[-54, -306], [-92, -334], [-48, -322], [-40, -350], [-18, -312], [-22, -276], [-60, -272], [-88, -280], [-62, -290]]} c={placa} s={26 + i} />
        {/* elmo de chifres curvos */}
        <F p={[[-20, -350], [-54, -362], [-74, -394], [-64, -430], [-52, -396], [-30, -378], [-10, -374]]} c="#D9D2C6" s={27} />
        <F p={[[-30, -306], [-32, -346], [-16, -374], [10, -380], [32, -364], [40, -336], [48, -316], [30, -300], [4, -290]]} c={arm} s={28} />
        <F p={[[16, -356], [44, -374], [58, -404], [48, -436], [40, -402], [20, -384], [2, -376]]} c="#D9D2C6" s={29} />
        <F p={[[-2, -376], [6, -402], [16, -374], [14, -346], [4, -346]]} c={placa} s={30} w={6} k={3} />
        <path d={forma([[6, -340], [38, -334], [36, -325], [18, -328], [16, -306], [10, -306], [10, -328], [6, -330]], 32, 2)} fill={mixCor('#6C6973', sol, luz)} stroke={PRETO} strokeWidth={4} />
        <Espada x={punho[0]} y={punho[1]} ang={ang} brasa={luz} sol={sol} fogo={chama} e={0.74} />
        <Membro de={ombro} ate={mao} l={78} dobra={1} c={arm} placa={placa} w={24} />
        <F p={[[-4, -304], [8, -330], [26, -310], [52, -346], [50, -304], [78, -296], [46, -276], [6, -270]]} c={placa} s={33 + i} />
      </g>
    </g>
  )
}

// ---------- Sol que se come ----------
// Cada mordida abre vários dentes de uma vez; a borda preta da mordida sai de uma segunda máscara, um pouco menor.
const MORDIDAS: [number, number, number][][] = [
  [[-150, 0, 82], [-130, 85, 62], [-130, -85, 62], [-210, 0, 92], [-190, 116, 82], [-190, -116, 82]],
  [[-75, 0, 85], [-60, 100, 75], [-60, -100, 75], [-120, 140, 56], [-120, -140, 56], [-90, 196, 72], [-90, -196, 72]],
  [[5, 0, 88], [15, 105, 80], [15, -105, 80], [-30, 164, 62], [-30, -164, 62], [0, 214, 72], [0, -214, 72]],
]
function SolMordido({ T, b, sol }: { T: number; b: number[]; sol: string }) {
  const raios = Array.from({ length: 13 }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / 13 + rnd(i) * 7 + Math.sin(T * 2.2 + i) * 3})`} d={forma([[-24, -146], [rnd(i + 3) * 14 - 7, -186 - rnd(i + 5) * 18], [24, -145]], i + 70, 4)} />)
  const buracos = (menos: number) => MORDIDAS.flatMap((m, k) => m.map(([x, y, r], i) => (b[k] > 0 ? <circle key={`${k}-${i}`} cx={x} cy={y} r={Math.max(0, r * b[k] - menos)} fill="#000" /> : null)))
  const mascara = (id: string, menos: number) => <mask id={id} maskUnits="userSpaceOnUse" x={-320} y={-320} width={640} height={640}><rect x={-320} y={-320} width={640} height={640} fill="#fff" />{buracos(menos)}</mask>
  const disco = forma(circulo(0, 0, 150, 18), 77, 5)
  return (
    <g>
      <defs>{mascara('devora-c02-borda', 9)}{mascara('devora-c02-cheio', 0)}</defs>
      <g mask="url(#devora-c02-borda)" fill={PRETO} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">{raios}<path d={disco} /></g>
      <g mask="url(#devora-c02-cheio)" stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
        <g fill={sol}>{raios}</g><path d={disco} fill={sol} />
        <path d={forma(circulo(14, -8, 104, 14), 78, 8)} fill="#FFE08A" stroke="none" />
        <path d="M 74 -84 Q 112 -40 100 26 M 40 60 Q 76 60 92 78" fill="none" stroke="#C9851A" strokeWidth={7} strokeLinecap="round" />
      </g>
    </g>
  )
}

// ---------- Deuses Antigos ----------
const Olho = ({ x, y, r, giro, abre }: { x: number; y: number; r: number; giro: number; abre: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`}>
    <F p={circulo(0, 0, r, 10).map(([a, b]): Pt => [a * 0.72, b])} c="#1A0A14" s={Math.round(r)} w={6} k={3} />
    <ellipse rx={r * 0.42 * abre} ry={r * 0.62 * abre} fill="#FF2D5E" /><ellipse rx={r * 0.1} ry={r * 0.44 * abre} fill={PRETO} />
  </g>
)
// Ave colossal de máscara de osso, chifres e três olhos (a máscara fica em volta de 0,0).
function Rapina({ T, ruge, levanta, dor, penas }: { T: number; ruge: number; levanta: number; dor: number; penas: string }) {
  const r = Math.sin(T * 2.2) * 6
  const escuro = mixCor(penas, '#0C1418', 0.62)
  const dorso: Pt[] = [[-10, -160], [40, -250], [110, -290], [190, -330], [280, -338], [370, -318], [460, -290], [560, -250]]
  return (
    <g>
      {dorso.map(([x, y], i) => <Chama key={i} b={[x + 60, y + 150]} t={[x + Math.sin(T * 2.6 + i) * 8 - ruge * 10, y - r - ruge * (i % 2 ? 26 : 10)]} w={46} curva={-18} c={i % 2 ? penas : escuro} />)}
      <F p={[[-20, -90], [70, -170], [260, -214], [520, -190], [900, -130], [900, 392], [70, 392], [30, 350], [62, 300], [-14, 282], [40, 220], [-44, 190], [10, 130]]} c={escuro} s={80} w={9} k={12} />
      {[[150, 60], [250, 10], [250, 150], [370, 70], [360, 220], [140, 210]].map(([x, y], i) => <F key={i} aberta p={[[x - 44, y - 20], [x - 10, y + 34 + r * 0.5], [x + 34, y - 22]]} s={82 + i} w={8} />)}
      {/* garra erguida */}
      <g transform={`translate(70 290) rotate(${-ruge * 26 + dor * 20 + r * 0.4})`}>
        {[-1, 0, 1].map((k) => <F key={k} p={[[-10, -24 + k * 26], [-84, -40 + k * 40], [-142, 12 + k * 40], [-80, -2 + k * 36], [-10, 14 + k * 24]]} c="#5B1B2A" s={90 + k} />)}
        <F p={circulo(6, 0, 44, 9)} c={escuro} s={93} />
      </g>
      <g transform={`translate(${-ruge * 26 + dor * 46} ${(1 - levanta) * 90 + r - dor * 14}) rotate(${(1 - levanta) * -16 + ruge * 5 + dor * 15}) scale(${1 + ruge * 0.07})`}>
        <g transform={`rotate(${ruge * 24} 20 100)`}><F p={[[-66, 104], [30, 84], [6, 146], [-34, 200], [-40, 150]]} c="#A79F98" s={95} /></g>
        <F p={[[-92, -52], [-140, -112], [-164, -236], [-116, -164], [-52, -92]]} c="#E4DCCB" s={96} />
        <F p={[[-122, -58], [-62, -98], [0, -82], [66, -100], [106, -30], [86, 48], [32, 88], [-8, 108], [-34, 190], [-64, 118], [-106, 72], [-128, 0]]} c="#CFC9C4" s={97} w={9} />
        <F p={[[-14, -78], [-24, -174], [-94, -282], [24, -226], [98, -116], [68, -28], [30, -20], [34, -70]]} c="#E4DCCB" s={98} />
        <Olho x={-34} y={-30} r={46} giro={12} abre={0.8 + ruge * 0.35} /><Olho x={-84} y={38} r={25} giro={-24} abre={0.8 + ruge * 0.35} /><Olho x={46} y={24} r={30} giro={28} abre={0.8 + ruge * 0.35} />
        <Risca d="M -70 -84 L -38 -50 L -52 -8 L -10 30 L -24 74 L 12 100" q={Math.min(1, dor * 1.4)} w={9} />
      </g>
    </g>
  )
}
// Fera de focinho de osso e gengiva rosada, atrás da ave.
function Fera({ T, ruge }: { T: number; ruge: number }) {
  const r = Math.sin(T * 2.7 + 1) * 5, pelo = '#4A3B57'
  return (
    <g transform={`translate(${-ruge * 34} ${r})`}>
      {[[20, -170], [90, -196], [170, -190], [250, -150], [300, -80]].map(([x, y], i) => <Chama key={i} b={[x + 10, y + 130]} t={[x + 34 + Math.sin(T * 3 + i) * 6, y]} w={42} curva={16} c={i % 2 ? pelo : '#33283E'} />)}
      <F p={[[-10, -70], [70, -110], [190, -110], [330, -20], [420, 300], [60, 300], [90, 190], [30, 120]]} c={pelo} s={100} w={9} k={10} />
      <g transform={`rotate(${ruge * 17} 70 30)`}>
        <F p={[[80, 40], [-40, 48], [-150, 34], [-168, 58], [-60, 96], [70, 100]]} c="#D8D0C4" s={101} />
        {[-140, -104, -66, -28].map((x, i) => <F key={i} p={[[x - 12, 42], [x + 2, 6], [x + 14, 44]]} c="#fff" s={102 + i} w={5} k={2} />)}
      </g>
      <g transform={`rotate(${-ruge * 13} 70 0)`}>
        <path d={forma([[70, 34], [-60, 26], [-150, 14], [-150, -10], [70, -10]], 106, 4)} fill="#E0578A" stroke={PRETO} strokeWidth={6} />
        <F p={[[96, -70], [20, -88], [-60, -56], [-164, -46], [-190, -14], [-170, 8], [-60, 10], [40, 14], [100, 20]]} c="#D8D0C4" s={107} />
        {[-158, -118, -78, -36].map((x, i) => <F key={i} p={[[x - 13, 6], [x + 1, 44], [x + 15, 8]]} c="#fff" s={108 + i} w={5} k={2} />)}
        <F p={[[10, -52], [44, -62], [66, -38], [30, -32]]} c="#FF2D5E" s={112} w={6} k={3} />
        <F p={[[70, -70], [84, -160], [128, -84]]} c={pelo} s={113} />
      </g>
    </g>
  )
}

// Árvore seca ao fundo, só para dar profundidade à câmera.
function Seca({ x, s, e }: { x: number; s: number; e: number }) {
  const g = (i: number) => rnd(s * 9 + i) * 40 - 20
  return (
    <g transform={`translate(${x} ${CHAO}) scale(${e})`} fill="none" stroke="#DAD8DF" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M 0 0 Q ${g(1)} -120 ${g(2)} -230 Q ${g(3)} -320 ${40 + g(4)} -420`} strokeWidth={22} />
      <path d={`M ${g(2)} -230 Q -70 -270 ${-120 + g(5)} -350 M ${-66 + g(5) * 0.4} -286 L -140 -284 M ${g(2) * 0.6} -170 Q 70 -210 ${126 + g(6)} -290 M 80 -226 L 150 -222`} strokeWidth={12} />
    </g>
  )
}

const N = 5
const xCav = (i: number) => 1350 + i * 290
const investe = Easing.bezier(0.45, 0, 0.8, 0.85)
const S = 1.2 // escala da mulher
const PAIRA: Pt = [700, 880] // onde ela paira para comer

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo, golpe } = useCena(fps)
  const t = (k: string, p: number) => Number(campos[k] ?? p)
  const tS = t('tempoSalto', 0.28), tM = [t('tempoMordida1', 1.12), t('tempoMordida2', 1.46), t('tempoMordida3', 1.8)], tEng = t('tempoEngole', 2.1), tAc = t('tempoAcende', 2.5)
  const tE = t('tempoEntrega', 3.08), tC = t('tempoCavaleiros', 4.9), tP = t('tempoParte', 5.88), tD = t('tempoDeuses', 7.1), tG = t('tempoGolpe', 7.8)
  const sol: string = campos.corSol || '#FFC23D', chama: string = campos.corFogo || '#FF7A1F', capa: string = campos.corCapa || '#8E2230', penas: string = campos.corDeus || '#2F6E78'
  const fim = quadros / fps, durInv = Math.max(0.3, tG - tP)

  // Ela
  const salto = P(tS, Math.max(0.3, tM[0] - tS - 0.16), suave), fogo = P(tAc, 0.45, quica), aceso = Math.min(1, fogo)
  const desloca = P(tE - 0.2, 1, suave), inv = P(tP, durInv, investe), recua = P(tG, 0.6)
  const impulso = Math.sin(Math.PI * P(tP - 0.32, 0.5, suave))
  const flutua = Math.sin((T - tAc) * 2.6) * 10 * P(tAc, 0.6) * (1 - inv)
  const mx = mix(330, PAIRA[0], salto) + 200 * desloca - impulso * 60 + 2500 * inv - recua * 44
  const my = mix(CHAO, PAIRA[1], salto) - Math.sin(Math.PI * salto) * 70 - 10 * desloca + flutua - Math.sin(Math.PI * inv) * 120 - inv * 70 - recua * 16
  const voo = P(tP - 0.05, 0.4, suave), agacha = 46 * Math.sin(Math.PI * Math.min(1, P(tS - 0.28, 0.56, suave))) + impulso * 16
  const giro = 16 * Math.sin(Math.PI * salto) + voo * 24 - impulso * 8 - recua * 8 - 8 * Math.sin(Math.PI * P(tAc - 0.05, 0.7, suave))
  const boca = Math.max(...tM.map((m) => golpe(m, 0.2, 0.16)), golpe(tEng + 0.16, 0.2, 0.2))
  const morde = tM.map((m) => P(m - 0.1, 0.14)), puxa = tM.map((m) => P(m - 0.12, 0.2, suave))
  const engole = P(tEng, 0.26, suave), gole = P(tEng + 0.2, Math.max(0.15, tAc - tEng - 0.1), suave)

  // Sol nas medidas dela: chega mais perto a cada mordida, sempre apoiado na palma
  const sx = 248 - 60 * puxa[0] - 70 * puxa[1] - 70 * puxa[2]
  const apoio = 150 - sx, palma: Pt = [150, -360 + Math.sqrt(Math.max(0, 150 * 150 - apoio * apoio))]

  // Repartir a luz
  const voa = 0.45, sai = (i: number) => tE + 0.1 + (i * Math.max(0.2, tC - tE - voa - 0.1)) / (N - 1)
  const chega = (i: number) => sai(i) + voa
  const arremesso = Array.from({ length: N }, (_, i) => golpe(sai(i), 0.14, 0.2)).reduce((a, b) => Math.max(a, b), 0)
  const ergueMao = P(tE - 0.3, 0.35, suave) * (1 - voo), abre = Math.sin(Math.PI * P(tAc - 0.05, 0.7, suave))
  const segura = P(tS + 0.2, 0.5, suave) * (1 - P(tEng + 0.05, 0.3, suave))
  let frente: Pt = [mix(56, palma[0], segura), mix(-216, palma[1], segura)]
  frente = [mix(frente[0], 104, abre), mix(frente[1], -398, abre)]
  frente = [mix(frente[0], 118 + arremesso * 52, ergueMao), mix(frente[1], -352 + arremesso * 26, ergueMao)]
  frente = [mix(frente[0], -48, voo), mix(frente[1], -226, voo)]
  const talho = P(tG - 0.16, 0.24, suave)
  const tras: Pt = [mix(mix(-64, -20, voo), 126, talho), mix(mix(-222, -402, voo) - abre * 40, -306, talho)]
  const espada = 145 + voo * 105 + talho * 128
  const bate = Math.sin(T * (3.2 + voo * 6)) * (3 + 5 * voo + 7 * Math.sin(Math.PI * salto))
  const asa = -giro * 0.95 - 12 + 12 * aceso + bate + agacha * -0.2
  const peA: Pt = [mix(32, 16, salto) - voo * 46, -salto * (14 + Math.sin(T * 2.6) * 5) - voo * 14], peB: Pt = [mix(-32, -34, salto) - voo * 52, salto * Math.sin(T * 2.6 + 1) * 6 - voo * 40]
  const maoMundo: Pt = [mx + S * (frente[0] + 14), my + S * (frente[1] - 16)]

  // Exército: acelera e segue correndo até o corte
  const corrida = (i: number) => {
    const t0 = tP + (N - 1 - i) * 0.05, u = Math.max(0, Math.min(1, (T - t0) / Math.max(0.5, fim + 0.1 - t0))), a = 0.3
    return (2650 + i * 150 - xCav(i)) * ((u < a ? (u * u) / (2 * a) : u - a / 2) / (1 - a / 2))
  }

  // Câmera única, presa ao chão
  const cInv = (P(tP, durInv, suave) + inv) / 2, cEnt = P(tE - 0.1, Math.max(0.5, tC - tE), suave), cCome = P(0, Math.max(0.6, tEng), suave)
  const cx = 900 - 40 * cCome + 730 * cEnt + 40 * P(tC, 0.9, suave) + 1870 * cInv + 40 * recua + abalo(tG, 16)
  const z = 0.96 + 0.08 * cCome - 0.19 * cEnt + 0.03 * recua
  const cy = CHAO + abalo(tG + 0.02, 12) + tM.reduce((a, m) => a + abalo(m, 6, 10), 0)
  const camera = (par: number) => `translate(960 ${CHAO}) scale(${z}) translate(${-cx * par} ${-cy})`

  const ruge = P(tD, 0.3, quica) * (1 - 0.6 * P(tG, 0.3)), levanta = P(tP + 0.5, Math.max(0.4, tD - tP - 0.4), suave), dor = P(tG, 0.22) * (1 - 0.35 * P(tG + 0.25, 0.5, suave))
  const alvo: Pt = [3805, 512]

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={camera(0.7)}>{[-420, 120, 980, 1420, 1900, 2350, 2760, 3300].map((x, i) => <Seca key={i} x={x} s={i + 1} e={0.72 + rnd(i + 8) * 0.4} />)}</g>
        <g transform={camera(1)}>
          <g strokeLinecap="round"><path d={forma(Array.from({ length: 52 }, (_, i): Pt => [-700 + i * 116, CHAO + 8]), 5, 12, false)} fill="none" stroke={PRETO} strokeWidth={10} />
            {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M ${-500 + i * 160 + rnd(i) * 90} ${CHAO + 34 + rnd(i + 9) * 44} q ${20 + rnd(i + 4) * 20} ${rnd(i + 2) * 8 - 4} ${44 + rnd(i + 6) * 50} 0`} fill="none" stroke={PRETO} strokeWidth={6} />)}
          </g>

          {/* deuses */}
          {T > tP - 0.1 ? <g>
            <g transform="translate(3900 500) scale(1.15)"><Rapina T={T} ruge={ruge} levanta={levanta} dor={dor} penas={penas} /></g>
            <g transform="translate(4270 676) scale(0.94)"><Fera T={T} ruge={P(tD + 0.12, 0.3, quica)} /></g>
          </g> : null}

          {/* cavaleiros */}
          {Array.from({ length: N }, (_, i) => {
            const d = corrida(i), corre = P(tP + (N - 1 - i) * 0.05, 0.35, suave), luz = P(chega(i), 0.3), ergue = P(chega(i) + 0.04, 0.42, quica)
            return (
              <g key={i}>
                {luz > 0 && luz < 1 ? <circle cx={xCav(i)} cy={CHAO - 246} r={60 + luz * 130} fill="none" stroke={sol} strokeWidth={26 * (1 - luz)} /> : null}
                <Cavaleiro x={xCav(i) + d + golpe(chega(i), 0.02, 0.4) * 16} dir={mix(-1, 1, P(tP - 0.2 + (N - 1 - i) * 0.04, 0.24, suave))} luz={luz} ergue={ergue} corre={corre} fase={Math.PI / 2 + i * 1.3 * corre + (d / 312) * Math.PI * 2} T={T} i={i} sol={sol} chama={chama} capa={capa} />
              </g>
            )
          })}
          {/* poeira da corrida */}
          {T > tP ? Array.from({ length: 15 }, (_, k) => {
            const i = k % N, v = ((T - tP) * 1.7 + k * 0.23) % 1, forca = Math.min(1, (T - tP) * 2.5)
            return <circle key={k} cx={xCav(i) + corrida(i) - 70 - v * 120} cy={CHAO - 8 - v * 34} r={(8 + v * 22) * forca} fill="#ECE8E2" stroke={PRETO} strokeWidth={5} opacity={Math.sin(v * Math.PI) * forca} />
          }) : null}

          {/* clarão chapado atrás dela e riscos de quando ela acende */}
          {aceso > 0 ? <path transform={`translate(${mx} ${my - 330}) scale(${fogo * (1 + Math.sin(T * 5) * 0.03)})`} d={forma(circulo(0, 0, 205, 16), 120, 22)} fill="#FFEBB0" opacity={0.75 * (1 - voo * 0.6)} /> : null}
          {Array.from({ length: 16 }, (_, i) => {
            const g = rad(i * 22.5 + rnd(i) * 9), r0 = 330, r1 = 430 + rnd(i + 5) * 70, c0 = Math.cos(g), s0 = Math.sin(g) * 0.5
            return <Risca key={i} d={`M ${PAIRA[0] + c0 * r0} ${480 + s0 * r0} Q ${PAIRA[0] + c0 * 380 + rnd(i + 2) * 14} ${480 + s0 * 380} ${PAIRA[0] + c0 * r1} ${480 + s0 * r1}`} q={P(tAc + 0.06, 0.22)} o={1 - P(tAc + 0.26, 0.35)} cor={i % 2 ? chama : PRETO} w={13} />
          })}

          <Mulher x={mx} y={my} s={S} giro={giro} T={T} fogo={aceso} frente={frente} tras={tras} espada={espada} peA={peA} peB={peB} agacha={agacha} boca={boca} asa={asa} gole={gole} vento={Math.max(voo, 0.5 * Math.sin(Math.PI * salto))} sol={sol} chama={chama} />

          {/* sol, no lugar em que ela paira */}
          {engole < 1 ? <g transform={`translate(${PAIRA[0]} ${PAIRA[1]}) scale(${S}) translate(${mix(sx + 115, 46, engole)} ${mix(-360, -346, engole)}) rotate(${engole * 50}) scale(${1 - engole * 0.94}) translate(-115 0)`}><SolMordido T={T} b={morde} sol={sol} /></g> : null}
          {/* migalhas de sol a cada mordida */}
          {tM.flatMap((m, k) => Array.from({ length: 7 }, (_, i) => {
            const d = T - m, n = k * 7 + i
            if (d <= 0 || d > 0.95) return null
            const x = PAIRA[0] + S * 64 + (rnd(n) - 0.35) * 420 * d, y = PAIRA[1] - S * 340 + (rnd(n + 40) * -420 - 60) * d + 1150 * d * d
            return <g key={n} transform={`translate(${x} ${y}) rotate(${d * 400 * (rnd(n + 3) - 0.5)}) scale(${(0.6 + rnd(n + 7) * 0.8) * Math.min(1, (0.95 - d) * 5)})`}><F p={[[-15, -9], [3, -17], [16, -2], [6, 14], [-12, 10]]} c={i % 2 ? sol : '#FFE08A'} s={n} w={6} k={3} /></g>
          }))}

          {/* brasa na mão e luz que voa até cada cavaleiro */}
          {ergueMao > 0.02 ? <g transform={`translate(${maoMundo[0]} ${maoMundo[1]}) rotate(${T * 60}) scale(${Math.min(1, ergueMao) * (0.5 + 0.12 * Math.sin(T * 12) + arremesso * 0.2) * (1 - P(tC - 0.1, 0.4, suave))})`}><F p={Array.from({ length: 16 }, (_, k): Pt => { const g = (k / 16) * Math.PI * 2, r = k % 2 ? 40 : 64; return [Math.cos(g) * r, Math.sin(g) * r] })} c={sol} s={130} w={10} /></g> : null}
          {Array.from({ length: N }, (_, i) => {
            const v = P(sai(i), voa, Easing.bezier(0.4, 0, 0.8, 0.8))
            if (v <= 0 || v >= 1) return null
            const de: Pt = [mix(PAIRA[0], PAIRA[0] + 200, P(tE - 0.2, 1, suave)) + S * 180, PAIRA[1] - S * 344], ate: Pt = [xCav(i) - 4, CHAO - 246], topo = Math.min(de[1], ate[1]) - 130 - i * 22
            const pt = (u: number): Pt => [(1 - u) * (1 - u) * de[0] + 2 * (1 - u) * u * ((de[0] + ate[0]) / 2) + u * u * ate[0], (1 - u) * (1 - u) * de[1] + 2 * (1 - u) * u * topo + u * u * ate[1]]
            const rastro = Array.from({ length: 9 }, (_, k) => pt(Math.max(0, v - (0.3 * k) / 8)))
            const d = rastro.map(([x, y], k) => `${k ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
            return <g key={i} strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={d} stroke={PRETO} strokeWidth={34} /><path d={d} stroke={chama} strokeWidth={21} /><path d={d} stroke={sol} strokeWidth={9} /><g transform={`translate(${rastro[0][0]} ${rastro[0][1]}) rotate(${T * 300})`}><F p={circulo(0, 0, 27, 9)} c="#FFE08A" s={140 + i} w={8} k={8} /></g></g>
          })}

          {/* golpe */}
          {T > tG - 0.12 ? <g>
            <Risca d="M 3470 330 Q 3760 270 3880 610" q={P(tG - 0.1, 0.18)} o={1 - P(tG + 0.16, 0.35, suave)} w={50} />
            <Risca d="M 3470 330 Q 3760 270 3880 610" q={P(tG - 0.1, 0.18)} o={1 - P(tG + 0.16, 0.35, suave)} w={32} cor={sol} />
            {T > tG ? <g transform={`translate(${alvo[0]} ${alvo[1]}) rotate(${-12 + P(tG, 0.6) * 10}) scale(${P(tG, 0.2, quica) * (1 - P(tG + 0.24, 0.3, suave))})`}><F p={Array.from({ length: 20 }, (_, k): Pt => { const g = (k / 20) * Math.PI * 2, r = k % 2 ? 66 : 136 + rnd(k) * 50; return [Math.cos(g) * r, Math.sin(g) * r] })} c="#FFF1B8" s={150} w={10} /></g> : null}
            {T > tG ? Array.from({ length: 16 }, (_, i) => {
              const d = T - tG, x = alvo[0] + 30 + (rnd(i + 2) - 0.45) * 900 * d, y = alvo[1] + (-rnd(i + 12) * 420 - 40) * d + 560 * d * d
              return <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i) * 360 + d * 260 * (rnd(i + 6) - 0.5)}) scale(${Math.min(1, d * 8)})`}><Chama b={[0, 0]} t={[74, 10]} w={13} curva={8} c={i % 3 ? penas : '#16292F'} /></g>
            }) : null}
          </g> : null}
        </g>
      </Desenho>
    </Pagina>
  )
}
