import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { staticFile, useDelayRender } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, mix, num, pag, Pagina, pousa, Pt, quica, rnd, suave, Texto, Traco, txt, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Da luz à carne',
  descricao: 'A personagem desce do céu como figura de luz e estrelas, passa direto pelos corpos vazios que se oferecem, larga a casca imortal aos pedaços e cai na página, onde ganha cor. A constelação dela fica no céu.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Personagem (corpo inteiro, fundo branco)', padrao: '' },
    corCeu: { tipo: 'cor', rotulo: 'Cor do céu', padrao: '#1B1F4B' },
    tempoOferece: num('Os corpos se oferecem em (s)', 0.3),
    tempoDispensa: num('Os corpos murcham em (s)', 1),
    tempoLarga: num('A casca de luz racha em (s)', 2),
    tempoCorpo: num('Cai no chão em (s)', 3.58),
    texto: txt('Texto ao lado', 'carne e sangue'),
    tempoTexto: num('Texto entra em (s)', 3.94),
  },
}

const CEU = { x: 130, y: 185, w: 1660, h: 415 }, CHAO = 948
const CORPO = 'M -13 -250 Q -16 -236 -34 -238 Q -52 -262 -62 -318 Q -76 -332 -84 -314 Q -78 -240 -46 -196 Q -36 -160 -38 -118 Q -42 -60 -38 -4 Q -24 6 -10 -4 Q -8 -60 0 -104 Q 8 -60 10 -4 Q 24 6 38 -4 Q 42 -60 38 -118 Q 36 -160 46 -196 Q 78 -240 84 -314 Q 76 -332 62 -318 Q 52 -262 34 -238 Q 16 -236 13 -250'
// Estrelas da constelação, em fração da arte, e as linhas que as ligam.
const PONTOS: Pt[] = ([[370, 185], [140, 45], [90, 135], [115, 200], [205, 265], [245, 207], [245, 460], [295, 625], [410, 355], [370, 510], [580, 565], [540, 405], [350, 770], [385, 1015], [420, 750], [505, 1005]] as Pt[]).map(([x, y]) => [x / 736, y / 1083])
const LINHAS: Pt[] = [[1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7], [6, 8], [0, 8], [8, 9], [8, 11], [11, 10], [9, 12], [12, 13], [9, 14], [14, 15]]
// Vãos de fundo branco fechados pelo contorno (entre o cajado e o quadril).
const VAOS: Pt[] = [[0.4, 0.452]]
const COLS = 4, LINS = 7

type Recorte = { w: number; h: number; x0: number; x1: number; topo: number; base: number; pe: number; cor: HTMLCanvasElement; luz: HTMLCanvasElement; palida: HTMLCanvasElement; tmp: HTMLCanvasElement }
type Lugar = { x: number; y: number; k: number }

const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const lim = (v: number) => Math.min(1, Math.max(0, v))

// Engorda a máscara em r pixels para cada lado.
function engorda(m: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const a = new Uint8Array(m.length), b = new Uint8Array(m.length)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) for (let d = Math.max(0, x - r); d <= Math.min(w - 1, x + r); d++) a[y * w + d] = 1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x]) for (let d = Math.max(0, y - r); d <= Math.min(h - 1, y + r); d++) b[d * w + x] = 1
  return b
}

