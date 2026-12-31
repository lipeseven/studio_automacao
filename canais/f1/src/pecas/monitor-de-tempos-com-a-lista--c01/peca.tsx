import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Monitor de tempos com a lista certa',
  descricao: 'Foto real de um monitor com o conteúdo da tela trocado por duas linhas de tempos, em perspectiva. A diferença sai da segunda linha, cresce na tela e fica guardada numa etiqueta no canto.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do monitor', padrao: '' },
    proporcaoFoto: { tipo: 'numero', rotulo: 'Proporção da foto', padrao: 1.506 },
    cantoSupEsq: { tipo: 'texto', rotulo: 'Canto superior esquerdo da tela', padrao: '0.2595 0.2715' },
    cantoSupDir: { tipo: 'texto', rotulo: 'Canto superior direito da tela', padrao: '0.8345 0.0965' },
    cantoInfDir: { tipo: 'texto', rotulo: 'Canto inferior direito da tela', padrao: '0.8805 0.6745' },
    cantoInfEsq: { tipo: 'texto', rotulo: 'Canto inferior esquerdo da tela', padrao: '0.269 0.7445' },
    cabecalho: { tipo: 'texto', rotulo: 'Cabeçalho', padrao: '' },
    posicao1: { tipo: 'texto', rotulo: 'Linha 1: posição', padrao: '1' },
    nome1: { tipo: 'texto', rotulo: 'Linha 1: nome', padrao: '' },
    marca1: { tipo: 'texto', rotulo: 'Linha 1: marca', padrao: '' },
    posicao2: { tipo: 'texto', rotulo: 'Linha 2: posição', padrao: '2' },
    nome2: { tipo: 'texto', rotulo: 'Linha 2: nome', padrao: '' },
    marca2: { tipo: 'texto', rotulo: 'Linha 2: marca', padrao: '' },
    diferenca: { tipo: 'texto', rotulo: 'Linha 2: diferença', padrao: '' },
    fonteDoDado: { tipo: 'texto', rotulo: 'Rodapé (fonte do dado)', padrao: '' },
    numero: { tipo: 'texto', rotulo: 'Número gigante', padrao: '' },
    tempoLinha1: { tipo: 'numero', rotulo: 'Linha 1 acende', padrao: 0 },
    tempoLinha2: { tipo: 'numero', rotulo: 'Linha 2 acende', padrao: 0.2 },
    tempoNumero: { tipo: 'numero', rotulo: 'Número sai da linha', padrao: 0.6 },
    tempoMuda: { tipo: 'numero', rotulo: 'Número vai para o canto', padrao: 1.6 },
    etiquetaX: { tipo: 'numero', rotulo: 'Etiqueta: posição X', padrao: 0.8125 },
    etiquetaY: { tipo: 'numero', rotulo: 'Etiqueta: posição Y', padrao: 0.148 },
    tamanhoLinhas: { tipo: 'numero', rotulo: 'Tamanho das linhas', padrao: 160 },
    escurecer: { tipo: 'numero', rotulo: 'Escurecer atrás do número', padrao: 0.7 },
    reflexo: { tipo: 'numero', rotulo: 'Reflexo na tela', padrao: 0.06 },
    brilho: { tipo: 'numero', rotulo: 'Brilho das letras', padrao: 0.35 },
    corTela: { tipo: 'cor', rotulo: 'Cor da tela', padrao: '#0B0C10' },
    corCabecalho: { tipo: 'cor', rotulo: 'Cor do cabeçalho e do rodapé', padrao: '#9FC4D6' },
    corNomes: { tipo: 'cor', rotulo: 'Cor dos nomes', padrao: '#FFFFFF' },
    corMarcas: { tipo: 'cor', rotulo: 'Cor das marcas', padrao: '#7DF05F' },
    corDiferenca: { tipo: 'cor', rotulo: 'Cor da diferença', padrao: '#FFD84A' },
    corNumero: { tipo: 'cor', rotulo: 'Cor do número gigante', padrao: '#F4F1EA' },
    corEtiqueta: { tipo: 'cor', rotulo: 'Cor da etiqueta', padrao: '#E6E3DC' },
    corTextoEtiqueta: { tipo: 'cor', rotulo: 'Cor do número na etiqueta', padrao: '#17191C' },
    corFilete: { tipo: 'cor', rotulo: 'Cor do filete da etiqueta', padrao: '#C8102E' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.36 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.46 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.95 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.32 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: 0.8 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: 0.39 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const DADO = "Bahnschrift, 'Arial Narrow', Arial, sans-serif"
// Tamanho do painel antes da perspectiva (perto do tamanho final, para a letra sair nítida).
const W = 1600
const H = 900
const LINHA1 = 450
const LINHA2 = 666
const DIREITA = 1530

type P = [number, number]
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

// Perspectiva que leva o quadrado unitário aos 4 cantos (sup. esq., sup. dir., inf. dir., inf. esq.).
function perspectiva([p0, p1, p2, p3]: P[]) {
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], sx = p0[0] - p1[0] + p2[0] - p3[0]
  const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], sy = p0[1] - p1[1] + p2[1] - p3[1]
  const den = dx1 * dy2 - dx2 * dy1 || 1
  const g = (sx * dy2 - dx2 * sy) / den
  const h = (dx1 * sy - sx * dy1) / den
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + h * p3[0], c = p0[0]
  const d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + h * p3[1], f = p0[1]
  return {
    css: `matrix3d(${[a / W, d / W, 0, g / W, b / H, e / H, 0, h / H, 0, 0, 1, 0, c, f, 0, 1].map((n) => n.toFixed(10)).join(',')})`,
    ponto: (x: number, y: number): P => {
      const u = x / W, v = y / H, w = g * u + h * v + 1
      return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]
    },
  }
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const c: any = { ...Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao])), ...campos }
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const dado = identidade.fontes?.dado
  const letra: React.CSSProperties = { fontFamily: dado?.familia ?? DADO, fontWeight: dado?.peso ?? 700, fontStretch: dado?.largura ?? '75%', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', lineHeight: 1.25 }

  // Mesma conta do object-fit: cover com zoom, para o painel andar colado à foto.
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.46, focoY: 0.32 })
  const [fx, fy] = origem.split(' ').map((s) => parseFloat(s) / 100)
  const prop = Number(c.proporcaoFoto) || 1.5
  const larg = Math.max(width, height * prop)
  const alt = larg / prop
  const naTela = (s: string): P => {
    const [u, v] = String(s).trim().split(/[\s;]+/).map(Number)
    const x = u * larg + (width - larg) * fx
    const y = v * alt + (height - alt) * fy
    return [width * fx + (x - width * fx) * z, height * fy + (y - height * fy) * z]
  }
  const tela = perspectiva([naTela(c.cantoSupEsq), naTela(c.cantoSupDir), naTela(c.cantoInfDir), naTela(c.cantoInfEsq)])

  // Número: linha 2 -> centro -> etiqueta.
  const cresce = p(c.tempoNumero, 0.6, Easing.inOut(Easing.cubic))
  const surge = p(c.tempoNumero, 0.15)
  const muda = p(c.tempoMuda, 0.85, Easing.inOut(Easing.cubic))
  const corpoLinha = Number(c.tamanhoLinhas) || 160
  const corpoDif = corpoLinha * 0.78
  const corpo = Math.min(460, 1560 / (0.52 * Math.max(3, String(c.numero ?? '').length)))
  const meioDif = DIREITA - (String(c.diferenca ?? '').length * 0.42 * corpoDif) / 2
  const nasce = tela.ponto(meioDif, LINHA2)
  const aoLado = tela.ponto(meioDif + 100, LINHA2)
  const angulo = (Math.atan2(aoLado[1] - nasce[1], aoLado[0] - nasce[0]) * 180) / Math.PI
  const x = lerp(lerp(nasce[0], width / 2, cresce), width * c.etiquetaX, muda)
  const y = lerp(lerp(nasce[1], height / 2, cresce), height * c.etiquetaY, muda)
  const escala = lerp(lerp((corpoDif / corpo) * 0.95, 1, cresce), 0.27, muda)
  const giro = angulo * (1 - cresce)

  const luz = (cor: string) => (c.brilho > 0 ? `0 0 ${Math.round(26 * c.brilho)}px color-mix(in srgb, ${cor} ${Math.min(100, 100 * c.brilho)}%, transparent)` : undefined)
  const texto = (cor: string, tam: number, yMeio: number, lado: React.CSSProperties): React.CSSProperties => ({ ...letra, position: 'absolute', top: yMeio, transform: 'translateY(-50%)', fontSize: tam, color: cor, textShadow: luz(cor), ...lado })
  const linhas = [
    { yMeio: LINHA1, k: p(c.tempoLinha1, 0.3), pos: c.posicao1, nome: c.nome1, marca: c.marca1, dif: '' },
    { yMeio: LINHA2, k: p(c.tempoLinha2, 0.3), pos: c.posicao2, nome: c.nome2, marca: c.marca2, dif: c.diferenca },
  ]
  const sublinha = p(c.tempoMuda + 0.75, 0.6, Easing.inOut(Easing.cubic)) // a linha de onde o número saiu fica marcada
  const passo = f / Math.max(1, quadros - 1)

  return (
    <AbsoluteFill style={{ background: '#0c0d0f', overflow: 'hidden' }}>
      {c.imagem ? (
        <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        </div>
      ) : null}

      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: tela.css, background: c.corTela }}>
        <div style={texto(c.corCabecalho, 62, 198, { left: 70 })}>{c.cabecalho}</div>
        {linhas.map((l, i) => (
          <div key={i} style={{ position: 'absolute', inset: 0, opacity: l.k }}>
            <div style={{ position: 'absolute', left: 70, right: W - DIREITA, top: l.yMeio - 108, height: 2, background: c.corCabecalho, opacity: 0.28 }} />
            <div style={texto(c.corCabecalho, corpoLinha, l.yMeio, { left: 70 })}>{l.pos}</div>
            <div style={texto(c.corNomes, corpoLinha, l.yMeio, { left: 190 })}>{l.nome}</div>
            <div style={texto(c.corMarcas, corpoLinha, l.yMeio, { right: W - 1140 })}>{l.marca}</div>
            {l.dif ? <div style={texto(c.corDiferenca, corpoDif, l.yMeio, { right: W - DIREITA })}>{l.dif}</div> : null}
          </div>
        ))}
        {c.diferenca ? <div style={{ position: 'absolute', left: 1190, width: (DIREITA - 1190) * sublinha, top: LINHA2 + 72, height: 8, background: c.corDiferenca }} /> : null}
        <div style={texto(c.corCabecalho, 42, 815, { left: 70 })}>{c.fonteDoDado}</div>
        {/* reflexo da sala e borda escura: assentam o painel na foto */}
        <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 46px rgba(0,0,0,.75)', background: `linear-gradient(112deg, transparent ${8 + passo * 10}%, rgba(255,255,255,${c.reflexo}) ${26 + passo * 10}%, rgba(255,255,255,${c.reflexo * 0.45}) ${44 + passo * 10}%, transparent ${62 + passo * 10}%)` }} />
      </div>

      <AbsoluteFill style={{ background: '#0c0d0f', opacity: c.escurecer * cresce * (1 - muda) }} />

      {c.numero ? (
        <div style={{ position: 'absolute', left: x, top: y, opacity: surge, transform: `translate(-50%, -50%) rotate(${giro}deg) scale(${escala})` }}>
          <div style={{ position: 'relative', padding: '10px 70px', fontSize: corpo, lineHeight: 1.18, whiteSpace: 'nowrap' }}>
            <div style={{ position: 'absolute', inset: 0, background: c.corEtiqueta, opacity: muda, boxShadow: '0 40px 90px rgba(0,0,0,.5)' }} />
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26, background: c.corFilete, opacity: muda }} />
            <span style={{ position: 'relative', color: muda > 0 ? `color-mix(in srgb, ${c.corTextoEtiqueta} ${muda * 100}%, ${c.corNumero})` : `color-mix(in srgb, ${c.corNumero} ${cresce * 100}%, ${c.corDiferenca})` }}>{c.numero}</span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
