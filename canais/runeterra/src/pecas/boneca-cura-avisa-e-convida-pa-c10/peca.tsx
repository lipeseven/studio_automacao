import React from 'react'
import { interpolate } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, Desenho, mix, Monte, num, OURO, pag, Pagina, Pt, quica, Risca, rnd, rota, solta, suave, Traco, useCena } from '../gente-montanha-c10/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Boneca cura, avisa e convida para o chá',
  descricao: 'Continuação da boneca mordida: o lobo curado vai embora, a menina chega com os braços congelados, a Soraka derrete o gelo, barra o caminho da montanha com o cajado e oferece uma xícara de chá.',
  motor: 'remotion',
  campos: {
    ...pag,
    tempoCura: num('A cura começa em (s)', 0.84), tempoSolta: num('O gelo quebra em (s)', 1.48), tempoAvisa: num('O cajado barra o caminho em (s)', 2.94), tempoCaminho: num('A trilha sobe a montanha em (s)', 3.76),
    tempoMorte: num('A caveira aparece em (s)', 4.54), tempoConvida: num('Ela pega a xícara em (s)', 5.3), tempoCha: num('A menina segura o chá em (s)', 6.24),
    zoomFinal: num('Aproximação da câmera no fim', 1.12),
    corPele: cor('Soraka: pele', '#B49DEB'), corCabelo: cor('Soraka: cabelo', '#F3F2FA'), corVestido: cor('Soraka: vestido', '#FFF0CF'), corOuro: cor('Soraka: dourados', '#EDB53A'),
    corCabeloMenina: cor('Menina: cabelo', '#C4572E'), corCasaco: cor('Menina: casaco', '#3E7F78'), corGelo: cor('Gelo dos braços', '#A9E3FF'), corXicara: cor('Xícara', '#F3D9FF'),
    corLobo: cor('Lobo: pelo', '#565D72'), corFerida: cor('Marcas da mordida', '#D62828'), corCura: cor('Luz da cura', '#4FD08A'),
  },
}

const PRETO = '#111', CHAO = 982, S = 1.42, L1 = 84, L2 = 80, PERNA = 104
const X = 1216 // onde ela está ajoelhada, na tela
const ANTES = 4.24 // duração da cena anterior: respiração, cabelo e brilho seguem na mesma fase
const ZOOM_ANTES = 1.06 // câmera no fim da cena anterior
const G = 1.25, M1 = 44, M2 = 41 // menina: escala e ossos do braço
const linha = { stroke: PRETO, strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const linhaM = { ...linha, strokeWidth: 7.5 }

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
// Membro de dois ossos: devolve a junta do meio e a ponta. dobra de -1 a 1 diz para que lado a junta vai.
const ossos = (s: Pt, alvo: Pt, l1: number, l2: number, dobra: number): [Pt, Pt] => {
  const dx = alvo[0] - s[0], dy = alvo[1] - s[1], real = Math.max(0.001, Math.hypot(dx, dy)), d = Math.min(l1 + l2 - 1, Math.max(24, real))
  const ux = dx / real, uy = dy / real, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * dobra
  return [[s[0] + ux * a - uy * h, s[1] + uy * a + ux * h], [s[0] + ux * d, s[1] + uy * d]]
}
const reta = (a: Pt, b: Pt) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`
const angulo = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI

// ---------- Soraka: as mesmas partes da cena anterior (olhando para a direita, espelhada na cena) ----------
function Braco({ de, alvo, dobra, pele, ouro, marcas = 0, ferida }: { de: Pt; alvo: Pt; dobra: number; pele: string; ouro: string; marcas?: number; ferida?: string }) {
  const [m, f] = ossos(de, alvo, L1, L2, dobra)
  const g = (Math.atan2(f[1] - m[1], f[0] - m[0]) * 180) / Math.PI
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${reta(de, m)} L ${f[0]} ${f[1]}`} stroke={PRETO} strokeWidth={37} />
      <path d={`${reta(de, m)} L ${f[0]} ${f[1]}`} stroke={pele} strokeWidth={23} />
      <g transform={`translate(${m[0]} ${m[1]}) rotate(${g})`}>
        <path d="M 10 -15 L 26 -14 L 26 14 L 10 15 Z" fill={ouro} {...linha} strokeWidth={5} />
        {marcas > 0 ? <g stroke={ferida} strokeWidth={6} opacity={marcas}><path d="M 38 -8 L 41 1 M 50 -9 L 53 0 M 62 -8 L 64 1" /><path d={`M 45 6 q 2 ${6 * marcas} 0 ${11 * marcas}`} /></g> : null}
        <path d="M 78 -8 Q 100 -14 104 -5 Q 110 2 102 8 Q 90 15 78 9 Z" fill={pele} {...linha} strokeWidth={6} />
        <path d="M 82 -9 Q 88 -22 96 -19" stroke={PRETO} strokeWidth={14} /><path d="M 82 -7 Q 88 -21 95 -19" stroke={pele} strokeWidth={6} />
      </g>
    </g>
  )
}

