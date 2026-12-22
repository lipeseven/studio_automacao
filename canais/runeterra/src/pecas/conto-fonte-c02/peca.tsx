import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

export const meta: MetaDaPeca = {
  nome: 'Página da fonte',
  descricao: 'Página branca com título e esfera: a arte num quadro de um lado e, do outro, a folha da obra citada (conto, quadrinho, texto oficial) com o título legível, que entra na palavra em que a obra é citada. Um círculo desenhado à mão pode marcar um ponto da arte com um rótulo (a mensageira, o portal), e uma nota escrita na folha entra na fala. Para quando o roteiro cita a fonte.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado da arte', opcoes: ['esquerda', 'direita'], padrao: 'esquerda' },
    largura: { tipo: 'numero', rotulo: 'Largura da arte (0 a 1 da página)', padrao: 0.5 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    paginaTempo: { tipo: 'numero', rotulo: 'Folha da obra entra em (s)', padrao: 0 },
    entradaPagina: { tipo: 'opcao', rotulo: 'Entrada da folha', opcoes: direcoes, padrao: 'direita' },
    inclinacaoPagina: { tipo: 'numero', rotulo: 'Inclinação da folha (graus, até 6)', padrao: -2 },
    obra: { tipo: 'texto', rotulo: 'Título da obra', padrao: '' },
    obraTempo: { tipo: 'numero', rotulo: 'Título da obra aparece em (s)', padrao: 0 },
    tipoObra: { tipo: 'texto', rotulo: 'Tipo da obra (linha pequena acima do título)', padrao: 'conto oficial' },
    nota: { tipo: 'texto', rotulo: 'Nota escrita na folha', padrao: '' },
    notaTempo: { tipo: 'numero', rotulo: 'Nota entra em (s)', padrao: 0 },
    circuloTempo: { tipo: 'numero', rotulo: 'Círculo na arte em (s; -1 = não)', padrao: -1 },
    circuloX: { tipo: 'numero', rotulo: 'Círculo: centro X na arte (0 a 1)', padrao: 0.5 },
    circuloY: { tipo: 'numero', rotulo: 'Círculo: centro Y na arte (0 a 1)', padrao: 0.4 },
    circuloRaio: { tipo: 'numero', rotulo: 'Círculo: raio (fração da largura da arte)', padrao: 0.28 },
    circuloRotulo: { tipo: 'texto', rotulo: 'Rótulo do círculo', padrao: '' },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita'; largura?: number; entradaImagem?: Dir
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number
  paginaTempo?: number; entradaPagina?: Dir; inclinacaoPagina?: number
  obra?: string; obraTempo?: number; tipoObra?: string; nota?: string; notaTempo?: number
  circuloTempo?: number; circuloX?: number; circuloY?: number; circuloRaio?: number; circuloRotulo?: string
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number) {
  const r = (1 - p) * 1300
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return ''
}
const contorno = (r: number) => {
  const s: string[] = []
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * r).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * r).toFixed(1)}px 0 #111`)
  return s.join(', ')
}
const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 91.7 + i * 47.3) * 43758.5453
  return x - Math.floor(x)
}

