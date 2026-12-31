import React from 'react'
import { interpolate } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, Desenho, mix, num, pag, Pagina, Pt, quica, Risca, rnd, solta, suave, Traco, useCena } from '../gente-montanha-c10/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Boneca mordida que cura assim mesmo',
  descricao: 'Boneca da Soraka entra, finca o cajado, ajoelha e estende o braço ao lobo ferido; leva a mordida, faz cara de dor e, com a outra mão, cura o lobo mesmo assim.',
  motor: 'remotion',
  campos: {
    ...pag,
    tempoVai: num('Finca o cajado e ajoelha em (s)', 0.42), tempoRosna: num('O lobo abre a boca em (s)', 1.3), tempoMorde: num('Ele morde em (s)', 1.68), tempoCura: num('A cura começa em (s)', 2.98),
    zoomFinal: num('Aproximação da câmera no fim', 1.06),
    corPele: cor('Soraka: pele', '#B49DEB'), corCabelo: cor('Soraka: cabelo', '#F3F2FA'), corVestido: cor('Soraka: vestido', '#FFF0CF'), corOuro: cor('Soraka: dourados', '#EDB53A'),
    corLobo: cor('Lobo: pelo', '#565D72'), corFerida: cor('Feridas e marcas da mordida', '#D62828'), corCura: cor('Luz da cura', '#4FD08A'),
  },
}