function Perna({ de, alvo, dobra, pele }: { de: Pt; alvo: Pt; dobra: number; pele: string }) {
  const [m, f] = ossos(de, alvo, PERNA, PERNA, dobra)
  const g = (Math.atan2(f[1] - m[1], f[0] - m[0]) * 180) / Math.PI - 90
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${reta(de, m)} L ${f[0]} ${f[1]}`} stroke={PRETO} strokeWidth={38} />
      <path d={reta(m, f)} stroke="#6A4650" strokeWidth={24} />
      <path d={reta(de, m)} stroke={pele} strokeWidth={24} />
      <g transform={`translate(${f[0]} ${f[1]}) rotate(${g})`}>
        <path d="M -15 -10 L 15 -10 L 23 18 L -20 18 Z" fill="#3B3344" {...linha} /><path d="M 4 4 L 6 17" stroke="#8A8096" strokeWidth={4} />
        <path d="M -20 -30 Q 0 -40 20 -30 L 27 -8 L 14 -13 L 6 -2 L -4 -12 L -15 -3 L -25 -10 Z" fill="#fff" {...linha} strokeWidth={6} />
      </g>
    </g>
  )
}

// Rabo de cavalo comprido em gomos: pende da nuca e, quando ela ajoelha, a ponta deita no chão atrás.
function Cabelo({ de, T, vento, fill, ouro }: { de: Pt; T: number; vento: number; fill: string; ouro: string }) {
  const gomos = [[88, 42], [84, 37], [78, 29]], pts: Pt[] = [de]
  gomos.forEach(([l], i) => {
    const p = pts[i], ang = 24 - i * 7 + vento * (0.7 + i * 0.35) + Math.sin(T * 3.2 - i * 0.9) * (3 + i * 2), r = (ang * Math.PI) / 180
    const dy = Math.min(Math.cos(r) * l, Math.max(0, -34 - p[1]))
    pts.push([p[0] - Math.sqrt(Math.max(0, l * l - dy * dy)), p[1] + dy])
  })
  const g = (i: number) => (Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) * 180) / Math.PI
  return (
    <g>
      <g transform={`translate(${pts[3][0]} ${pts[3][1]}) rotate(${g(2)})`}><path d="M -14 -15 Q 28 -30 60 -2 Q 66 14 50 20 Q 48 4 30 8 Q 6 18 -14 14 Z" fill={fill} {...linha} /></g>
      {[2, 1, 0].map((i) => {
        const [l, h] = gomos[i]
        return (
          <g key={i} transform={`translate(${pts[i][0]} ${pts[i][1]}) rotate(${g(i)})`}>
            <path d={`M -4 -13 Q ${l * 0.35} ${-h * 1.35} ${l + 4} -13 L ${l + 4} 13 Q ${l * 0.35} ${h * 1.35} -4 13 Z`} fill={fill} {...linha} />
            <path d={`M ${l * 0.2} -8 Q ${l * 0.5} -20 ${l * 0.84} -7 M ${l * 0.24} 10 Q ${l * 0.5} 17 ${l * 0.78} 7`} fill="none" stroke="#A9A7BD" strokeWidth={4} strokeLinecap="round" />
            <path d={`M ${l - 5} -15 L ${l + 7} -14 L ${l + 7} 14 L ${l - 5} 15 Z`} fill={ouro} {...linha} strokeWidth={5} />
          </g>
        )
      })}
    </g>
  )
}

// Cajado com o pé em (0, 0).
const Cajado = ({ ouro }: { ouro: string }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M 0 -4 L 0 -424" stroke={PRETO} strokeWidth={23} /><path d="M 0 -4 L 0 -424" stroke="#6A3B32" strokeWidth={11} />
    <path d="M 0 -4 L 0 -34 M 0 -360 L 0 -424" stroke={ouro} strokeWidth={11} />
    <g transform="translate(24 -464) rotate(-60) scale(0.58)"><path d="M 40 -100 A 100 100 0 1 0 64 78 A 91 91 0 0 1 40 -100 Z" fill={ouro} stroke={PRETO} strokeWidth={12} /><path d="M -58 -52 Q -88 0 -52 52" fill="none" stroke="#FFF0BC" strokeWidth={9} /></g>
    <circle cx={0} cy={-420} r={18} fill={ouro} stroke={PRETO} strokeWidth={7} /><circle cx={0} cy={-420} r={6} fill="#FFF0BC" stroke={PRETO} strokeWidth={3} />
  </g>
)

// Olhos, sobrancelhas e boca, no espaço da cabeça (pescoço em 0, 0). sorriso negativo = séria.
function Rosto({ dor, susto, sorriso, pisca, olhar }: { dor: number; susto: number; sorriso: number; pisca: number; olhar: Pt }) {
  const ry = (11 + susto * 3) * (1 - Math.min(1, Math.max(dor * 1.7, pisca))), aperta = Math.max(0, dor - 0.5) * 18
  const dentro = -68 - susto * 9 - sorriso * 4 + dor * 9, fora = -68 - susto * 5 + sorriso * 3 - dor * 5
  return (
    <g strokeLinecap="round" strokeLinejoin="round" stroke={PRETO} fill="none">
      {[-8, 26].map((x, i) => ry > 1.8
        ? <g key={x}><ellipse cx={x} cy={-50} rx={9} ry={ry} fill="#fff" strokeWidth={4} /><ellipse cx={x + olhar[0] * 0.7} cy={-50 + olhar[1] * 0.6} rx={5} ry={Math.min(6, ry * 0.7)} fill="#C98A1E" strokeWidth={2.5} /></g>
        : dor > 0.1
          ? <path key={x} d={i ? `M ${x + 10} ${-50 - aperta} L ${x - 9} -50 L ${x + 10} ${-50 + aperta}` : `M ${x - 10} ${-50 - aperta} L ${x + 9} -50 L ${x - 10} ${-50 + aperta}`} strokeWidth={5.5} />
          : <path key={x} d={`M ${x - 10} -51 Q ${x} -43 ${x + 10} -51`} strokeWidth={5} />)}
      <path d={`M -21 ${fora} L 1 ${dentro} M 17 ${dentro} L 38 ${fora}`} strokeWidth={6} />
      {dor > 0.08
        ? <g><path d={`M ${10 - 15 * dor} ${-24 - 7 * dor} Q 10 ${-24 - 11 * dor} ${10 + 15 * dor} ${-24 - 7 * dor} L ${10 + 13 * dor} ${-24 + 8 * dor} Q 10 ${-24 + 5 * dor} ${10 - 13 * dor} ${-24 + 8 * dor} Z`} fill="#fff" strokeWidth={5} /><path d={`M ${10 - 13 * dor} -24 L ${10 + 13 * dor} -24 M 10 ${-24 - 8 * dor} L 10 ${-24 + 6 * dor}`} strokeWidth={3} /></g>
        : susto > 0.3 ? <ellipse cx={10} cy={-24} rx={7} ry={8 * susto} fill="#5A1A2A" strokeWidth={5} />
          : <path d={`M -3 ${-25 - sorriso * 3} Q 10 ${-23 + sorriso * 7} 23 ${-25 - sorriso * 3}`} strokeWidth={5} />}
    </g>
  )
}

const TRONCO = 'M -33 -117 Q 0 -134 33 -117 Q 38 -72 27 -42 Q 31 -20 37 -2 Q 0 8 -37 -2 Q -31 -20 -27 -42 Q -38 -72 -33 -117 Z'
const SAIA_JOELHO = 'M -37 -8 Q 0 2 37 -8 Q 88 20 100 92 Q 76 114 48 102 Q 18 118 -12 104 Q -44 118 -84 100 Q -68 40 -37 -8 Z'
const BARRA_JOELHO = 'M 98 82 Q 76 102 48 90 Q 18 106 -12 92 Q -44 106 -81 90'
const FAIXA_JOELHO = 'M -10 0 L 16 0 L 62 90 L 36 84 L 20 98 Z'

// ---------- menina (olhando para a direita, pés em 0, 0) ----------
const PELE_M = '#F2C3A0', LA = '#F6ECDC'
const BLOCO = 'M -4 -17 L 12 -21 L 32 -18 L 50 -19 L 62 0 L 50 17 L 34 19 L 10 19 L -6 16 Z'
const FENDAS = ['M 12 -21 L 17 2 L 10 19', 'M 32 -18 L 28 4 L 34 19']
const CACOS = ['M -4 -17 L 12 -21 L 17 2 L 10 19 L -6 16 Z', 'M 12 -21 L 32 -18 L 28 4 L 34 19 L 10 19 L 17 2 Z', 'M 32 -18 L 50 -19 L 62 0 L 50 17 L 34 19 L 28 4 Z']

function BracoMenina({ de, alvo, casaco, frio, gelo, racha, corGelo }: { de: Pt; alvo: Pt; casaco: string; frio: number; gelo: boolean; racha: number; corGelo: string }) {
  const [m, f] = ossos(de, alvo, M1, M2, 1)
  const mao = 'M 38 -8 Q 54 -13 60 -5 Q 64 2 57 8 Q 48 13 38 8 Z'
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${reta(de, m)} L ${f[0]} ${f[1]}`} stroke={PRETO} strokeWidth={30} />
      <path d={reta(m, f)} stroke={PELE_M} strokeWidth={15} /><path d={reta(m, f)} stroke="#8FC4EA" strokeWidth={15} opacity={frio} />
      <path d={reta(de, m)} stroke={casaco} strokeWidth={16} />
      <g transform={`translate(${m[0]} ${m[1]}) rotate(${angulo(m, f)})`}>
        <path d={mao} fill={PELE_M} {...linhaM} strokeWidth={6} /><path d={mao} fill="#8FC4EA" opacity={frio * 0.9} />
        <path d="M 42 -8 Q 45 -18 52 -16" stroke={PRETO} strokeWidth={12} /><path d="M 42 -7 Q 45 -17 51 -16" stroke={PELE_M} strokeWidth={5} />
        <path d="M -5 -16 Q 4 -21 11 -15 Q 15 0 11 15 Q 3 21 -5 16 Q -9 0 -5 -16 Z" fill={LA} {...linhaM} strokeWidth={6} />
        {gelo ? <g><path d={BLOCO} fill={corGelo} fillOpacity={0.88} {...linhaM} strokeWidth={6} /><path d="M 4 -9 L 9 -1 M 40 -10 L 47 -2" stroke="#fff" strokeWidth={5} />{FENDAS.map((d, i) => <Risca key={i} d={d} q={Math.min(1, Math.max(0, racha * 1.5 - i * 0.5))} w={6} />)}</g> : null}
      </g>
    </g>
  )
}

