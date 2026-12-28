import React from 'react'
import { AbsoluteFill, Easing, interpolate, interpolateColors } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Desenho, mix, NOITE, num, pousa, Pt, quica, rnd, solta, suave, Tela, txt, useArte, useCena } from '../nasce-depois-c07/base'

const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Facho que chega ao culpado',
  descricao: 'A luz da espada varre uma fila de culpados, que se curvam um a um, até parar no pai com as duas filhas no colo; depois se abre e revela a mãe de braços estendidos enquanto ele se afasta.',
  motor: 'remotion',
  campos: {
    ...arte,
    zoomDe: num('Arte: zoom inicial', 1.03), zoomAte: num('Arte: zoom final', 1.1), focoX: num('Arte: foco X', 0.45), focoY: num('Arte: foco Y', 0.05),
    fonteX: num('Origem da luz: posição X na arte', 0.359), fonteY: num('Origem da luz: posição Y na arte', 0.436),
    tempoFacho: num('O facho nasce em (s)', 1.08),
    temposCulpados: txt('O facho chega a cada culpado em (s)', '1.48 1.78 2.06 2.36'),
    tempoBusca: num('O facho volta a procurar em (s)', 2.78), tempoInclui: num('O facho corre até o pai em (s)', 3.68), tempoPai: num('O facho para no pai em (s)', 4.12),
    tempoTira: num('A luz se abre e ele se afasta em (s)', 5.22), tempoMae: num('Mãe e filhas se esticam em (s)', 6.14),
    corLuz: cor('Luz do facho', '#FFD36B'), corContorno: cor('Contorno das figuras', '#D8CFBC'),
    corFilha1: cor('Detalhe da primeira filha', '#FFC23D'), corFilha2: cor('Detalhe da segunda filha', '#A855F7'),
  },
}

