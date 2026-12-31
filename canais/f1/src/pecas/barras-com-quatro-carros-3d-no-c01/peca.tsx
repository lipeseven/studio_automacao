import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'

const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const M = (rotulo: string) => ({ tipo: 'modelo' as const, rotulo, padrao: '' })
const B = (rotulo: string) => ({ tipo: 'booleano' as const, rotulo, padrao: false })
const C = (rotulo: string) => ({ tipo: 'cor' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Barras com quatro carros 3D no mesmo padrão',
  descricao: 'Gráfico de até quatro barras em que cada carro 3D sai do eixo, de lado, e para no valor dele, puxando a barra. Todos no mesmo ângulo, luz e tamanho na tela. Para comparar pontos, vitórias ou outra contagem entre equipes.',
  motor: 'remotion',
  campos: {
    titulo: T('Título'),
    tamanhoTitulo: N('Tamanho do título', 104),
    nome1: T('Primeiro nome'), valor1: N('Primeiro valor', 0), modelo1: M('Primeiro carro'), virar1: B('Virar o primeiro'), tamanho1: N('Tamanho do primeiro (%)', 100), tempoLinha1: N('Primeiro entra', 1),
    nome2: T('Segundo nome'), valor2: N('Segundo valor', 0), modelo2: M('Segundo carro'), virar2: B('Virar o segundo'), tamanho2: N('Tamanho do segundo (%)', 100), tempoLinha2: N('Segundo entra', 3),
    nome3: T('Terceiro nome'), valor3: N('Terceiro valor', 0), modelo3: M('Terceiro carro'), virar3: B('Virar o terceiro'), tamanho3: N('Tamanho do terceiro (%)', 100), tempoLinha3: N('Terceiro entra', 5),
    nome4: T('Quarto nome'), valor4: N('Quarto valor', 0), modelo4: M('Quarto carro'), virar4: B('Virar o quarto'), tamanho4: N('Tamanho do quarto (%)', 100), tempoLinha4: N('Quarto entra', 7),
    assunto: N('Barra em destaque (1 a 4)', 1),
    duracaoCorrida: N('Duração da corrida (s)', 1.2),
    avanco: N('Avanço do conjunto', 1.03),
    corFundo: C('Cor do fundo'), corTexto: C('Cor do texto'), corDestaque: C('Cor do destaque'), corBarras: C('Cor das outras barras'),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// Câmera do alto e de lado, com lente longa: as quatro faixas ficam paralelas e os carros andam para a direita.
const COMPRIMENTO = 5.6
const ESCALA = 80 // pixels por unidade da cena, no meio do conjunto
const LENTE = 200
const FOCAL = (LENTE / 36) * 1920
const DISTANCIA = FOCAL / ESCALA
const ELEVACAO = (50 * Math.PI) / 180
const FAIXA = 3.35 // distância entre as faixas, no chão
const DESCE = 70 // px que o conjunto desce para dar lugar ao título
const EIXO = 340 // px onde as barras começam
const MAIOR = 1190 // px da barra maior

const xDaFaixa = (i: number) => (1.5 - i) * FAIXA
const aumento = (x: number) => FOCAL / (DISTANCIA + x * Math.cos(ELEVACAO))
const yDaFaixa = (i: number) => 540 + DESCE - xDaFaixa(i) * Math.sin(ELEVACAO) * aumento(xDaFaixa(i))

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = identidade.paleta
  const fundo = c.corFundo || p.fundo
  const texto = c.corTexto || p.texto
  const destaque = c.corDestaque || p.destaque
  const barras = c.corBarras || p.apoio
  const gigante: React.CSSProperties = { fontFamily: identidade.fontes?.titulo?.familia ?? "Impact, 'Arial Black', sans-serif", whiteSpace: 'nowrap' }
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? "Bahnschrift, 'Arial Narrow', Arial, sans-serif", fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const corrida = Math.max(0.1, Number(c.duracaoCorrida ?? 1.2))
  const andamento = (q: number, em: number) => interpolate(q, [em * fps, (em + corrida) * fps], [0, 1], { ...K, easing: Easing.bezier(0.16, 0.8, 0.3, 1) })

  const itens = [1, 2, 3, 4].map((n, i) => ({
    i,
    nome: c[`nome${n}`] as string,
    valor: Number(c[`valor${n}`] ?? 0),
    modelo: c[`modelo${n}`] as string,
    virar: !!c[`virar${n}`],
    em: Number(c[`tempoLinha${n}`] ?? 0),
    vivo: Number(c.assunto) === n,
    // A faixa de baixo está mais perto da câmera: o comprimento desconta isso, e todos medem o mesmo em pixels.
    comprimento: ((COMPRIMENTO * ESCALA) / aumento(xDaFaixa(i))) * (Math.max(10, Number(c[`tamanho${n}`] ?? 100)) / 100),
  })).filter((x) => x.nome)
  const maximo = Math.max(1, ...itens.map((x) => x.valor))
  const ponta = (valor: number) => EIXO + (valor / maximo) * MAIOR
  const zDa = (i: number, px: number) => (px - 960) / aumento(xDaFaixa(i))

  // O enquadramento é medido nas posições finais, que não mudam; quem anda é o `mexer`.
  const com3D = itens.filter((x) => x.modelo)
  const modelos = com3D.map((x) => ({ arquivo: x.modelo, virar: x.virar, tamanho: x.comprimento, x: xDaFaixa(x.i), z: zDa(x.i, ponta(x.valor)) - x.comprimento / 2 }))
  const z0 = Math.min(...modelos.map((m) => m.z - m.tamanho / 2))
  const z1 = Math.max(...modelos.map((m) => m.z + m.tamanho / 2))
  const x0 = Math.min(...modelos.map((m) => m.x)) - 1
  const x1 = Math.max(...modelos.map((m) => m.x)) + 1
  const medida = Math.max(x1 - x0, z1 - z0, 2.5)
  const camera = {
    azimute: -90, elevacao: 50, lente: LENTE,
    aproximacao: ((medida / 2) * 1.16 * LENTE) / 18 / DISTANCIA,
    alvo: [-(x0 + x1) / 2 / (x1 - x0), 0, -(z0 + z1) / 2 / (z1 - z0)] as [number, number, number],
    desvio: [0, DESCE / 1080] as [number, number],
  }
  const mexer = (grupos: { position: { z: number } }[], q: number) => com3D.forEach((x, j) => {
    const px = EIXO + (ponta(x.valor) - EIXO) * andamento(q, x.em)
    grupos[j].position.z = zDa(x.i, px) - x.comprimento / 2
  })

  const entrada = interpolate(f, [0, 0.6 * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const chega = interpolate(f, [0, quadros], [1, Number(c.avanco ?? 1.03)], K)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${chega})`, transformOrigin: '50% 55%' }}>
        {/* Tudo o que anda nasce atrás do eixo: antes dele, nada aparece. Sem fundo, para não cobrir o título. */}
        <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${EIXO}px)` }}>
          {itens.map((x) => {
            const k = andamento(f, x.em)
            const px = EIXO + (ponta(x.valor) - EIXO) * k
            const y = yDaFaixa(x.i)
            const largo = x.comprimento * aumento(xDaFaixa(x.i)) // px do carro na tela
            return (
              <React.Fragment key={x.i}>
                <div style={{ position: 'absolute', left: EIXO, top: y - 78, width: 1500, height: 156, background: texto, opacity: 0.06 * entrada }} />
                <div style={{ position: 'absolute', left: EIXO, top: y - 78, width: Math.max(0, px - EIXO), height: 156, background: x.vivo ? destaque : barras, opacity: x.vivo ? 1 : 0.55 }} />
                {x.modelo ? <div style={{ position: 'absolute', left: px - largo + 8, top: y - 60, width: largo - 18, height: 140, borderRadius: '50%', background: '#000', opacity: 0.45 * Math.min(1, k * 4), filter: 'blur(18px)' }} /> : null}
              </React.Fragment>
            )
          })}
          {modelos.length ? <Cena3D modelos={modelos} camera={camera} luz="claro" semChao mexer={mexer} /> : null}
        </AbsoluteFill>
        <div style={{ position: 'absolute', left: EIXO - 6, top: yDaFaixa(0) - 100, width: 6, height: (yDaFaixa(3) - yDaFaixa(0) + 200) * entrada, background: texto }} />
        {itens.map((x) => {
          const k = andamento(f, x.em)
          const luz = Math.min(1, k * 5)
          return (
            <React.Fragment key={x.i}>
              <div style={{ ...dado, position: 'absolute', left: 60, width: EIXO - 90, top: yDaFaixa(x.i) - 36, textAlign: 'right', fontSize: 60, color: x.vivo ? destaque : texto, opacity: 0.35 + 0.65 * luz }}>{x.nome}</div>
              <div style={{ ...gigante, position: 'absolute', left: EIXO + (ponta(x.valor) - EIXO) * k + 34, top: yDaFaixa(x.i) - 89, fontSize: 148, lineHeight: 1.2, color: x.vivo ? destaque : texto, fontVariantNumeric: 'tabular-nums', opacity: luz }}>{Math.round(x.valor * k)}</div>
            </React.Fragment>
          )
        })}
      </AbsoluteFill>
      {/* O título fica na frente de tudo e fora do avanço do conjunto. */}
      {c.titulo ? <div style={{ ...gigante, position: 'absolute', left: 90, top: 60, fontSize: Number(c.tamanhoTitulo ?? 104), lineHeight: 1.2, color: texto, opacity: entrada, transform: `translateX(${(1 - entrada) * -30}px)` }}>{c.titulo}</div> : null}
    </AbsoluteFill>
  )
}