const PRETO = '#111', CHAO = 982, S = 1.42, L1 = 84, L2 = 80, PERNA = 104
const X_FIM = 1216 // onde ela para, na tela
const linha = { stroke: PRETO, strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const FERIDAS = ['M -470 -18 Q -440 20 -430 74', 'M -410 -30 Q -384 14 -372 70', 'M -352 -30 Q -330 6 -320 54']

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
// Interpola dois caminhos com a mesma sequência de comandos.
const morfa = (a: string, b: string, t: number) => { const nb = b.match(/-?\d+(\.\d+)?/g) ?? []; let i = 0; return a.replace(/-?\d+(\.\d+)?/g, (n) => mix(Number(n), Number(nb[i++] ?? n), t).toFixed(1)) }
// Membro de dois ossos: devolve a junta do meio e a ponta. dobra de -1 a 1 diz para que lado a junta vai.
const ossos = (s: Pt, alvo: Pt, l1: number, l2: number, dobra: number): [Pt, Pt] => {
  const dx = alvo[0] - s[0], dy = alvo[1] - s[1], real = Math.max(0.001, Math.hypot(dx, dy)), d = Math.min(l1 + l2 - 1, Math.max(24, real))
  const ux = dx / real, uy = dy / real, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * dobra
  return [[s[0] + ux * a - uy * h, s[1] + uy * a + ux * h], [s[0] + ux * d, s[1] + uy * d]]
}
const reta = (a: Pt, b: Pt) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`

// ---------- partes do corpo (ela é desenhada olhando para a direita e espelhada na cena) ----------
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

// Olhos, sobrancelhas e boca, no espaço da cabeça (pescoço em 0, 0).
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
const SAIA = 'M -37 -8 Q 0 2 37 -8 Q 54 46 72 122 Q 48 138 28 124 Q 4 142 -18 126 Q -44 140 -72 124 Q -54 46 -37 -8 Z'
const SAIA_JOELHO = 'M -37 -8 Q 0 2 37 -8 Q 88 20 100 92 Q 76 114 48 102 Q 18 118 -12 104 Q -44 118 -84 100 Q -68 40 -37 -8 Z'
const BARRA = 'M 70 112 Q 48 126 28 112 Q 4 130 -18 114 Q -44 128 -70 114'
const BARRA_JOELHO = 'M 98 82 Q 76 102 48 90 Q 18 106 -12 92 Q -44 106 -81 90'
const FAIXA = 'M -10 0 L 16 0 L 24 108 L 4 96 L -14 110 Z'
const FAIXA_JOELHO = 'M -10 0 L 16 0 L 62 90 L 36 84 L 20 98 Z'

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const v = (k: string) => campos[k] ?? (meta.campos[k].padrao as any)
  const tv: number = v('tempoVai'), tr: number = v('tempoRosna'), tm: number = v('tempoMorde'), tc: number = v('tempoCura')
  const pele: string = v('corPele'), ouro: string = v('corOuro'), pelo: string = v('corLobo'), ferida: string = v('corFerida'), verde: string = v('corCura')
  const pata = '#4A5064', bate = tm + 0.08

  // ---------- lobo ----------
  const abre = P(tr, 0.3, quica), bote = P(tm - 0.1, 0.18), fecha = P(tm + 0.02, 0.09), larga = P(tc + 0.35, 0.55, suave), cura = P(tc + 0.2, 0.7, suave)
  const presa = bote * (1 - larga), rosna = abre * (1 - fecha)
  const boca = 30 * rosna + 9 * presa + 3 * Math.sin(T * 30) * rosna
  const puxa = presa * Math.sin(T * 13) * 5, folego = Math.sin(T * 4) * 7
  const x = 610 + 222 * presa - 40 * abre * (1 - bote) + 110 * larga, y = 784 + folego * 0.5 * (1 - bote) - 14 * abre * (1 - larga) - 50 * presa + 32 * larga
  const corpoX = 610 + (x - 610) * 0.45
  const cabecaLobo = `translate(${x + puxa} ${y}) rotate(${6 * (1 - abre) * (1 - larga) - 5 * abre * (1 - bote) + larga * 12})`
  const pescocoLobo = reta([corpoX - 150, 872], [x + puxa - 96, y - 8])

  // ---------- Soraka: chega em passos curtos, finca, ajoelha ----------
  const tf = Math.max(0.1, tv + 0.12) // cajado bate no chão
  const falta = (1 - P(0, tf, (t) => 1 - (1 - t) * (1 - t))) * 493, X = X_FIM + falta * S // falta andar, em unidades da boneca
  const passo = falta / 45, anda = Math.min(1, falta / 40)
  const jo = P(tf, 0.34, cai), tj = tf + 0.34
  const peso = kf(T, [tj, tj + 0.08, tj + 0.3], [0, 7, 0]), respira = Math.sin(T * 3) * 0.9 * jo
  const local = (p: Pt): Pt => [(X - p[0]) / S, (p[1] - CHAO) / S]
  const q: Pt = [abalo(bate, 5), mix(-240, -138, jo) + Math.abs(Math.sin(passo)) * 6 * anda + peso]
  const dor = kf(T, [bate - 0.03, bate + 0.07, tc - 0.4, tc + 0.08], [0, 1, 0.92, 0]), susto = kf(T, [tr + 0.02, tr + 0.16, bate - 0.04, bate + 0.04], [0, 1, 1, 0])
  const tronco = kf(T, [tf - 0.1, tj, tj + 0.35, bate, bate + 0.1, bate + 0.5, tc - 0.1, tc + 0.3], [5, 12, 18, 18, 7, 14, 14, 19]) + respira + abalo(bate, 2.5, 5)
  const cabeca = kf(T, [tf, tj + 0.2, tr, tr + 0.18, bate, bate + 0.1, tc - 0.15, tc + 0.3], [0, 8, 8, 2, 2, -17, -10, 6])
  const em = (r: Pt) => soma(q, gira(r, tronco))
  const ombroP = em([-24, -108]), ombroL = em([24, -110]), pescoco = em([0, -130]), gc = tronco + cabeca
  const vento = anda * 34 - kf(T, [tf - 0.05, tf + 0.2, tf + 0.6], [0, 14, 0]) + kf(T, [bate, bate + 0.12, bate + 0.6], [0, 16, 0])

  // cajado: vem erguido na mão, bate no chão e fica de pé sozinho quando ela solta
  const baseC: Pt = [-128, -34 * (1 - P(tf - 0.12, 0.12, cai)) - Math.abs(Math.sin(passo)) * 5 * anda]
  const angC = -5 - anda * 3 + abalo(tf, 2, 6) + abalo(bate, 2, 5) + kf(T, [tc - 0.2, tc, tc + 0.4], [0, -2, 0])
  const pega = soma(baseC, gira([0, mix(-282, -222, jo)], angC))

  // braço mordido (o da frente) e braço que cura (o do cajado)
  const solto: Pt = [q[0] + 44 + Math.sin(passo) * 34 * anda, q[1] - 8], oferta = local([1002 + Math.sin(T * 5) * 3, 752])
  const naBoca = local([x + puxa + 160, y + 46]), livre = local([1040, 742 + Math.sin(T * 3) * 3])
  const maoL = mixP(mixP(mixP(solto, oferta, P(tf + 0.26, 0.48, suave)), naBoca, P(tm, 0.08)), livre, P(tc + 0.35, 0.4, suave))
  const vai = P(tc - 0.2, 0.34, suave), curaTela: Pt = [1012, 636 + Math.sin(T * 4) * 4]
  const maoP = soma(mixP(pega, local(curaTela), vai), [0, -Math.sin(vai * Math.PI) * 30])

  const perna = (px: number, fase: number) => {
    const s = Math.sin(passo + fase) * 45 * anda, sobe = Math.max(0, -Math.cos(passo + fase)) * 30 * anda
    return <Perna de={soma(q, [px, 20])} alvo={[mix(px * 1.2 + s, px - 80, jo), mix(-18 - sobe, -16, jo)]} dobra={mix(-0.4, -1, jo)} pele={pele} />
  }

  // ---------- câmera ----------
  const z = mix(1, v('zoomFinal'), P(tf, 3.2, suave)), camera = `translate(960 ${800 + abalo(bate, 9) + abalo(tf, 4)}) scale(${z}) translate(-960 -800)`
  const pisca = Math.max(kf(T, [tj + 0.1, tj + 0.17, tj + 0.25], [0, 1, 0]), kf(T, [tc + 0.62, tc + 0.7, tc + 0.8], [0, 1, 0]))
  const luz = P(tc - 0.02, 0.3)
  const boneca = `translate(${X} ${CHAO}) scale(${-S} ${S})`

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <defs><radialGradient id="luz-da-cura-c10"><stop offset="0%" stopColor={verde} stopOpacity={0.85} /><stop offset="50%" stopColor={verde} stopOpacity={0.35} /><stop offset="100%" stopColor={verde} stopOpacity={0} /></radialGradient></defs>
        <g transform={camera}>
          <Traco de={[50, 984]} ate={[1870, 980]} q={1} s={8} />

          {/* lobo: corpo, pescoço, feridas e queixo */}
          <path d={pescocoLobo} stroke={PRETO} strokeWidth={118} strokeLinecap="round" />
          <g transform={`translate(${corpoX} 780)`} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
            <path d="M -500 120 Q -600 90 -560 -20 Q -520 60 -440 90 Z" fill={pelo} transform={`rotate(${Math.sin(T * 14) * 12 * larga} -470 110)`} />
            <path d={`M -140 60 Q -210 ${-66 - folego} -400 ${-62 - folego} Q -520 -40 -524 110 L -520 200 L 70 200 Q 80 148 -30 136 Q -60 100 -40 40 Z`} fill={pelo} />
          </g>
          <path d={pescocoLobo} stroke={pelo} strokeWidth={100} strokeLinecap="round" />
          <g transform={`translate(${corpoX} 780)`} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
            <path d="M -430 200 Q -430 120 -330 128 Q -250 140 -230 200 Z" fill={pata} /><path d="M -150 200 L -140 154 L 60 158 Q 92 176 74 200 Z" fill={pata} />
          </g>
          <ellipse cx={corpoX - 390} cy={810} rx={250} ry={170} fill="url(#luz-da-cura-c10)" opacity={kf(T, [tc + 0.3, tc + 0.6, tc + 1, tc + 1.6], [0, 0.95, 0.8, 0])} />
          <g transform={`translate(${corpoX} 780)`}>{FERIDAS.map((d, i) => <Risca key={i} d={d} q={1 - Math.min(1, Math.max(0, cura * 1.6 - i * 0.25))} cor={ferida} w={15} />)}</g>
          <g transform={cabecaLobo} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
            <g transform={`rotate(${boca} -20 24)`}><path d="M -110 44 L 20 16 L 200 22 Q 222 38 192 56 L 40 78 Q -40 92 -110 44 Z" fill={pata} />{[70, 112, 154].map((t) => <path key={t} d={`M ${t} 22 l 13 -30 l 13 30 Z`} fill="#fff" strokeWidth={5} />)}</g>
          </g>

          {/* Soraka, sem o braço que cura */}
          <g transform={boneca}>
            <Cabelo de={soma(pescoco, gira([-34, -62], gc))} T={T} vento={vento} fill={v('corCabelo')} ouro={ouro} />
            <g transform={`translate(${baseC[0]} ${baseC[1]}) rotate(${angC})`}><Cajado ouro={ouro} /></g>
            <Braco de={ombroL} alvo={maoL} dobra={1} pele={pele} ouro={ouro} marcas={P(bate, 0.15)} ferida={ferida} />
            {perna(20, 0)}
            {perna(-18, Math.PI)}
            <g transform={`translate(${q[0]} ${q[1]}) rotate(${Math.sin(passo) * 4 * anda})`}>
              <path d={morfa(SAIA, SAIA_JOELHO, jo)} fill={v('corVestido')} {...linha} />
              <path d={morfa(BARRA, BARRA_JOELHO, jo)} fill="none" stroke={ouro} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
              <path d={morfa(FAIXA, FAIXA_JOELHO, jo)} fill={ouro} {...linha} strokeWidth={5} />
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
              <Rosto dor={dor} susto={susto} sorriso={Math.max(1 - P(tr, 0.2), P(tc + 0.05, 0.35))} pisca={pisca} olhar={[5, 2 + jo * 5]} />
              {/* riscos de dor saltando da cabeça */}
              {[[-62, -128, -84, -152], [-28, -140, -38, -168], [62, -126, 84, -148]].map(([a, b, c, d], i) => <Risca key={i} d={`M ${a} ${b} L ${c} ${d}`} q={P(bate + i * 0.03, 0.12)} o={kf(T, [bate + 0.45, bate + 0.85], [1, 0])} w={7} />)}
            </g>
          </g>

          {/* focinho por cima do braço mordido */}
          <g transform={cabecaLobo} stroke={PRETO} strokeWidth={9} strokeLinejoin="round">
            <path d="M -170 60 L -190 -104 L -136 -84 L -110 -206 L -40 -118 Q 40 -122 92 -70 L 226 -42 Q 262 -30 250 0 L 234 18 L 20 22 Q -40 84 -170 60 Z" fill={pelo} />
            {[88, 132, 176, 210].map((t) => <path key={t} d={`M ${t} 18 l 12 32 l 13 -32 Z`} fill="#fff" strokeWidth={5} opacity={Math.min(1, abre * 2) * (1 - larga)} />)}
            <ellipse cx={240} cy={-22} rx={24} ry={18} fill={PRETO} />
            <circle cx={40} cy={-60} r={15} fill="#FFD75A" strokeWidth={6} opacity={1 - larga} /><path d="M 10 -84 L 66 -66" strokeWidth={11} strokeLinecap="round" opacity={1 - larga} />
            <path d="M 18 -58 Q 40 -40 64 -56" fill="none" strokeWidth={9} strokeLinecap="round" opacity={larga} />
          </g>

          {/* estalo da mordida */}
          {T >= bate && T < bate + 0.32 ? Array.from({ length: 8 }, (_, i) => {
            const k = (T - bate) / 0.32, a = i * 45 + rnd(i) * 20, p0 = soma([1010, 752], gira([70 + solta(k) * 60, 0], a)), p1 = soma([1010, 752], gira([95 + solta(k) * (90 + rnd(i + 3) * 40), 0], a))
            return <path key={i} d={reta(p0, p1)} stroke={PRETO} strokeWidth={13 * (1 - k)} strokeLinecap="round" />
          }) : null}

          {/* poeira do joelho e do cajado */}
          {[[tf, X_FIM + 182, 0.6], [tj, X_FIM - 95, 1], [tj, X_FIM + 90, 1]].map(([t0, px, e], i) => T > t0 && T < t0 + 0.55 ? [-1, 1].map((l) => {
            const k = (T - t0) / 0.55
            return <circle key={`${i}${l}`} cx={px + l * (18 + solta(k) * 62) * e} cy={970 - solta(k) * 22 * e} r={(9 + solta(k) * 17) * e} fill="#EDEAF3" stroke={PRETO} strokeWidth={5} opacity={1 - k * k} />
          }) : null)}

          {/* a outra mão: larga o cajado e cura */}
          <circle cx={curaTela[0]} cy={curaTela[1]} r={(120 + Math.sin(T * 8) * 12) * (0.4 + 0.6 * luz)} fill="url(#luz-da-cura-c10)" opacity={luz} />
          <g transform={boneca}><Braco de={ombroP} alvo={maoP} dobra={mix(-1, 1, vai)} pele={pele} ouro={ouro} /></g>
          {Array.from({ length: 18 }, (_, i) => {
            const k = P(tc + i * 0.045, 0.6, suave)
            return k > 0 && k < 1 ? <path key={i} d="M -20 0 H 20 M 0 -20 V 20" transform={`translate(${mix(curaTela[0] - 20, corpoX - 480 + rnd(i) * 200, k)} ${mix(curaTela[1], 765 + rnd(i + 5) * 80, k) - Math.sin(k * Math.PI) * (130 + rnd(i + 2) * 150)}) rotate(${k * 90}) scale(${(0.8 + rnd(i + 7) * 0.8) * Math.min(1, k * 8)})`} stroke={verde} strokeWidth={14} strokeLinecap="round" opacity={Math.min(1, (1 - k) * 4)} /> : null
          })}
        </g>
      </Desenho>
    </Pagina>
  )
}