// Tira o fundo branco a partir das bordas. O contorno é engordado antes, para o branco não vazar pelas falhas do traço até o cabelo.
function recorta(img: HTMLImageElement): Recorte {
  const w = img.naturalWidth, h = img.naturalHeight, n = w * h, cor = tela(w, h), cx = cor.getContext('2d', { willReadFrequently: true })!
  cx.drawImage(img, 0, 0)
  const px = cx.getImageData(0, 0, w, h), d = px.data
  const traco = new Uint8Array(n)
  const claro = (i: number) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])
  for (let i = 0; i < n; i++) traco[i] = d[i * 4 + 3] > 20 && claro(i) < 246 ? 1 : 0
  const muro = engorda(traco, w, h, 2), fora = new Uint8Array(n), fila = new Int32Array(n)
  let ini = 0, fim = 0
  const poe = (i: number) => { if (!muro[i] && !fora[i]) { fora[i] = 1; fila[fim++] = i } }
  for (let x = 0; x < w; x++) { poe(x); poe((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { poe(y * w); poe(y * w + w - 1) }
  for (const [u, v] of VAOS) poe(Math.round(v * h) * w + Math.round(u * w))
  while (ini < fim) {
    const i = fila[ini++], x = i % w
    if (x > 0) poe(i - 1)
    if (x < w - 1) poe(i + 1)
    if (i >= w) poe(i - w)
    if (i < n - w) poe(i + w)
  }
  const fundo = engorda(fora, w, h, 3)
  for (let i = 0; i < n; i++) if (traco[i]) fundo[i] = 0
  const beira = engorda(fundo, w, h, 2)
  const lz = cx.createImageData(w, h), pl = cx.createImageData(w, h)
  let x0 = w, x1 = 0, topo = h, base = 0
  for (let i = 0; i < n; i++) {
    const j = i * 4
    let a = fundo[i] ? 0 : d[j + 3] / 255
    if (a && beira[i]) {
      const s = lim((250 - claro(i)) / 90)
      if (s > 0) for (let c = 0; c < 3; c++) d[j + c] = Math.max(0, (d[j + c] - (1 - s) * 255) / s)
      a *= s
    }
    d[j + 3] = a * 255
    if (a > 0.5) { const x = i % w, y = (i - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); topo = Math.min(topo, y); base = Math.max(base, y) }
    const l = (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11) / 255, ouro = lim((d[j] - d[j + 2]) / 110), f = Math.pow(l, 0.7)
    const frio = [mix(70, 225, f), mix(110, 240, f), mix(220, 255, f)], quente = [mix(190, 255, f), mix(130, 236, f), mix(40, 170, f)]
    for (let c = 0; c < 3; c++) { lz.data[j + c] = mix(frio[c], quente[c], ouro); pl.data[j + c] = 130 + 120 * l + (c === 2 ? 5 : 0) }
    lz.data[j + 3] = a * 210
    pl.data[j + 3] = a * 255
  }
  // Pé: o meio do que encosta no chão.
  let soma = 0, conta = 0
  for (let y = Math.max(0, base - Math.round(h * 0.03)); y <= base; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { soma += x; conta++ }
  cx.putImageData(px, 0, 0)
  const luz = tela(w, h), palida = tela(w, h)
  luz.getContext('2d')!.putImageData(lz, 0, 0)
  palida.getContext('2d')!.putImageData(pl, 0, 0)
  return { w, h, x0, x1, topo, base, pe: conta ? soma / conta : w / 2, cor, luz, palida, tmp: tela(w, h) }
}

const prontos = new Map<string, Recorte>()
function useRecorte(src: string): Recorte | null {
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const [r, setR] = useState<Recorte | null>(() => prontos.get(src) ?? null)
  const [espera] = useState(() => (!src || prontos.has(src) ? null : delayRender(`recorte ${src}`)))
  useEffect(() => {
    if (!src) return
    const feito = prontos.get(src)
    if (feito) { setR(feito); return }
    let vivo = true
    const img = new Image()
    img.onload = () => { try { const novo = recorta(img); prontos.set(src, novo); if (vivo) setR(novo) } catch (e) { cancelRender(e) } }
    img.onerror = () => cancelRender(new Error(`A imagem "${src}" não carregou.`))
    img.src = staticFile(src)
    return () => { vivo = false }
  }, [src])
  // Só libera depois que o canvas foi desenhado com o recorte (o desenho roda em useLayoutEffect, antes deste).
  useEffect(() => { if (r && espera !== null) continueRender(espera) }, [r])
  return r
}

// Vértices da casca: grade torta em volta da figura; os de fora sobram para nada ficar sem pedaço.
function vertice(r: Recorte, c: number, l: number): Pt {
  const lw = (r.x1 - r.x0) / COLS, lh = (r.base - r.topo) / LINS, i = l * (COLS + 1) + c
  const x = c === 0 ? r.x0 - 30 : c === COLS ? r.x1 + 30 : r.x0 + (c + (rnd(i) - 0.5) * 0.7) * lw
  const y = l === 0 ? r.topo - 30 : l === LINS ? r.base + 30 : r.topo + (l + (rnd(i + 50) - 0.5) * 0.7) * lh
  return [x, y]
}

function estrela(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath()
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.36 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
  g.closePath()
  g.fill()
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const r = useRecorte(campos.imagem ?? '')
  const ref = useRef<HTMLCanvasElement>(null)
  const ceu = campos.corCeu || '#1B1F4B'
  const td = campos.tempoDispensa ?? 1, tl = campos.tempoLarga ?? 2, tc = campos.tempoCorpo ?? 3.58, D = Math.max(0.6, tc - tl)

  const desce = P(0, tl, suave)
  const queda = P(tc - D * 0.38, D * 0.38, (t) => t * t * (2.2 * t - 1.2)) // recua um pouco e despenca
  const racha = P(tl, D * 0.2), pinta = P(tc + 0.04, 0.75, suave), sobe = P(tl + D * 0.22, D * 0.62, suave)
  const amassa = 1 - 0.11 * Math.sin(P(tc, 0.34) * Math.PI) + 0.006 * Math.sin(T * 3.2) * P(tc + 0.34, 0.4)
  const paira = Math.sin(T * 2.1) * 9 * (1 - lim(queda))
  const X = mix(mix(1400, 760, desce), 720, queda), Y = mix(mix(562, 722, desce), CHAO, queda) + paira, H = mix(mix(350, 470, desce), 690, queda)
  const texto = P(campos.tempoTexto ?? 3.94, 0.45, quica)
  const frase = String(campos.texto ?? '')

  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.clearRect(0, 0, 1920, 1080)
    if (!r) return
    const alt = r.base - r.topo, k = H / alt, tg = r.tmp.getContext('2d')!
    const arte = (img: HTMLCanvasElement, o: number) => {
      if (o <= 0) return
      g.save()
      g.globalAlpha = o
      g.translate(X, Y)
      g.scale(k, k * amassa)
      g.drawImage(img, -r.pe, -r.base)
      g.restore()
    }
    const limpa = () => { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, r.w, r.h) }

    // Corpo sem cor, que estava dentro da casca, e a cor que sobe dos cascos até o chifre.
    arte(r.palida, racha)
    if (pinta > 0) {
      limpa()
      tg.drawImage(r.cor, 0, 0)
      const frente = mix(r.base + 70, r.topo - 70, pinta), dg = tg.createLinearGradient(0, frente - 60, 0, frente + 60)
      dg.addColorStop(0, 'rgba(0,0,0,0)')
      dg.addColorStop(1, 'rgba(0,0,0,1)')
      tg.globalCompositeOperation = 'destination-in'
      tg.fillStyle = dg
      tg.fillRect(0, 0, r.w, r.h)
      arte(r.tmp, 1)
    }

    // Casca de luz: inteira, depois rachada, depois em pedaços que voltam para o alto.
    if (T < tc) {
      limpa()
      tg.drawImage(r.luz, 0, 0)
      if (racha > 0) {
        tg.globalCompositeOperation = 'source-atop'
        tg.lineCap = 'round'
        for (let l = 0; l <= LINS; l++) for (let c = 0; c <= COLS; c++) {
          const a = vertice(r, c, l), q = lim(racha * 1.6 - rnd(l * 9 + c) * 0.6)
          for (const b of [c < COLS ? vertice(r, c + 1, l) : null, l < LINS ? vertice(r, c, l + 1) : null]) if (b && q > 0) {
            tg.beginPath()
            tg.moveTo(a[0], a[1])
            tg.lineTo(mix(a[0], b[0], q), mix(a[1], b[1], q))
            tg.strokeStyle = '#ffffff'; tg.lineWidth = 9; tg.stroke()
            tg.strokeStyle = ceu; tg.lineWidth = 3; tg.stroke()
          }
        }
      }
      if (racha < 1) {
        g.save()
        g.shadowColor = `rgba(130,175,255,${0.95 * (1 - racha)})`
        g.shadowBlur = 46 + Math.sin(T * 3) * 10
        arte(r.tmp, 1)
        g.restore()
      } else for (let l = 0; l < LINS; l++) for (let c = 0; c < COLS; c++) {
        const i = l * COLS + c, q = lim((T - tl - D * (0.2 + rnd(i + 11) * 0.28)) / (D * 0.5))
        if (q >= 1) continue
        const v = [vertice(r, c, l), vertice(r, c + 1, l), vertice(r, c + 1, l + 1), vertice(r, c, l + 1)]
        const mx = (v[0][0] + v[2][0]) / 2, my = (v[0][1] + v[2][1]) / 2, lado = c < COLS / 2 ? -1 : 1
        g.save()
        g.globalAlpha = 1 - q * q
        g.translate(X + (mx - r.pe) * k + lado * q * (40 + rnd(i) * 90), Y + (my - r.base) * k + Math.sin(q * Math.PI) * 14 - q * q * (230 + rnd(i + 3) * 200))
        g.rotate(lado * q * (0.4 + rnd(i + 7) * 1.1))
        g.scale(k, k)
        g.beginPath()
        for (const [a, b] of v) g.lineTo(a - mx, b - my)
        g.closePath()
        g.clip()
        g.drawImage(r.tmp, -mx, -my)
        g.restore()
      }
    }

    // Constelação: acompanha a figura e, quando a casca se solta, volta sozinha para o céu.
    const casa: Lugar = { x: 1400, y: 565 + Math.sin(T * 1.3) * 5, k: 350 / alt }
    const lugar: Lugar = { x: mix(X, casa.x, sobe), y: mix(Y, casa.y, sobe), k: mix(k, casa.k, sobe) }
    const pt = PONTOS.map(([u, v]): Pt => [lugar.x + (u * r.w - r.pe) * lugar.k, lugar.y + (v * r.h - r.base) * lugar.k])
    g.save()
    g.lineCap = 'round'
    for (const [a, b] of LINHAS) {
      g.beginPath()
      g.moveTo(pt[a][0], pt[a][1])
      g.lineTo(pt[b][0], pt[b][1])
      g.strokeStyle = 'rgba(27,31,75,0.45)'; g.lineWidth = 5; g.stroke()
      g.strokeStyle = 'rgba(205,224,255,0.95)'; g.lineWidth = 2.5; g.stroke()
    }
    pt.forEach(([x, y], i) => {
      const t = 11 + rnd(i) * 5 + Math.sin(T * (2.4 + rnd(i + 2) * 2) + i) * 2.5
      g.fillStyle = ceu
      estrela(g, x, y, t + 5)
      g.shadowColor = '#FFE9A8'
      g.shadowBlur = 16
      g.fillStyle = '#FFF1C2'
      estrela(g, x, y, t)
      g.shadowBlur = 0
    })
    g.restore()
  }, [r, frame, campos])

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: CEU.x, top: CEU.y, width: CEU.w, height: CEU.h, transform: `translateY(${abalo(tc, 7)}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: ceu }}>
          <svg width={CEU.w} height={CEU.h} style={{ position: 'absolute', inset: 0 }}>
            {Array.from({ length: 96 }, (_, i) => {
              const p = i % 3, x = rnd(i) * (CEU.w + 120) - T * (3 + p * 7), y = rnd(i + 200) * (CEU.h + 110) - (desce * 0.6 + lim(queda) * 0.4) * (18 + p * 40)
              return <circle key={i} cx={x} cy={y} r={1.4 + p * 1.1 + rnd(i + 400)} fill={i % 7 ? '#DCE8FF' : '#FFE2A0'} opacity={(0.35 + p * 0.2) * (0.75 + 0.25 * Math.sin(T * (1.5 + rnd(i + 9) * 2.5) + i))} />
            })}
          </svg>
        </div>
        <div style={{ position: 'absolute', inset: 0, border: '4px solid #111' }} />
      </div>
      <Desenho>
        <Traco de={[90, CHAO + 4]} ate={[1830, CHAO]} q={P(0, 0.45)} s={7} />
        {[1420, 1170, 930].map((x, i) => {
          // Corpo vazio: levanta do chão de braços abertos, vira para ela e murcha quando ela passa.
          const vem = P((campos.tempoOferece ?? 0.3) + i * 0.09, 0.45, quica), vai = P(td + 0.1 + i * 0.14, 0.7, suave)
          if (vem <= 0 || vai >= 1) return null
          const vira = Math.max(-9, Math.min(9, (X - x) / 28)) + Math.sin(T * 3 + i * 2) * 1.5
          return (
            <g key={x} transform={`translate(${x} ${CHAO - 8}) rotate(${vira * (1 - vai)}) scale(${1 + vai * 0.25} ${Math.max(0.01, vem * (1 - vai * 0.94))})`} opacity={Math.min(1, vem * 2) * (1 - vai * vai)} fill="#EEF1FA" stroke={ceu} strokeWidth={7} strokeDasharray="20 13" strokeLinecap="round" strokeLinejoin="round">
              <path d={CORPO} />
              <circle cx={0} cy={-282} r={31} />
            </g>
          )
        })}
        {queda > 0 ? <ellipse cx={X + 10} cy={CHAO + 4} rx={mix(60, 190, queda)} ry={mix(4, 13, queda)} fill="#111" opacity={0.16 * queda} /> : null}
        {[-1, 1].map((l) => {
          const q = P(tc, 0.55)
          return q > 0 && q < 1 ? <path key={l} d={`M ${X + l * (130 + q * 120)} ${CHAO - 8} q ${l * 26} -48 ${l * 72} -14 M ${X + l * (120 + q * 70)} ${CHAO - 40 - q * 26} q ${l * 14} -26 ${l * 40} -20`} stroke="#111" strokeWidth={10} fill="none" strokeLinecap="round" opacity={1 - q} /> : null
        })}
      </Desenho>
      <canvas ref={ref} width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }} />
      {frase ? <Texto x={1370} y={785} tam={Math.min(112, 900 / (0.58 * frase.length))} o={texto} dy={(1 - texto) * 110}>{frase}</Texto> : null}
    </Pagina>
  )
}