function PernaMenina({ de, alvo }: { de: Pt; alvo: Pt }) {
  const [m, f] = ossos(de, alvo, 33, 33, -1), d = `${reta(de, m)} L ${f[0]} ${f[1]}`
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={PRETO} strokeWidth={31} /><path d={d} stroke="#5B4A5E" strokeWidth={17} />
      <g transform={`translate(${f[0]} ${f[1]})`}><path d="M -14 -14 L 13 -14 L 14 -3 Q 28 0 27 12 L -15 12 Z" fill="#6B4632" {...linhaM} /><path d="M -15 -15 Q 0 -21 14 -15" stroke={PRETO} strokeWidth={16} /><path d="M -14 -15 Q 0 -20 13 -15" stroke={LA} strokeWidth={7} /></g>
    </g>
  )
}

function RostoMenina({ frio, medo, sorriso, pisca, olhar }: { frio: number; medo: number; sorriso: number; pisca: number; olhar: Pt }) {
  const ry = (10 + medo * 3) * (1 - pisca), dentro = -61 - medo * 8 - frio * 5, fora = -60 - medo * 2 + frio * 3, abre = Math.min(1, Math.max(0, (medo - 0.4) * 4))
  return (
    <g strokeLinecap="round" strokeLinejoin="round" stroke={PRETO} fill="none">
      <g fill="#E8705A" stroke="none" opacity={0.55}><ellipse cx={-15} cy={-26} rx={8} ry={5} /><ellipse cx={32} cy={-26} rx={6} ry={5} /></g>
      {[-5, 24].map((x) => ry > 1.8
        ? <g key={x}><ellipse cx={x} cy={-42} rx={8} ry={ry} fill="#fff" strokeWidth={4} /><ellipse cx={x + olhar[0]} cy={-42 + olhar[1]} rx={4.5} ry={Math.min(5.5, ry * 0.7)} fill="#3C7A4B" strokeWidth={2.5} /></g>
        : <path key={x} d={`M ${x - 9} -40 Q ${x} -49 ${x + 9} -40`} strokeWidth={5} />)}
      <path d={`M -17 ${fora} L 1 ${dentro} M 18 ${dentro} L 34 ${fora}`} strokeWidth={5.5} />
      <path d={`M -1 ${-18 - sorriso * 3} Q 10 ${-17 + sorriso * 8} 21 ${-18 - sorriso * 3}`} strokeWidth={5} opacity={1 - abre} />
      {abre > 0 ? <ellipse cx={10} cy={-17} rx={6} ry={3 + 5 * abre} fill="#5A1A2A" strokeWidth={4.5} opacity={abre} /> : null}
    </g>
  )
}