// Círculo à mão: volta e pouco, raio que oscila, começo e fim que não se encontram.
function circuloMao(cx: number, cy: number, rx: number, ry: number, semente: number, ate: number) {
  const voltas = 1.12
  const passos = 48
  const ini = rnd(semente, 1) * Math.PI * 2
  let d = ''
  const n = Math.max(1, Math.round(passos * Math.min(1, Math.max(0, ate))))
  for (let k = 0; k <= n; k++) {
    const t = (k / passos) * voltas
    const a = ini + t * Math.PI * 2
    const osc = 1 + Math.sin(a * 3 + semente) * 0.035 + (t - 0.5) * 0.08
    const x = cx + Math.cos(a) * rx * osc
    const y = cy + Math.sin(a) * ry * osc
    d += `${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return d
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'

  const W = X1 - X0
  const wi = Math.round(W * Math.min(0.62, Math.max(0.3, campos.largura ?? 0.5)))
  const direita = campos.lado === 'direita'
  const caixaI = { left: direita ? X1 - wi : X0, top: Y0, width: wi, height: Y1 - Y0 }
  const areaP = { left: direita ? X0 : X0 + wi + 60, width: W - wi - 60 }
  const pagW = Math.min(700, areaP.width - 20)
  const pagH = 720
  const pag = { left: areaP.left + (areaP.width - pagW) / 2, top: Y0 + 40, width: pagW, height: pagH }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  const qP = s(campos.paginaTempo)
  const pP = frame >= qP ? (campos.entradaPagina && campos.entradaPagina !== 'nenhuma' ? prog(qP, 0.26) : 1) : 0
  const deriva = interpolate(frame, [qP, Math.max(qP + 1, quadros)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const inc = Math.max(-6, Math.min(6, campos.inclinacaoPagina ?? -2))
  const pObra = campos.obra ? prog(Math.max(qP, s(campos.obraTempo)), 0.22) : 0
  const pNota = campos.nota ? prog(s(campos.notaTempo), 0.22) : 0

  const temCirc = (campos.circuloTempo ?? -1) >= 0
  const pC = temCirc ? interpolate(frame, [s(campos.circuloTempo), s(campos.circuloTempo) + Math.round(0.4 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 0
  const cx = caixaI.width * (campos.circuloX ?? 0.5)
  const cy = caixaI.height * (campos.circuloY ?? 0.4)
  const rx = caixaI.width * (campos.circuloRaio ?? 0.28)
  const ry = rx * 0.82
  const pRot = temCirc && campos.circuloRotulo ? prog(s(campos.circuloTempo) + Math.round(0.3 * fps), 0.22) : 0

  // Linhas de texto da folha, riscadas à mão (só a textura de página; o que se lê é o título e a nota).
  const linhasFolha = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 250 + i * 42
    const fim = 92 - rnd(7, i) * (i === 5 ? 40 : 14)
    return caminhoDoTraco([8, y], [fim, y + (rnd(3, i) - 0.5) * 4], 30 + i, 1)
  })

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...caixaI, transform: desloc(campos.entradaImagem, pI) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
          {temCirc && pC > 0 ? (
            <svg width={caixaI.width} height={caixaI.height} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              <path d={circuloMao(cx, cy, rx, ry, 5, pC)} fill="none" stroke={corDestaque} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
          {campos.circuloRotulo && pRot > 0 ? (
            <div style={{ position: 'absolute', left: Math.max(20, Math.min(caixaI.width - 20, cx)), top: Math.min(caixaI.height - 40, cy + ry + 54), transform: `translate(-50%, ${(1 - pRot) * 20}px)`, opacity: pRot, fontSize: 70, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(4.5) }}>
              {campos.circuloRotulo}
            </div>
          ) : null}
        </div>
      ) : null}

      {pP > 0 ? (
        <div style={{ position: 'absolute', ...pag, transform: `${desloc(campos.entradaPagina, pP)} rotate(${inc + deriva * 0.8}deg) scale(${1 + deriva * 0.02})` }}>
          <div style={{ position: 'absolute', inset: 0, background: fundo, border: `3px solid ${cor}`, borderRadius: 6, boxShadow: '0 16px 36px rgba(0,0,0,0.18)' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 36, textAlign: 'center', fontSize: 36, fontWeight: 700, color: cor, opacity: 0.6, letterSpacing: 3 }}>{campos.tipoObra}</div>
          <div style={{ position: 'absolute', left: 30, right: 30, top: 86, textAlign: 'center', fontSize: Math.min(96, (pagW - 60) / Math.max(4, (campos.obra ?? '').length * 0.58)), fontWeight: 700, color: cor, lineHeight: 1.1, opacity: pObra, transform: `translateY(${(1 - pObra) * 18}px)` }}>{campos.obra}</div>
          <svg viewBox={`0 0 100 ${pagH}`} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', opacity: 0.35 }}>
            {linhasFolha.map((d, i) => <path key={i} d={d} fill="none" stroke={cor} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
          </svg>
          {campos.nota ? (
            <div style={{ position: 'absolute', left: 30, right: 30, top: 540, textAlign: 'center', fontSize: 64, fontWeight: 700, color: cor, lineHeight: 1.15, opacity: pNota, transform: `translateY(${(1 - pNota) * 22}px) rotate(-2deg)` }}>{campos.nota}</div>
          ) : null}
        </div>
      ) : null}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