// ---------- contas ----------
const gira = ([x, y]: Pt, g: number): Pt => { const r = (g * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c] }
const soma = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
// Valor por instantes-chave; instantes fora de ordem (edição do Felipe) são empurrados para a frente.
const kf = (T: number, ts: number[], vs: number[], easing: (t: number) => number = suave) => {
  const s: number[] = []
  ts.forEach((t, i) => s.push(i ? Math.max(t, s[i - 1] + 0.01) : t))
  return interpolate(T, s, vs, { easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
}
// Braço ou perna de dois ossos: a junta do meio e a ponta.
const ossos = (s: Pt, alvo: Pt, l1: number, l2: number, dobra: number): [Pt, Pt] => {
  const dx = alvo[0] - s[0], dy = alvo[1] - s[1], real = Math.max(0.001, Math.hypot(dx, dy)), d = Math.min(l1 + l2 - 0.5, Math.max(12, real))
  const ux = dx / real, uy = dy / real, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * dobra
  return [[s[0] + ux * a - uy * h, s[1] + uy * a + ux * h], [s[0] + ux * d, s[1] + uy * d]]
}
const linha = (...ps: Pt[]) => `M ${ps.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L ')}`
const chao = (x: number) => 970 + 9 * Math.sin(x / 210) + 5 * Math.sin(x / 83 + 1)

// ---------- figuras ----------
// O Boneco da base troca de pose por salto; aqui a silhueta é articulada para se curvar e andar de forma contínua.
type Pose = { curva?: number; inclina?: number; cabeca?: number; passo?: number; maos: [Pt, Pt] }
const juntas = ({ curva = 0, inclina = 0, cabeca = 0 }: Pose) => {
  const g = inclina + curva * 48, quadril: Pt = [-10 * curva, -82 + 32 * curva], ombro = soma(quadril, gira([0, -62], g)), gc = g + cabeca + curva * 22
  return { g, gc, quadril, ombro, cab: soma(ombro, gira([2, -34], gc)) }
}
type Tinta = { cor: string; borda: string }

// Silhueta de cerca de 200 de altura, pés em (0, 0), olhando para a direita. O contorno claro é a mesma forma, mais grossa, por trás.
function Figura({ p, tinta, cabelo, saia = 26 }: { p: Pose; tinta: Tinta; cabelo?: string; saia?: number }) {
  const j = juntas(p), ps = p.passo ?? 12
  const pernas = [-ps, ps].map((x) => { const q = soma(j.quadril, [x > 0 ? 6 : -6, 0]); const [m, f] = ossos(q, [x, -4], 45, 44, -1); return `${linha(q, m, f)} l 9 1` })
  const bracos = p.maos.map((m, i) => { const o = soma(j.ombro, gira([i ? 15 : -15, 7], j.g)); const [c, f] = ossos(o, soma(j.ombro, m), 37, 36, m[0] < -20 ? -1 : 1); return linha(o, c, f) })
  const a = soma(j.ombro, gira([-20, 0], j.g)), b = soma(j.ombro, gira([20, 0], j.g)), topo = soma(j.ombro, gira([0, -12], j.g))
  const h1 = soma(j.quadril, [-saia, 34 - (p.curva ?? 0) * 10]), h2 = soma(j.quadril, [saia + (p.curva ?? 0) * 12, 34 - (p.curva ?? 0) * 6])
  const tronco = `M ${a[0]} ${a[1]} Q ${topo[0]} ${topo[1]} ${b[0]} ${b[1]} L ${h2[0]} ${h2[1]} Q ${j.quadril[0]} ${j.quadril[1] + 42} ${h1[0]} ${h1[1]} Z`
  return (
    <>
      {[{ e: 7, c: tinta.borda }, { e: 0, c: tinta.cor }].map(({ e, c }) => (
        <g key={e} stroke={c} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {pernas.map((d, i) => <path key={i} d={d} strokeWidth={17 + e} />)}
          <path d={tronco} fill={c} strokeWidth={8 + e} />
          <path d={linha(j.ombro, j.cab)} strokeWidth={14 + e} />
          {bracos.map((d, i) => <path key={i} d={d} strokeWidth={13 + e} />)}
          <g transform={`translate(${j.cab[0]} ${j.cab[1]}) rotate(${j.gc})`} fill={c}>
            <circle r={22} strokeWidth={3 + e} />
            {cabelo ? <path d={cabelo} strokeWidth={4 + e} /> : null}
          </g>
        </g>
      ))}
    </>
  )
}

// Menina sentada no braço do pai: assento em (0, 0). mao é a ponta do braço que se estica.
function Menina({ tinta, detalhe, mao, balanco, giro }: { tinta: Tinta; detalhe: string; mao: Pt; balanco: number; giro: number }) {
  return (
    <g transform={`rotate(${giro})`} strokeLinecap="round" strokeLinejoin="round">
      {[{ e: 6, c: tinta.borda }, { e: 0, c: tinta.cor }].map(({ e, c }) => (
        <g key={e} stroke={c} fill={c}>
          <path d={`M -7 4 L ${-9 + balanco} 29 M 7 4 L ${9 + balanco * 0.6} 27`} strokeWidth={9 + e} fill="none" />
          <path d="M -10 -36 Q 0 -43 10 -36 L 19 6 Q 0 13 -19 6 Z" strokeWidth={4 + e} />
          <path d={`M ${mao[0] < 0 ? -7 : 7} -32 L ${mao[0]} ${mao[1]}`} strokeWidth={8 + e} fill="none" />
          <circle cy={-54} r={15} strokeWidth={3 + e} />
          <path d="M -13 -58 Q -24 -42 -17 -28 L -8 -42 Z M 13 -58 Q 24 -42 17 -28 L 8 -42 Z" strokeWidth={3 + e} />
        </g>
      ))}
      <path d="M -14 -14 Q 0 -9 14 -14" stroke={detalhe} strokeWidth={7} fill="none" />
      <path d="M 0 -70 L -16 -80 Q -19 -70 -14 -61 Z M 0 -70 L 16 -80 Q 19 -70 14 -61 Z" fill={detalhe} stroke={detalhe} strokeWidth={3} />
    </g>
  )
}

const CULPADOS = [
  { x: 192, s: 1.34, saia: 30, cabelo: 'M -25 16 Q -36 -30 4 -34 Q 27 -28 24 -8 L 8 20 Z' }, // capuz
  { x: 442, s: 1.3, saia: 34, cabelo: 'M -16 -14 Q -42 -36 -38 -8 Q -30 6 -16 -2 Z' }, // coque
  { x: 691, s: 1.36, saia: 25, cabelo: 'M -40 -10 Q 0 -22 42 -10 L 23 -18 Q 17 -42 -1 -41 Q -20 -41 -22 -18 Z' }, // chapéu
  { x: 941, s: 1.33, saia: 28, cabelo: 'M -4 14 L 22 6 Q 28 30 15 44 Q -1 34 -4 14 Z' }, // barba
]
const PAI = 1460, MAE = 1766

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const v = (k: string) => campos[k] ?? (meta.campos[k].padrao as any)
  const a = useArte({ ...campos, zoomDe: v('zoomDe'), zoomAte: v('zoomAte'), focoX: v('focoX'), focoY: v('focoY') }, frame, quadros, '', 0.05)
  const tf: number = v('tempoFacho'), tb: number = v('tempoBusca'), ti: number = v('tempoInclui'), tp: number = v('tempoPai'), tt: number = v('tempoTira'), tm: number = v('tempoMae')
  const lidos = String(v('temposCulpados')).split(/\s+/).filter(Boolean).map(Number)
  const tc = CULPADOS.map((_, i) => (Number.isFinite(lidos[i]) ? lidos[i] : 1.48 + i * 0.3))
  const fim = quadros / fps

  // A origem da luz fica grudada na lâmina: segue o zoom da arte e a folga de 1,03 da Tela.
  const [ox, oy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const prende = (f: number, o: number, lado: number) => { const p = (o + (f - o) * a.z) * lado; return lado / 2 + (p - lado / 2) * 1.03 }
  const S: Pt = [prende(v('fonteX'), ox, 1920), prende(v('fonteY'), oy, 1080)]

  // ---------- pai ----------
  const paiX = kf(T, [tb - 0.6, tp - 0.12], [2090, PAI], Easing.out(Easing.quad)) + kf(T, [tp, tp + 0.16], [0, 20], solta) - kf(T, [tt, Math.max(tt + 0.8, fim + 0.25)], [0, 235], Easing.inOut(Easing.sin))
  const anda = Math.max(kf(T, [tb - 0.6, tp - 0.45, tp - 0.1], [1, 1, 0]), kf(T, [tt, tt + 0.3], [0, 1]))
  const flagrado = kf(T, [tp, tp + 0.18, tt, tt + 0.35], [0, 1, 1, 0])

  // ---------- facho ----------
  const nasce = P(tf, Math.max(0.2, tc[0] - tf), suave), abre = P(tt, 0.65, pousa), treme = P(tp, 0.3)
  const alvoX = kf(T, [tf, ...tc, tb, ti, tp], [150, ...CULPADOS.map((c) => c.x), 965, 1130, PAI]) + (T > tp ? paiX - PAI : 0)
  const tremor = (Math.sin(T * 23) * 6 + Math.sin(T * 37 + 1) * 4) * treme
  const X = mix(alvoX, (paiX + MAE) / 2, abre) + tremor
  const W = mix(118, (MAE - paiX) / 2 + 165, abre) + Math.sin(T * 17) * 4 * treme
  const forca = nasce * (0.92 + Math.sin(T * 19) * 0.08 * treme + Math.sin(T * 5) * 0.04)
  const Y = chao(X) + 14
  const ponta: Pt = [mix(S[0], X, nasce), mix(S[1], Y, nasce)]
  const cone = (k: number) => { const w = mix(10, W, nasce) * k; return `M ${S[0] - 13 * k} ${S[1]} L ${S[0] + 13 * k} ${S[1]} L ${ponta[0] + w} ${ponta[1]} Q ${ponta[0]} ${ponta[1] + 26 * nasce} ${ponta[0] - w} ${ponta[1]} Z` }
  const luzEm = (x: number) => Math.max(0, Math.min(1, 1.55 - Math.abs(x - X) / W)) * P(tc[0] - 0.14, 0.14)
  const luz: string = v('corLuz'), borda: string = v('corContorno')
  const tinta = (l: number, apagada = borda): Tinta => ({ cor: interpolateColors(l, [0, 1], [NOITE, '#3B2918']), borda: interpolateColors(l, [0, 1], [apagada, luz]) })

  const luzPai = luzEm(paiX), tintaPai = tinta(luzPai, '#8F879A')
  const passoPai = mix(13, Math.sin(paiX / 34) * 30, anda), pulo = Math.abs(Math.cos(paiX / 34)) * 5 * anda
  const estica = P(tm, 0.45, quica), olhaMae = P(tt + 0.1, 0.4, suave)
  const pai: Pose = { inclina: anda * 7 - flagrado * 9 + Math.sin(T * 3) * 0.8, cabeca: flagrado * 14 - anda * 4 + Math.sin(T * 2.3) * 2, passo: passoPai, maos: [[-50, 40], [50, 40]] }
  const jp = juntas(pai), aperta = flagrado * 5

  // ---------- mãe ----------
  const chegaMae = P(tt + 0.05, 0.5, suave), maeX = MAE + 60 * (1 - P(tt, 0.7, pousa)) - 16 * estica
  const mae: Pose = {
    inclina: 5 + chegaMae * 7 + estica * 11 + Math.sin(T * 3.1) * 1.2, cabeca: -6 - estica * 6, passo: 13 + estica * 11,
    maos: [[mix(8, 66, chegaMae), mix(62, -4, chegaMae) + Math.sin(T * 5) * 3], [mix(20, 70, chegaMae), mix(60, -26, chegaMae) - estica * 6 + Math.sin(T * 5 + 1) * 3]],
  }
  const vento = Math.sin(T * 2.8) * 7 - estica * 8

  return (
    <Tela src={campos.imagem} a={a}>
      <Brilho x={S[0]} y={S[1] - 50} r={210 + Math.sin(T * 6) * 14} o={0.24 + Math.sin(T * 6) * 0.08 + nasce * 0.18} />
      <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(8,6,14,0) 62%, rgba(8,6,14,0.62) 82%, rgba(8,6,14,0.86) 100%)' }} />

      <Desenho>
        <path d={`${linha([-40, 1120], ...Array.from({ length: 51 }, (_, i): Pt => [-40 + i * 40, chao(-40 + i * 40) + (rnd(i) - 0.5) * 5]))} L 1960 1120 Z`} fill="#0B0911" stroke="#2C2635" strokeWidth={5} strokeLinejoin="round" />
      </Desenho>

      {/* facho: um cone largo e macio, um miolo mais claro, a poça de luz no chão e a poeira */}
      {nasce > 0 ? (
        <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
          <Desenho>
            <defs>
              <linearGradient id="facho-culpado-luz" gradientUnits="userSpaceOnUse" x1={S[0]} y1={S[1]} x2={X} y2={Y}>
                <stop offset="0%" stopColor="#FFF6DA" stopOpacity={0.95} /><stop offset="35%" stopColor={luz} stopOpacity={0.6} /><stop offset="100%" stopColor={luz} stopOpacity={0.42} />
              </linearGradient>
              <radialGradient id="facho-culpado-poca"><stop offset="0%" stopColor="#FFF3CC" stopOpacity={0.85} /><stop offset="55%" stopColor={luz} stopOpacity={0.5} /><stop offset="100%" stopColor={luz} stopOpacity={0} /></radialGradient>
              <filter id="facho-culpado-macio" filterUnits="userSpaceOnUse" x={-300} y={0} width={2520} height={1200}><feGaussianBlur stdDeviation={16} /></filter>
            </defs>
            <g opacity={forca}>
              <g filter="url(#facho-culpado-macio)">
                <path d={cone(1)} fill="url(#facho-culpado-luz)" opacity={0.7} />
                <path d={cone(0.55)} fill="url(#facho-culpado-luz)" opacity={0.5} />
              </g>
              <ellipse cx={ponta[0]} cy={Y + 8} rx={W * 1.3} ry={44} fill="url(#facho-culpado-poca)" opacity={P(tc[0] - 0.14, 0.2)} />
              {Array.from({ length: 34 }, (_, i) => {
                const u = (rnd(i) + T * (0.07 + rnd(i + 40) * 0.09)) % 1, lado = (rnd(i + 80) - 0.5) * 1.5
                return <circle key={i} cx={mix(S[0], ponta[0], u) + lado * W * u * nasce + Math.sin(T * 1.7 + i) * 8} cy={mix(S[1], ponta[1], u)} r={2 + rnd(i + 20) * 3.5} fill="#FFF3CC" opacity={Math.sin(u * Math.PI) * (0.55 + 0.35 * Math.sin(T * 4 + i * 2))} />
              })}
            </g>
          </Desenho>
        </AbsoluteFill>
      ) : null}

      <Desenho>
        {/* os culpados: inquietos no escuro, curvados quando a luz chega, de olho no pai no fim */}
        {CULPADOS.map((c, i) => {
          const cai = P(tc[i] - 0.05, 0.42, quica), solto = 1 - Math.min(1, cai), espia = P(tp + 0.12 + i * 0.07, 0.4, suave)
          const p: Pose = {
            curva: cai * (0.94 - i * 0.05) - espia * 0.16 + Math.sin(T * 2.6 + i * 1.7) * 0.015 * cai,
            inclina: Math.sin(T * (3.2 + i * 0.5) + i * 2) * (i === 1 ? 6 : 2.5) * solto,
            cabeca: (i === 2 ? -16 : 0) * solto + Math.sin(T * (4.2 - i * 0.4) + i) * (i === 0 ? 15 : 7) * solto - espia * 30,
            passo: 12 + (i === 3 ? Math.sin(T * 5) * 7 * solto : 0),
            maos: [[mix(-26, 18, cai), mix(58, 44, cai)], [mix(26, 34, cai), mix(56 + Math.sin(T * 6 + i) * 4 * solto, 30, cai)]],
          }
          return <g key={i} transform={`translate(${c.x} ${chao(c.x) + 16}) scale(${c.s})`}><Figura p={p} tinta={tinta(luzEm(c.x))} cabelo={c.cabelo} saia={c.saia} /></g>
        })}

        {/* a mãe só existe quando a luz se abre */}
        {chegaMae > 0 ? (
          <g transform={`translate(${maeX} ${chao(maeX) + 16}) scale(-1.36 1.36)`} opacity={chegaMae}>
            <Figura p={mae} tinta={{ cor: '#33241A', borda: luz }} saia={36} cabelo={`M 6 -26 Q -30 -34 -30 6 Q -30 46 ${-46 + vento} 88 Q ${-22 + vento} 98 ${-8 + vento * 0.5} 62 Q -2 34 -6 10 Z`} />
          </g>
        ) : null}

        {/* o pai anda para a esquerda com uma filha em cada braço */}
        <g transform={`translate(${paiX} ${chao(paiX) + 16 - pulo}) scale(-1.48 1.48)`}>
          <Figura p={pai} tinta={tintaPai} saia={25} />
          <g transform={`translate(${jp.ombro[0] + 47 - aperta} ${jp.ombro[1] + 28})`}>
            <Menina tinta={tintaPai} detalhe={v('corFilha1')} balanco={Math.sin(T * 8) * 5 * anda} giro={-flagrado * 7 - olhaMae * 5 + Math.sin(T * 2.7) * 2} mao={[mix(17, 24, estica), mix(-12, -78, estica) + Math.sin(T * 9) * 3 * estica]} />
          </g>
          <g transform={`translate(${jp.ombro[0] - 47 + aperta} ${jp.ombro[1] + 28})`}>
            <Menina tinta={tintaPai} detalhe={v('corFilha2')} balanco={Math.sin(T * 8 + 1.5) * 5 * anda} giro={flagrado * 7 - olhaMae * 9 + Math.sin(T * 2.7 + 2) * 2} mao={[mix(-17, -48, Math.max(olhaMae * 0.5, estica)), mix(-12, -44, Math.max(olhaMae * 0.5, estica)) + Math.sin(T * 9 + 1) * 3 * estica]} />
          </g>
        </g>
      </Desenho>
    </Tela>
  )
}
