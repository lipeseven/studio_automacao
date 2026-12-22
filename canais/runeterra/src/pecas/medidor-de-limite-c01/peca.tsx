import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Medidor de limite',
  descricao: 'Arte em tela cheia com um medidor de pressão desenhado à mão em volta de um ponto dela: o ponteiro da força dispara e bate no traço vermelho do limite. Uma foto da cena anterior viaja até a arte e fica como lembrança; no fim, um nome entra pela borda com seta à mão até o personagem.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte em tela cheia', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.3 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    tempoArte: { tipo: 'numero', rotulo: 'Arte sobe em (s)', padrao: 0 },

    palavraForca: { tipo: 'texto', rotulo: 'Palavra da força', padrao: 'progresso' },
    palavraLimite: { tipo: 'texto', rotulo: 'Palavra do limite', padrao: 'limites' },
    tempoMedidor: { tipo: 'numero', rotulo: 'Medidor é desenhado em (s)', padrao: 1.7 },
    tempoForca: { tipo: 'numero', rotulo: 'Ponteiro dispara em (s)', padrao: 2.78 },
    tempoLimite: { tipo: 'numero', rotulo: 'Ponteiro bate no limite em (s)', padrao: 3.84 },
    medidorX: { tipo: 'numero', rotulo: 'Centro X do medidor na arte (0 a 1)', padrao: 0.3 },
    medidorY: { tipo: 'numero', rotulo: 'Centro Y do medidor na arte (0 a 1)', padrao: 0.314 },
    raio: { tipo: 'numero', rotulo: 'Raio do medidor (px)', padrao: 290 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho das palavras (px)', padrao: 100 },
    corTraco: { tipo: 'cor', rotulo: 'Cor do traço à mão', padrao: '#FFFFFF' },
    corForca: { tipo: 'cor', rotulo: 'Cor da força', padrao: '#5CF2A0' },
    corLimite: { tipo: 'cor', rotulo: 'Cor do limite', padrao: '#D7262E' },

    foto: { tipo: 'imagem', rotulo: 'Foto da lembrança', padrao: '' },
    legendaFoto: { tipo: 'texto', rotulo: 'Legenda da foto ao começar', padrao: '' },
    legendaDepois: { tipo: 'texto', rotulo: 'Legenda da foto depois da viagem', padrao: 'a lição' },
    tempoFoto: { tipo: 'numero', rotulo: 'Foto viaja em (s)', padrao: 0.5 },
    tempoLembranca: { tipo: 'numero', rotulo: 'Lembrança se liga ao personagem em (s)', padrao: 5.04 },
    fotoX: { tipo: 'numero', rotulo: 'Pouso da foto na arte, X (0 a 1)', padrao: 0.148 },
    fotoY: { tipo: 'numero', rotulo: 'Pouso da foto na arte, Y (0 a 1)', padrao: 0.755 },
    escalaFoto: { tipo: 'numero', rotulo: 'Tamanho da foto pousada (1 = original)', padrao: 0.46 },
    zoomDe2: { tipo: 'numero', rotulo: 'Foto da lembrança: zoom inicial', padrao: 1.04 },
    zoomAte2: { tipo: 'numero', rotulo: 'Foto da lembrança: zoom final', padrao: 1.08 },
    focoX2: { tipo: 'numero', rotulo: 'Foto da lembrança: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Foto da lembrança: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Foto da lembrança: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Foto da lembrança: foco Y no fim', padrao: -1 },

    nome: { tipo: 'texto', rotulo: 'Nome que entra no fim', padrao: 'Heimerdinger' },
    tempoAtencao: { tipo: 'numero', rotulo: 'Óculos acendem em (s)', padrao: 5.96 },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 7.04 },

    titulo: { tipo: 'texto', rotulo: 'Título do capítulo (página do começo)', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    fotoFundo: { tipo: 'imagem', rotulo: 'Foto da página que é coberta', padrao: '' },
    legendaFundo: { tipo: 'texto', rotulo: 'Legenda da foto que é coberta', padrao: '' },
    zoomDe1: { tipo: 'numero', rotulo: 'Foto coberta: zoom inicial', padrao: 1.04 },
    zoomAte1: { tipo: 'numero', rotulo: 'Foto coberta: zoom final', padrao: 1.04 },
    focoX1: { tipo: 'numero', rotulo: 'Foto coberta: foco X', padrao: 0.5 },
    focoY1: { tipo: 'numero', rotulo: 'Foto coberta: foco Y', padrao: 0.4 },
    focoXAte1: { tipo: 'numero', rotulo: 'Foto coberta: foco X no fim', padrao: -1 },
    focoYAte1: { tipo: 'numero', rotulo: 'Foto coberta: foco Y no fim', padrao: -1 },
  },
}