const TRILHA: Pt[] = [[-330, -24], [190, -90], [-190, -196], [120, -290], [-70, -376], [4, -440]]

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const v = (k: string) => campos[k] ?? (meta.campos[k].padrao as any)
  const tc: number = v('tempoCura'), ts: number = v('tempoSolta'), ta: number = v('tempoAvisa'), tk: number = v('tempoCaminho'), tm: number = v('tempoMorte'), tv: number = v('tempoConvida'), th: number = v('tempoCha')
  const pele: string = v('corPele'), ouro: string = v('corOuro'), pelo: string = v('corLobo'), verde: string = v('corCura'), cabeloM: string = v('corCabeloMenina'), casaco: string = v('corCasaco'), corGelo: string = v('corGelo'), louca: string = v('corXicara')
  const U = T + ANTES, pata = '#4A5064'

  // ---------- lobo curado: levanta, vira e vai embora ----------
  const ergue = P(0.02, 0.2, suave) * 78, vira = P(0.04, 0.2, suave), corre = P(0.18, 0.48, cai)
  const galope = Math.abs(Math.sin(T * 20)) * 20 * Math.min(1, corre * 8), sobeLobo = ergue + galope
  const corpoX = 659.5, folego = Math.sin(U * 4) * 7
  const cabecaLobo = 'translate(720 816) rotate(12)', pescocoLobo = reta([corpoX - 150, 872], [624, 808])

  // ---------- Soraka: continua ajoelhada ----------
  const local = (p: Pt): Pt => [(X - p[0]) / S, (p[1] - CHAO) / S]
  const q: Pt = [0, -138]
  const nega = Math.sin((T - tm) * 15) * kf(T, [tm, tm + 0.1, tm + 0.5, tm + 0.7], [0, 1, 1, 0])
  const tronco = kf(T, [tc - 0.4, tc, ts + 0.3, ts + 0.8, ta - 0.1, ta + 0.3, tm, tm + 0.25, tv, tv + 0.26, tv + 0.7], [19, 30, 30, 15, 13, 16, 16, 21, 15, 10, 24]) + Math.sin(U * 3) * 0.9
  const cabeca = kf(T, [tc - 0.4, tc, ts + 0.3, ts + 0.8, ta, ta + 0.3, tv, tv + 0.4], [6, 2, 2, 8, 8, -3, -3, 5]) + nega * 5
  const em = (r: Pt) => soma(q, gira(r, tronco))
  const ombroP = em([-24, -108]), ombroL = em([24, -110]), pescoco = em([0, -130]), gc = tronco + cabeca
  const sorriso = kf(T, [ta - 0.1, ta + 0.2, tv - 0.05, tv + 0.3], [1, -0.8, -0.8, 1])
  const vento = kf(T, [ta, ta + 0.22, ta + 0.7], [0, 13, 0]) + kf(T, [tv, tv + 0.25, tv + 0.7], [0, -7, 0])

  // cajado: de trás dela vem para a frente, bate no chão e fecha a passagem; no convite, volta ao lugar
  const bate = ta + 0.34, volta = tv + 0.42
  const barra = P(ta - 0.06, 0.4, suave) * (1 - P(tv, 0.42, suave))
  const baseC: Pt = [mix(-128, 120, barra), -Math.sin(barra * Math.PI) * 38]
  const angC = mix(-5, 10, barra) + abalo(bate, 2.5, 6) + abalo(volta, 1.5, 6)
  const pega = soma(baseC, gira([0, mix(-222, -205, barra)], angC))

  // braço do cajado (cura, pega o cajado, descansa no colo)
  const chegaCura = P(tc - 0.34, 0.36, suave), pegou = P(ta - 0.62, 0.5, suave), largou = P(tv + 0.44, 0.3, suave)
  const curaTela = mixP([1012, 636 + Math.sin(U * 4) * 4], [975, 745 + Math.sin(U * 4) * 4], chegaCura)
  const maoP = mixP(mixP(local(curaTela), pega, pegou), [78, -118], largou)
  const dobraP = 1 - 2 * pegou * (1 - barra) * (1 - largou)

  // braço mordido (cura, pede para parar, busca a xícara atrás da saia e oferece)
  const oferece = P(tv + 0.27, 0.46, quica)
  let maoL = mixP(local([1040, 742 + Math.sin(U * 3) * 3]), local([925, 800 + Math.sin(U * 4) * 3]), chegaCura)
  maoL = mixP(maoL, [104, -158], P(ts + 0.45, 0.5, suave))
  maoL = mixP(maoL, [187 + nega * 7, -305], P(ta + 0.1, 0.34, suave))
  maoL = mixP(maoL, [5, -88], P(tv, 0.24, suave))
  maoL = mixP(maoL, local([935, 790 + Math.sin(U * 3) * 2]), oferece)
  const [cotL, punhoL] = ossos(ombroL, maoL, L1, L2, 1)
  const xic: Pt = [punhoL[0] + ((punhoL[0] - cotL[0]) / L2) * 14, punhoL[1] + ((punhoL[1] - cotL[1]) / L2) * 14 - 9]
  const xicTela: Pt = [X - xic[0] * S, CHAO + xic[1] * S]

  // ---------- menina ----------
  const falta = (1 - P(0, 0.8, (t) => 1 - Math.pow(1 - t, 1.6))) * 840, recua = P(tm, 0.3, suave), vem = P(tv + 0.35, 0.55, suave)
  const treme = Math.sin(T * 42) * 3.4
  const congela = 1 - P(ts - 0.15, 0.15), xm = 700 - falta - 34 * recua + 90 * vem
  const medo = kf(T, [ta + 0.1, ta + 0.35, tm, tm + 0.15, tv + 0.1, tv + 0.45], [0, 0.35, 0.35, 1, 1, 0])
  const xM = xm + treme * congela + treme * 0.6 * Math.max(0, medo - 0.4)
  const andaM = Math.min(1, falta / 40) + 0.8 * Math.sin(recua * Math.PI) + 0.8 * Math.sin(vem * Math.PI), passoM = xm / 30
  const pulo = Math.sin(P(ts + 0.02, 0.4, (t) => t) * Math.PI) * 24
  const corpoY = -Math.abs(Math.sin(passoM)) * 5 * andaM - pulo + Math.sin(T * 3.4) * 1.2
  const racha = P(tc + 0.05, Math.max(0.15, ts - tc - 0.08), (t) => t), frio = 1 - P(ts, 0.5, suave), inteiro = T < ts
  const ombroF: Pt = [10, -148], ombroT: Pt = [-4, -150], duroF: Pt = [94, -116], duroT: Pt = [84, -158]
  const olha = P(ts + 0.22, 0.4, suave), encolhe = P(ta + 0.05, 0.35, suave), segura = P(th - 0.28, 0.34, suave)
  const naXic: Pt = [(xicTela[0] - xM) / G - 38, (xicTela[1] - CHAO) / G - corpoY - 14]
  const maoM = (duro: Pt, i: number): Pt => mixP(mixP(mixP(duro, [66 + i * 10, -178 + i * 12 + Math.sin(T * 9 + i * 2) * 6], olha), [44 + i * 8, -140 + i * 16], encolhe), soma(naXic, [i * 4, i * -14]), segura)
  const giroM = 3 * andaM - 7 * recua * (1 - vem) + 4 * segura
  const cabecaM = kf(T, [ts + 0.1, ts + 0.45, ta - 0.1, ta + 0.2, tm, tm + 0.2, tv + 0.1, tv + 0.5, th, th + 0.35], [-5, 9, 9, -9, -9, -13, -13, -6, -6, 6])
  const sorriM = kf(T, [ts, ts + 0.25, ta, ta + 0.25, tv + 0.3, tv + 0.65], [-0.9, 1, 1, -0.5, -0.5, 1])
  const olharM: Pt = [3, kf(T, [ts + 0.1, ts + 0.4, ta - 0.1, ta + 0.1, th - 0.1, th + 0.2], [-4, 2, 2, -4, -4, 3])]
  const piscaM = Math.max(kf(T, [tc - 0.1, tc - 0.03, tc + 0.05], [0, 1, 0]), P(th + 0.25, 0.14))
  const pernaM = (px: number, fase: number) => <PernaMenina de={[px, -72 + corpoY * 0.7]} alvo={[px + Math.sin(passoM + fase) * 19 * Math.min(1, andaM), -12 - Math.max(0, Math.cos(passoM + fase)) * 12 * Math.min(1, andaM) - pulo * 0.8]} />

  // ---------- montanha, câmera e luz ----------
  const monte = P(ta + 0.12, 0.5) * (1 - P(tv + 0.05, 0.5, cai)), caveira = P(tm, 0.32, quica) * (1 - P(tv, 0.25, suave)), trilha = P(tk, Math.max(0.3, tm - tk - 0.05), suave)
  const z = mix(ZOOM_ANTES, v('zoomFinal'), P(tv, 1.4, suave)), camera = `translate(960 ${800 + abalo(bate, 6) + abalo(ts, 4)}) scale(${z}) translate(-960 -800)`
  const luz = 1 - P(ts + 0.25, 0.5, suave), luzPos = mixP(curaTela, [872, 800], chegaCura)
  const pisca = Math.max(kf(T, [ts + 0.62, ts + 0.7, ts + 0.8], [0, 1, 0]), kf(T, [tv + 0.1, tv + 0.18, tv + 0.28], [0, 1, 0]))
  const perna = (px: number) => <Perna de={soma(q, [px, 20])} alvo={[px - 80, -16]} dobra={-1} pele={pele} />
  const boneca = `translate(${X} ${CHAO}) scale(${-S} ${S})`

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <defs>
          <radialGradient id="luz-do-cha-c10"><stop offset="0%" stopColor={verde} stopOpacity={0.85} /><stop offset="50%" stopColor={verde} stopOpacity={0.35} /><stop offset="100%" stopColor={verde} stopOpacity={0} /></radialGradient>
          <clipPath id="acima-do-chao-c10"><rect x={0} y={0} width={1920} height={983} /></clipPath>
        </defs>
        <g transform={camera}>
          {/* o caminho que leva à morte: a montanha nasce do chão, atrás dela */}
          {monte > 0 ? (
            <g clipPath="url(#acima-do-chao-c10)">
              <g transform={`translate(1590 ${984 + (1 - monte) * 620}) scale(0.66)`}>
                <Monte />
                {Array.from({ length: 20 }, (_, i) => i / 20 < trilha ? <path key={i} d={reta(rota(TRILHA, i / 20), rota(TRILHA, Math.min(trilha, (i + 0.55) / 20)))} stroke={OURO} strokeWidth={17} strokeLinecap="round" /> : null)}
                {caveira > 0 ? (
                  <g transform={`translate(0 -722) rotate(${Math.sin(T * 24) * 4}) scale(${1.45 * caveira})`} fill="#fff" stroke={PRETO} strokeWidth={8} strokeLinejoin="round">
                    <path d="M -33 30 L -31 60 Q 0 68 32 59 L 34 30 Z" /><path d="M -56 -6 Q -56 -64 1 -65 Q 58 -62 56 -5 Q 54 28 32 38 Q 0 46 -33 38 Q -55 28 -56 -6 Z" />
                    <path d="M -36 -10 Q -30 -26 -14 -18 Q -4 -4 -14 8 Q -34 10 -36 -10 Z M 36 -10 Q 30 -26 14 -18 Q 4 -4 14 8 Q 34 10 36 -10 Z M -6 24 L 0 12 L 7 24 Z" fill={PRETO} strokeWidth={3} /><path d="M -11 42 V 62 M 11 42 V 61" strokeWidth={6} />
                  </g>
                ) : null}
              </g>
            </g>
          ) : null}

          <Traco de={[50, 984]} ate={[1870, 980]} q={1} s={8} />

          {/* Soraka, sem o braço do cajado */}
          <g transform={boneca}>
            <Cabelo de={soma(pescoco, gira([-34, -62], gc))} T={U} vento={vento} fill={v('corCabelo')} ouro={ouro} />
            <g transform={`translate(${baseC[0]} ${baseC[1]}) rotate(${angC})`}><Cajado ouro={ouro} /></g>
            <Braco de={ombroL} alvo={maoL} dobra={1} pele={pele} ouro={ouro} marcas={1} ferida={v('corFerida')} />
            {T >= tv + 0.25 ? (
              <g transform={`translate(${xic[0]} ${xic[1]}) scale(${mix(0.7, 1.3, Math.min(1, oferece))})`} stroke={PRETO} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
                {[-13, 1, 15].map((k, i) => <path key={k} d={`M ${k} -54 q ${9 + Math.sin(T * 4 + i) * 4} -15 0 -28 q ${-10 + Math.sin(T * 3 + i) * 4} -14 0 -28`} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - P(tv + 0.6 + i * 0.08, 0.5)} stroke="#9AA0AC" strokeWidth={6} fill="none" opacity={P(tv + 0.6 + i * 0.08, 0.1) * (0.65 + 0.35 * P(th, 0.4))} />)}
                <path d="M -22 -34 Q -46 -36 -40 -19 Q -34 -8 -17 -13" fill="none" strokeWidth={14} /><path d="M -22 -34 Q -46 -36 -40 -19 Q -34 -8 -17 -13" fill="none" stroke={louca} strokeWidth={5} />
                <path d="M -27 -42 L 27 -42 Q 26 -8 11 -3 L -11 -3 Q -26 -8 -27 -42 Z" fill={louca} /><ellipse cy={-42} rx={27} ry={6.5} fill="#C9772E" strokeWidth={5} />
                <path d="M -36 -4 Q 0 5 36 -4 Q 24 9 0 9 Q -24 9 -36 -4 Z" fill={louca} />
              </g>
            ) : null}
            {perna(20)}
            {perna(-18)}
            <g transform={`translate(${q[0]} ${q[1]})`}>
              <path d={SAIA_JOELHO} fill={v('corVestido')} {...linha} />
              <path d={BARRA_JOELHO} fill="none" stroke={ouro} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
              <path d={FAIXA_JOELHO} fill={ouro} {...linha} strokeWidth={5} />
            </g>
            <g transform={`translate(${q[0]} ${q[1]}) rotate(${tronco})`}>
              <path d="M -12 -148 L 12 -148 L 14 -110 L -14 -110 Z" fill={pele} {...linha} />
              <path d={TRONCO} fill={v('corVestido')} {...linha} />
              <path d="M -28 -76 Q -10 -56 4 -72 Q 18 -56 31 -76" fill="none" stroke={ouro} strokeWidth={7} strokeLinecap="round" />
              <path d="M -24 -122 Q 2 -92 28 -121 L 22 -132 Q 2 -120 -18 -132 Z" fill={ouro} {...linha} strokeWidth={5} />
              <circle cx={4} cy={-104} r={9} fill="#FFF0BC" {...linha} strokeWidth={5} />
              <path d="M -33 -20 Q 0 -10 33 -20 L 37 -2 Q 0 8 -37 -2 Z" fill="#6A4650" {...linha} strokeWidth={6} />
              <circle cx={5} cy={-7} r={15} fill={ouro} {...linha} strokeWidth={5} />
            </g>
            <g transform={`translate(${pescoco[0]} ${pescoco[1]}) rotate(${gc})`}>
              <path d="M 38 -60 Q 66 -92 98 -98 Q 82 -50 38 -34 Z" fill={pele} {...linha} strokeWidth={6} />
              <path d="M -41 -56 Q -40 -100 2 -100 Q 46 -98 45 -52 Q 42 -8 8 -4 Q -34 -8 -41 -56 Z" fill={pele} {...linha} />
              <path d="M -42 -28 Q -62 -112 2 -114 Q 60 -112 49 -40 Q 42 -72 12 -90 Q -20 -78 -28 -52 Q -32 -36 -42 -28 Z" fill={v('corCabelo')} {...linha} />
              <path d="M -30 -58 Q -72 -96 -104 -96 Q -84 -44 -34 -32 Z" fill={pele} {...linha} strokeWidth={6} /><path d="M -46 -54 Q -66 -74 -84 -80" fill="none" stroke="#7E62BE" strokeWidth={5} strokeLinecap="round" />
              <path d="M -44 -44 Q -60 -8 -48 34 Q -28 18 -30 -28 Z" fill={v('corCabelo')} {...linha} strokeWidth={6} />
              <path d="M -1 -88 Q 8 -132 24 -172 Q 30 -126 24 -88 Q 12 -80 -1 -88 Z" fill={ouro} {...linha} strokeWidth={6} />
              <path d="M 5 -106 L 25 -112 M 11 -126 L 26 -132" stroke={PRETO} strokeWidth={4} strokeLinecap="round" />
              <Rosto dor={0} susto={0} sorriso={sorriso} pisca={pisca} olhar={[5, 7]} />
            </g>
          </g>

          {/* menina */}
          <g transform={`translate(${xM} ${CHAO}) scale(${G})`}>
            {pernaM(-13, Math.PI)}
            {pernaM(13, 0)}
            <g transform={`translate(0 ${corpoY}) rotate(${giroM} 0 -72)`}>
              <BracoMenina de={ombroT} alvo={maoM(duroT, 1)} casaco={casaco} frio={frio} gelo={inteiro} racha={racha} corGelo={corGelo} />
              <path d={`M -30 -204 Q ${-62 - andaM * 14} -176 ${-50 - andaM * 20 + Math.sin(T * 5) * 3} -122 Q ${-42 - andaM * 16} -106 -30 -122 Q -20 -150 -14 -178 Z`} fill={cabeloM} {...linhaM} />
              <path d="M -23 -156 Q 0 -168 23 -156 Q 29 -118 42 -62 Q 0 -48 -42 -62 Q -30 -118 -23 -156 Z" fill={casaco} {...linhaM} />
              <path d="M 8 -152 Q 13 -106 14 -62" fill="none" stroke={PRETO} strokeWidth={4.5} strokeLinecap="round" />
              <path d="M -33 -98 Q 0 -87 34 -98 L 37 -85 Q 0 -73 -36 -85 Z" fill="#6B4632" {...linhaM} strokeWidth={5} />
              <g fill="none" strokeLinecap="round"><path d="M -41 -60 Q 0 -46 41 -60" stroke={PRETO} strokeWidth={24} /><path d="M -41 -60 Q 0 -46 41 -60" stroke={LA} strokeWidth={11} /></g>
              <g transform={`translate(2 -160) rotate(${cabecaM})`}>
                <path d="M -38 -44 Q -38 -84 2 -84 Q 43 -82 42 -42 Q 39 -4 7 -2 Q -32 -6 -38 -44 Z" fill={PELE_M} {...linhaM} />
                <RostoMenina frio={frio} medo={medo} sorriso={sorriM} pisca={piscaM} olhar={olharM} />
                <path d="M -40 -20 Q -60 -100 4 -103 Q 60 -100 46 -42 Q 42 -64 20 -76 Q 14 -66 2 -65 L 4 -74 Q -18 -62 -25 -42 Q -30 -28 -40 -20 Z" fill={cabeloM} {...linhaM} />
                <path d="M -34 -66 Q -26 -88 -4 -92 M 14 -92 Q 32 -86 38 -70" fill="none" stroke="#8A3518" strokeWidth={4} strokeLinecap="round" />
                <path d="M -6 -100 Q -14 -116 -2 -122 Q 0 -110 10 -102" fill={cabeloM} {...linhaM} strokeWidth={6} />
              </g>
              <g fill="none" strokeLinecap="round"><path d="M -22 -157 Q 2 -146 25 -157" stroke={PRETO} strokeWidth={24} /><path d="M -22 -157 Q 2 -146 25 -157" stroke={LA} strokeWidth={11} /></g>
              <BracoMenina de={ombroF} alvo={maoM(duroF, 0)} casaco={casaco} frio={frio} gelo={inteiro} racha={racha} corGelo={corGelo} />
            </g>
            {/* o gelo quebrado cai, assenta no chão e derrete */}
            {!inteiro && T < ts + 1.7 ? [[ombroT, duroT], [ombroF, duroF]].map(([de, alvo], b) => {
              const [m, f] = ossos(de, alvo, M1, M2, 1), derrete = 1 - P(ts + 0.95, 0.65, suave)
              return CACOS.map((d, i) => {
                const k = b * 3 + i, meio = soma(m, gira([8 + i * 19, 0], angulo(m, f))), vy = -170 - rnd(k) * 130, g = 1500, alt = -meio[1] - 13
                const cai0 = Math.min(T - ts, (-vy + Math.sqrt(vy * vy + 2 * g * alt)) / g)
                return (
                  <g key={k} transform={`translate(${meio[0] + ((i - 1) * 90 + (rnd(k + 9) - 0.4) * 80) * cai0} ${meio[1] + vy * cai0 + (g * cai0 * cai0) / 2 + (1 - derrete) * 13}) scale(${0.4 + 0.6 * derrete} ${derrete}) rotate(${angulo(m, f) + (rnd(k + 4) - 0.5) * 500 * cai0}) translate(${-(8 + i * 19)} 0)`}>
                    <path d={d} fill={corGelo} fillOpacity={0.88} {...linhaM} strokeWidth={6} />
                  </g>
                )
              })
            }) : null}
          </g>

          {/* lobo já curado, indo embora pela frente da menina */}
          {corre < 1 ? (
            <g transform={`translate(${540 - 1120 * corre} 0) scale(${1 - 2 * vira} 1) translate(-540 0)`}>
              {[-400, -300, -70, 10].map((px, i) => { const d = reta([corpoX + px, 930 - sobeLobo], [corpoX + px + Math.sin(T * 20 + i * 1.7) * 60 * Math.min(1, corre * 8), 955]); return <g key={px} strokeLinecap="round"><path d={d} stroke={PRETO} strokeWidth={50} /><path d={d} stroke={pata} strokeWidth={32} /></g> })}
              <g transform={`translate(0 ${-sobeLobo})`}>
                <path d={pescocoLobo} stroke={PRETO} strokeWidth={118} strokeLinecap="round" />
                <g transform={`translate(${corpoX} 780)`} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
                  <path d="M -500 120 Q -600 90 -560 -20 Q -520 60 -440 90 Z" fill={pelo} transform={`rotate(${Math.sin(U * 14) * 12} -470 110)`} />
                  <path d={`M -140 60 Q -210 ${-66 - folego} -400 ${-62 - folego} Q -520 -40 -524 110 L -520 200 L 70 200 Q 80 148 -30 136 Q -60 100 -40 40 Z`} fill={pelo} />
                </g>
                <path d={pescocoLobo} stroke={pelo} strokeWidth={100} strokeLinecap="round" />
                <g transform={`translate(${corpoX} 780)`} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
                  <path d="M -430 200 Q -430 120 -330 128 Q -250 140 -230 200 Z" fill={pata} /><path d="M -150 200 L -140 154 L 60 158 Q 92 176 74 200 Z" fill={pata} transform={`rotate(${(ergue / 78) * 64} -128 178)`} />
                </g>
                <ellipse cx={corpoX - 390} cy={810} rx={250} ry={170} fill="url(#luz-do-cha-c10)" opacity={kf(U, [3.98, 4.58], [0.8, 0])} />
                <g transform={cabecaLobo} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
                  <path d="M -110 44 L 20 16 L 200 22 Q 222 38 192 56 L 40 78 Q -40 92 -110 44 Z" fill={pata} />
                  <path d="M -170 60 L -190 -104 L -136 -84 L -110 -206 L -40 -118 Q 40 -122 92 -70 L 226 -42 Q 262 -30 250 0 L 234 18 L 20 22 Q -40 84 -170 60 Z" fill={pelo} />
                  <ellipse cx={240} cy={-22} rx={24} ry={18} fill={PRETO} />
                  <path d="M 18 -58 Q 40 -40 64 -56" fill="none" strokeWidth={9} strokeLinecap="round" />
                </g>
              </g>
            </g>
          ) : null}

          {/* poeira do cajado ao bater e ao voltar */}
          {[[bate, X - 120 * S, 1], [volta, X + 128 * S, 0.6]].map(([t0, px, e], i) => T > t0 && T < t0 + 0.55 ? [-1, 1].map((l) => {
            const k = (T - t0) / 0.55
            return <circle key={`${i}${l}`} cx={px + l * (18 + solta(k) * 62) * e} cy={970 - solta(k) * 22 * e} r={(9 + solta(k) * 17) * e} fill="#EDEAF3" stroke={PRETO} strokeWidth={5} opacity={1 - k * k} />
          }) : null)}

          {/* luz da cura e o braço do cajado, por cima de tudo */}
          {luz > 0 ? <circle cx={luzPos[0]} cy={luzPos[1]} r={(120 + Math.sin(U * 8) * 12) * (1 + 0.25 * chegaCura)} fill="url(#luz-do-cha-c10)" opacity={luz} /> : null}
          <g transform={boneca}><Braco de={ombroP} alvo={maoP} dobra={dobraP} pele={pele} ouro={ouro} /></g>
          {Array.from({ length: 14 }, (_, i) => {
            const k = P(tc - 0.04 + i * 0.045, 0.5, suave)
            return k > 0 && k < 1 ? <path key={i} d="M -20 0 H 20 M 0 -20 V 20" transform={`translate(${mix(935, 750 + rnd(i) * 100, k)} ${mix(760, 780 + rnd(i + 5) * 60, k) - Math.sin(k * Math.PI) * (70 + rnd(i + 2) * 110)}) rotate(${k * 90}) scale(${(0.65 + rnd(i + 7) * 0.6) * Math.min(1, k * 8)})`} stroke={verde} strokeWidth={14} strokeLinecap="round" opacity={Math.min(1, (1 - k) * 4)} /> : null
          })}
        </g>
      </Desenho>
    </Pagina>
  )
}
