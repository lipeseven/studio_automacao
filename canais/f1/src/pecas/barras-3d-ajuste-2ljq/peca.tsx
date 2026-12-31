import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'

const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const M = (rotulo: string) => ({ tipo: 'modelo' as const, rotulo, padrao: '' })
const I = (rotulo: string) => ({ tipo: 'imagem' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Barras com o carro 3D na ponta',
  descricao: 'Gráfico de quatro barras em que cada carro 3D sai do eixo pela lateral e para no valor dele, puxando a barra. Para comparar pontos, vitórias ou outra contagem entre equipes.',
  motor: 'remotion',
  campos: {
    titulo: T('Título'),
    modelo1: M('Primeiro carro'), modelo2: M('Segundo carro'), modelo3: M('Terceiro carro'), modelo4: M('Quarto carro'),
    imagem1: I('Primeiro: foto de fundo branco, sem modelo'), imagem2: I('Segundo: foto de fundo branco, sem modelo'), imagem3: I('Terceiro: foto de fundo branco, sem modelo'), imagem4: I('Quarto: foto de fundo branco, sem modelo'),
    nome1: T('Primeiro nome'), nome2: T('Segundo nome'), nome3: T('Terceiro nome'), nome4: T('Quarto nome'),
    valor1: N('Primeiro valor', 0), valor2: N('Segundo valor', 0), valor3: N('Terceiro valor', 0), valor4: N('Quarto valor', 0),
    assunto: N('Barra em destaque (1 a 4)', 1),
    tempoLinha1: N('Primeiro entra', 1), tempoLinha2: N('Segundo entra', 3), tempoLinha3: N('Terceiro entra', 5), tempoLinha4: N('Quarto entra', 7),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// Câmera do alto e de lado, com lente longa: as quatro faixas ficam paralelas e os carros andam para a direita.
const COMPRIMENTO = 5.6
const ESCALA = 80 // pixels por unidade da cena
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
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const andamento = (q: number, em: number) => interpolate(q, [em * fps, (em + 1.2) * fps], [0, 1], { ...K, easing: Easing.bezier(0.16, 0.8, 0.3, 1) })
  const itens = [1, 2, 3, 4].map((n, i) => ({ i, nome: c[`nome${n}`] as string, valor: Number(c[`valor${n}`] ?? 0), modelo: c[`modelo${n}`] as string, imagem: c[`imagem${n}`] as string, em: Number(c[`tempoLinha${n}`] ?? 0), vivo: Number(c.assunto) === n })).filter((x) => x.nome)
  const maximo = Math.max(1, ...itens.map((x) => x.valor))
  const ponta = (valor: number) => EIXO + (valor / maximo) * MAIOR
  const zDa = (i: number, px: number) => (px - 960) / aumento(xDaFaixa(i))

  // O enquadramento é medido nas posições finais, que não mudam; quem anda é o `mexer`.
  const com3D = itens.filter((x) => x.modelo)
  const modelos = com3D.map((x) => ({ arquivo: x.modelo, x: xDaFaixa(x.i), z: zDa(x.i, ponta(x.valor)) - COMPRIMENTO / 2 }))
  const zs = modelos.map((m) => m.z)
  const xs = modelos.map((m) => m.x)
  const [z0, z1] = [Math.min(...zs) - COMPRIMENTO / 2, Math.max(...zs) + COMPRIMENTO / 2]
  const [x0, x1] = [Math.min(...xs) - 1, Math.max(...xs) + 1]
  const medida = Math.max(x1 - x0, z1 - z0, 2.5)
  const camera = {
    azimute: -90, elevacao: 50, lente: LENTE,
    aproximacao: ((medida / 2) * 1.16 * LENTE) / 18 / DISTANCIA,
    alvo: [-(x0 + x1) / 2 / (x1 - x0), 0, -(z0 + z1) / 2 / (z1 - z0)] as [number, number, number],
    desvio: [0, DESCE / 1080] as [number, number],
  }
  const mexer = (grupos: { position: { z: number } }[], q: number) => com3D.forEach((x, j) => {
    const px = EIXO + (ponta(x.valor) - EIXO) * andamento(q, x.em)
    grupos[j].position.z = zDa(x.i, px) - COMPRIMENTO / 2
  })

  const titulo = interpolate(f, [0, 0.6 * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const chega = interpolate(f, [0, quadros], [1, 1.03], K)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${chega})`, transformOrigin: '50% 55%' }}>
        <div style={{ position: 'absolute', left: 90, top: 60, fontSize: 104, lineHeight: 1.18, color: texto, whiteSpace: 'nowrap', opacity: titulo, transform: `translateX(${(1 - titulo) * -50}px)` }}>{c.titulo}</div>
        {/* Tudo o que anda nasce atrás do eixo: antes dele, nada aparece. */}
        <AbsoluteFill style={{ background: fundo, clipPath: `inset(0 0 0 ${EIXO}px)` }}>
          {itens.map((x) => {
            const k = andamento(f, x.em)
            const px = EIXO + (ponta(x.valor) - EIXO) * k
            const y = yDaFaixa(x.i)
            const foto = !x.modelo && x.imagem
            return (
              <React.Fragment key={x.i}>
                <div style={{ position: 'absolute', left: EIXO, top: y - 78, width: 1500, height: 156, background: texto, opacity: 0.06 * titulo }} />
                <div style={{ position: 'absolute', left: EIXO, top: y - 78, width: Math.max(0, px - EIXO - (foto ? 196 : 0)), height: 156, background: x.vivo ? destaque : apoio, opacity: x.vivo ? 1 : 0.55 }} />
                {x.modelo ? <div style={{ position: 'absolute', left: px - 440, top: y - 60, width: 430, height: 140, borderRadius: '50%', background: '#000', opacity: 0.45 * Math.min(1, k * 4), filter: 'blur(18px)' }} /> : null}
                {foto ? <Img src={staticFile(x.imagem)} style={{ position: 'absolute', left: px - 97 - 165, top: y - 165, width: 330, height: 330, objectFit: 'contain', mixBlendMode: 'multiply', opacity: Math.min(1, k * 6) }} /> : null}
              </React.Fragment>
            )
          })}
          {modelos.length ? <Cena3D modelos={modelos} camera={camera} luz="claro" semChao mexer={mexer} /> : null}
        </AbsoluteFill>
        <div style={{ position: 'absolute', left: EIXO - 6, top: yDaFaixa(0) - 100, width: 6, height: (yDaFaixa(3) - yDaFaixa(0) + 200) * titulo, background: texto }} />
        {itens.map((x) => {
          const k = andamento(f, x.em)
          const luz = Math.min(1, k * 5)
          return (
            <React.Fragment key={x.i}>
              <div style={{ ...dado, position: 'absolute', left: 60, width: EIXO - 90, top: yDaFaixa(x.i) - 36, textAlign: 'right', fontSize: 60, color: x.vivo ? destaque : texto, opacity: 0.35 + 0.65 * luz }}>{x.nome}</div>
              <div style={{ position: 'absolute', left: EIXO + (ponta(x.valor) - EIXO) * k + 34, top: yDaFaixa(x.i) - 86, fontSize: 148, lineHeight: 1.16, color: x.vivo ? destaque : texto, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', opacity: luz }}>{Math.round(x.valor * k)}</div>
            </React.Fragment>
          )
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