type Campos = Record<string, unknown>
type P = [number, number]

// Proporção da arte do laboratório (1215x717): prende medidor, óculos e foto a pontos dela.
const PROPORCAO = 1215 / 717
const RAD = Math.PI / 180
// Ângulos do medidor em graus, no sentido horário a partir da direita.
const INICIO = 150
const FIM = 390
const LIMITE = 325
// Molduras iguais às da cena anterior (fotos-evidencia).
const FOTO_W = 860
const FOTO_H = 500
const PAD = 16
const LEGENDA = 48
const FAIXA = Math.round(LEGENDA * 1.7)

const forte = Easing.bezier(0.16, 1, 0.3, 1)
const viagem = Easing.bezier(0.45, 0, 0.12, 1)
const mistura = (a: number, b: number, t: number) => a + (b - a) * t

// Pedaço inicial (0 a 1) de uma linha de pontos.
function trecho(pontos: P[], ate: number) {
  const total = Math.max(0, Math.min(1, ate)) * (pontos.length - 1)
  const n = Math.floor(total)
  const lista = pontos.slice(0, n + 1)
  if (n < pontos.length - 1) {
    const [a, b] = [pontos[n], pontos[n + 1]]
    lista.push([mistura(a[0], b[0], total - n), mistura(a[1], b[1], total - n)])
  }
  return lista.map((p, i) => `${i ? 'L' : 'M'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ')
}

// Curva com tremor de mão (fixo, não muda entre quadros).
function curvaMao(a: P, c: P, b: P, semente: number, tremor = 3): P[] {
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40
    const u = 1 - t
    return [
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0] + Math.sin(t * 17 + semente) * tremor,
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1] + Math.sin(t * 13 + semente * 2.3) * tremor,
    ] as P
  })
}

function arcoMao(cx: number, cy: number, r: number, de: number, ate: number, semente: number, tremor = 4): P[] {
  return Array.from({ length: 91 }, (_, i) => {
    const a = mistura(de, ate, i / 90) * RAD
    const rr = r + Math.sin(a * 3 + semente) * tremor + Math.sin(a * 7.3 + semente * 1.7) * tremor * 0.5
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as P
  })
}

// Traço à mão com contorno, para ler sobre a arte.
function Traco({ pontos, ate, cor, esp, contorno = '#000' }: { pontos: P[]; ate: number; cor: string; esp: number; contorno?: string }) {
  if (ate <= 0) return null
  const d = trecho(pontos, ate)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={contorno} strokeWidth={esp + 8} />
      <path d={d} stroke={cor} strokeWidth={esp} />
    </g>
  )
}

// Texto com contorno em camadas: os contornos ficam atrás e o preenchimento por cima, sem comer a letra.
function Contornado({ texto, cor, contornos }: { texto: string; cor: string; contornos: [number, string][] }) {
  return (
    <>
      {contornos.map(([esp, c]) => (
        <div key={c} style={{ position: 'absolute', left: 0, top: 0, color: c, WebkitTextStroke: `${esp}px ${c}`, strokeLinejoin: 'round' }}>{texto}</div>
      ))}
      <div style={{ position: 'relative', color: cor }}>{texto}</div>
    </>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const num = (k: string) => (typeof campos[k] === 'number' ? (campos[k] as number) : ((meta.campos[k]?.padrao as number) ?? 0))
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : ((meta.campos[k]?.padrao as string) ?? ''))
  const lin = (ini: number, dur: number) => interpolate(T, [ini, ini + Math.max(0.01, dur)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const corTraco = txt('corTraco'), corForca = txt('corForca'), corLimite = txt('corLimite')
  const tam = num('tamanho')

  // Enquadramento de cada arte
  const camera = (n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + n] ?? meta.campos[k + n]?.padrao])) as Parameters<typeof enquadre>[0]
  const arte = enquadre(camera(''), frame, quadros, { zoomAte: 1.06, focoY: 0.2 })
  const arteFoto = enquadre(camera('2'), frame, quadros, { zoomAte: 1.08, focoY: 0.4 })
  const arteFundo = enquadre(camera('1'), frame, quadros, { zoomAte: 1.04, focoY: 0.4 })

  // Ponto da arte (0 a 1) → lugar na camada da arte → lugar na tela
  const [fx, fy] = arte.origem.split(' ').map((v) => parseFloat(v) / 100)
  const artW = Math.max(1920, 1080 * PROPORCAO)
  const artH = artW / PROPORCAO
  const naArte = (u: number, v: number): P => [(1920 - artW) * fx + u * artW, (1080 - artH) * fy + v * artH]
  const naTela = ([x, y]: P): P => [fx * 1920 + (x - fx * 1920) * arte.z, fy * 1080 + (y - fy * 1080) * arte.z]

  const tArte = num('tempoArte'), tMed = num('tempoMedidor'), tForca = num('tempoForca'), tLim = num('tempoLimite')
  const tLemb = num('tempoLembranca'), tAt = num('tempoAtencao'), tNome = num('tempoNome')
  const pArte = forte(lin(tArte, 0.35))

  // Medidor
  const [mx, my] = naArte(num('medidorX'), num('medidorY'))
  const R = num('raio')
  const polar = (a: number, r: number): P => [mx + Math.cos(a * RAD) * r, my + Math.sin(a * RAD) * r]
  const pMed = Easing.inOut(Easing.quad)(lin(tMed, 0.75))
  const pAgulha = forte(lin(tMed + 0.55, 0.3))
  const pForca = Math.pow(lin(tForca, tLim - tForca), 1.6)
  const depois = Math.max(0, T - tLim)
  const recuo = 7 * Math.exp(-5 * depois) * Math.abs(Math.sin(14 * depois)) + 0.5 * (1 - Math.exp(-2 * depois)) * (1 + Math.sin(6 * depois))
  const antecipa = 5 * Math.sin(Math.PI * lin(tForca - 0.2, 0.2))
  const angulo = mistura(INICIO + 9, LIMITE - 2, pForca) - recuo - antecipa
  const pRisco = lin(tLim - 0.16, 0.16)
  const pZona = forte(lin(tLim, 0.45))
  // Energia do frasco: cresce com o ponteiro, estoura na batida e é contida pelo limite
  const pulso = Math.sin(Math.PI * lin(tAt, 0.8))
  const energia = Math.min(1, pForca * (depois > 0 ? 0.35 + 0.65 * Math.exp(-2.2 * depois) : 1) + 0.35 * pulso)

  // Foto da lembrança: sai do lugar da cena anterior e pousa num ponto da arte
  const pFoto = viagem(lin(num('tempoFoto'), 0.8))
  const [px, py] = naTela(naArte(num('fotoX'), num('fotoY')))
  const reage = Math.sin(Math.PI * Easing.out(Easing.quad)(lin(tLemb, 0.8)))
  const balanco = 0.7 * Math.sin(T * 1.7) * pFoto
  const cxFoto = mistura(0.62 * 1920, px, pFoto)
  const cyFoto = mistura(0.6 * 1080, py, pFoto) - 90 * Math.sin(Math.PI * pFoto) - 24 * reage
  const escFoto = mistura(1, num('escalaFoto') * arte.z, pFoto) * (1 + 0.05 * reage)
  const incFoto = mistura(5, -4, pFoto) + balanco + 3 * reage
  const faixaFoto = FAIXA + 44 * pFoto

  // Linha da lembrança até a mão, atenção em volta da cabeça e seta do nome
  const mao = naTela(naArte(0.445, 0.672))
  const saiFoto: P = [px + (FOTO_W / 2) * num('escalaFoto') * arte.z * 0.96, py + 20]
  const linhaLembranca = curvaMao(saiFoto, [(saiFoto[0] + mao[0]) / 2 + 30, Math.max(saiFoto[1], mao[1]) + 110], mao, 2.1)
  const cabeca = naTela(naArte(0.774, 0.23))
  const pNome = forte(lin(tNome, 0.28))
  const alvo: P = [cabeca[0] + 196, cabeca[1] + 80]
  const seta = curvaMao([1745, 890], [1915, 590], alvo, 4.4, 4)
  const pSeta = Easing.out(Easing.cubic)(lin(tNome + 0.22, 0.38))
  const pPonta = forte(lin(tNome + 0.56, 0.16))

  const palavra: React.CSSProperties = { position: 'absolute', left: 0, top: 0, fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap', willChange: 'transform' }

  const cartao = (src: string, enq: { z: number; origem: string }, faixa: number, legenda: React.ReactNode) => (
    <>
      <div style={{ position: 'absolute', inset: 0, background: fundo, borderRadius: 8, boxShadow: '0 14px 34px rgba(0,0,0,0.22)' }} />
      <div style={{ position: 'absolute', left: PAD, top: PAD, width: FOTO_W, height: FOTO_H, overflow: 'hidden', background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: enq.origem, transform: `scale(${enq.z})`, transformOrigin: enq.origem }} />
      </div>
      <div style={{ position: 'absolute', left: PAD, top: PAD, width: FOTO_W, height: FOTO_H, border: `2px solid ${cor}` }} />
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: PAD + FOTO_H, height: faixa }}>{legenda}</div>
      <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 8 }} />
    </>
  )
  const linhaLegenda = (t: string, tamanho: number, opacidade: number) => (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: tamanho, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: opacidade }}>{t}</div>
  )

  const altFundo = FOTO_H + PAD + FAIXA
  const larg = FOTO_W + PAD * 2
  const altFoto = FOTO_H + PAD + faixaFoto
  const pPalF = forte(lin(tForca, 0.26))
  const pPalL = forte(lin(tLim, 0.26))
  const lugarForca = naTela([mx, my + R * 0.95])
  const lugarLimite = naTela(polar(LIMITE, R + 50))

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {/* Página da cena anterior, coberta pela arte que sobe */}
      {pArte < 1 ? (
        <>
          {txt('fotoFundo') ? (
            <div style={{ position: 'absolute', left: 0.38 * 1920 - larg / 2, top: 0.56 * 1080 - altFundo / 2, width: larg, height: altFundo, transform: 'rotate(-4deg)' }}>
              {cartao(txt('fotoFundo'), arteFundo, FAIXA, linhaLegenda(txt('legendaFundo'), LEGENDA, 1))}
            </div>
          ) : null}
          {txt('titulo') ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{txt('titulo')}</div> : null}
          {txt('esfera') ? <Img src={staticFile(txt('esfera'))} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
        </>
      ) : null}

      {/* Arte e tudo o que está preso a ela */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transform: `translateY(${(1 - pArte) * 1080}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${arte.z})`, transformOrigin: arte.origem }}>
          {txt('imagem') ? <Img src={staticFile(txt('imagem'))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: arte.origem }} /> : null}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <defs>
              <radialGradient id="medidor-brilho">
                <stop offset="0%" stopColor={corForca} stopOpacity={0.95} />
                <stop offset="45%" stopColor={corForca} stopOpacity={0.4} />
                <stop offset="100%" stopColor={corForca} stopOpacity={0} />
              </radialGradient>
            </defs>

            {/* O frasco e os óculos respondem à fala */}
            <g style={{ mixBlendMode: 'screen' }}>
              <circle cx={mx} cy={my} r={R * (0.8 + 0.5 * energia)} fill="url(#medidor-brilho)" opacity={energia * 0.75} />
              {[[0.724, 0.237], [0.77, 0.243]].map(([u, v]) => {
                const [x, y] = naArte(u, v)
                return <circle key={u} cx={x} cy={y} r={40 + 55 * pulso} fill="url(#medidor-brilho)" opacity={Math.min(1, pulso * 1.1)} />
              })}
            </g>
            {[200, 262, 15, 118].map((a, i) => {
              const raioEletrico = Array.from({ length: 8 }, (_, k) => {
                const lado = (k % 2 ? 1 : -1) * (k === 0 ? 0 : 5) + Math.sin(T * (7 + i) + k * 2.1 + i) * 3.5
                return polar(a + lado, R * (0.46 + 0.056 * k))
              })
              return (
                <g key={a} opacity={energia} fill="none" strokeLinejoin="round" strokeLinecap="round">
                  <path d={trecho(raioEletrico, 1)} stroke={corForca} strokeWidth={11} opacity={0.45} />
                  <path d={trecho(raioEletrico, 1)} stroke="#fff" strokeWidth={4} />
                </g>
              )
            })}

            {/* Medidor desenhado à mão */}
            {pForca > 0 ? <Traco pontos={arcoMao(mx, my, R - 24, INICIO + 3, angulo, 1.2, 2)} ate={1} cor={corForca} esp={15} /> : null}
            <Traco pontos={arcoMao(mx, my, R - 24, LIMITE + 4, FIM - 2, 1.2, 2)} ate={pZona} cor={corLimite} esp={15} />
            <Traco pontos={arcoMao(mx, my, R, INICIO - 4, FIM + 5, 0.8)} ate={pMed} cor={corTraco} esp={9} />
            {Array.from({ length: 9 }, (_, i) => {
              const a = INICIO + i * 30
              const p = forte(lin(tMed + 0.1 + i * 0.075, 0.2))
              const longo = i % 2 === 0 ? 50 : 32
              return <Traco key={a} pontos={curvaMao(polar(a + Math.sin(i * 5) * 1.2, R + 4), polar(a + 0.8, R - longo / 2), polar(a, R - longo), i, 1)} ate={p} cor={corTraco} esp={7} />
            })}
            <Traco pontos={curvaMao(polar(LIMITE + 1, R + 48), polar(LIMITE - 1.5, R - 10), polar(LIMITE + 0.5, R - 88), 3.3, 2)} ate={pRisco} cor={corLimite} esp={17} contorno="#fff" />
            {pAgulha > 0 ? (
              <>
                <Traco pontos={[polar(angulo + 180, 34 * pAgulha), polar(angulo + 1, R * 0.35 * pAgulha), polar(angulo, (R - 72) * pAgulha)]} ate={1} cor={corTraco} esp={12} />
                <circle cx={mx} cy={my} r={19 * pAgulha} fill={corTraco} stroke="#000" strokeWidth={5} />
              </>
            ) : null}
          </svg>
        </div>
      </div>

      {/* Traços que ligam elementos da tela a pontos da arte */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <Traco pontos={linhaLembranca} ate={Easing.inOut(Easing.quad)(lin(tLemb + 0.05, 0.6))} cor={corTraco} esp={8} />
        {[198, 220, 242].map((a, i) => {
          const de: P = [cabeca[0] + Math.cos(a * RAD) * 172, cabeca[1] + Math.sin(a * RAD) * 172]
          const para: P = [cabeca[0] + Math.cos((a + 3) * RAD) * 218, cabeca[1] + Math.sin((a + 3) * RAD) * 218]
          return <Traco key={a} pontos={curvaMao(de, [(de[0] + para[0]) / 2 + 4, (de[1] + para[1]) / 2 - 4], para, i + 1, 1.5)} ate={forte(lin(tAt + 0.1 + i * 0.1, 0.22))} cor={corTraco} esp={9} />
        })}
        {txt('nome') ? (
          <>
            <Traco pontos={seta} ate={pSeta} cor={corTraco} esp={11} />
            {pPonta > 0 ? <Traco pontos={[[alvo[0] + 58, alvo[1] + 8], [alvo[0] + 26, alvo[1] + 1], [alvo[0] - 4, alvo[1] - 5], [alvo[0] + 6, alvo[1] + 28], [alvo[0] + 13, alvo[1] + 62]]} ate={pPonta} cor={corTraco} esp={11} /> : null}
          </>
        ) : null}
      </svg>

      {/* Foto da lembrança */}
      {txt('foto') ? (
        <div style={{ position: 'absolute', left: cxFoto - larg / 2, top: cyFoto - altFoto / 2, width: larg, height: altFoto, transform: `scale(${escFoto}) rotate(${incFoto}deg)` }}>
          {cartao(txt('foto'), arteFoto, faixaFoto, (
            <>
              {linhaLegenda(txt('legendaFoto'), LEGENDA, interpolate(pFoto, [0, 0.45], [1, 0], { extrapolateRight: 'clamp' }))}
              {linhaLegenda(txt('legendaDepois'), 94, interpolate(pFoto, [0.55, 1], [0, 1], { extrapolateLeft: 'clamp' }))}
            </>
          ))}
        </div>
      ) : null}

      {/* Palavras da lição */}
      {pPalF > 0 ? (
        <div style={{ ...palavra, fontSize: tam * 0.88, opacity: Math.min(1, pPalF * 1.5), transform: `translate(${lugarForca[0] - (1 - pPalF) * 160}px, ${lugarForca[1]}px) translate(-50%, -50%)` }}>
          <Contornado texto={txt('palavraForca')} cor="#fff" contornos={[[tam * 0.15, '#000']]} />
        </div>
      ) : null}
      {pPalL > 0 ? (
        <div style={{ ...palavra, fontSize: tam, opacity: Math.min(1, pPalL * 1.5), transform: `translate(${lugarLimite[0] + 34}px, ${lugarLimite[1] - 18 - (1 - pPalL) * 90}px) translate(0, -50%)` }}>
          <Contornado texto={txt('palavraLimite')} cor={corLimite} contornos={[[tam * 0.25, '#000'], [tam * 0.14, '#fff']]} />
        </div>
      ) : null}

      {/* Nome que chama a próxima cena */}
      {txt('nome') && pNome > 0 ? (
        <div style={{ ...palavra, left: 'auto', right: 56, top: 910, fontSize: tam * 0.96, transform: `translateX(${(1 - pNome) * 900}px)` }}>
          <Contornado texto={txt('nome')} cor="#fff" contornos={[[tam * 0.15, '#000']]} />
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
