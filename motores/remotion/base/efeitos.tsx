// Efeitos de texto e imagem dos canais que não são catálogo sequencial: digitação e embaralhamento. O começo e o fim vêm de campos com
// "tempo" no nome (presos à palavra do roteiro). A peça que os usa declara "somDoEfeito" no peca.json e o som entra sozinho.
import React from 'react'
import { useCurrentFrame, useVideoConfig } from 'remotion'

const SINAIS = 'AEHKMNRSUVXZ'
const parte = (t: number, de: number, ate: number) => Math.min(1, Math.max(0, (t - de) / Math.max(1 / 60, ate - de)))
export const useAndamento = (de: number, ate: number) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return { f, k: parte(f / fps, de, ate) }
}

// Texto já escrito com o andamento k (0 a 1).
export const digitado = (texto: string, k: number) => Array.from(texto).slice(0, Math.round(Array.from(texto).length * k)).join('')

// Letras de `de` trocando até formar `para`, da esquerda para a direita. `f` é o quadro (as letras do meio mudam a cada 4).
export function embaralhado(de: string, para: string, k: number, f: number) {
  const n = Math.max(de.length, para.length)
  return Array.from({ length: n }, (_, i) => {
    const sai = (i / n) * 0.45
    if (k <= sai / 0.95) return de[i] ?? ''
    if (k >= (sai + 0.5) / 0.95) return para[i] ?? ''
    return SINAIS[(Math.floor(f / 4) * 5 + i * 7) % SINAIS.length]
  }).join('')
}

// Texto que se escreve entre `de` e `ate` (segundos da cena). O que falta fica invisível: o bloco não muda de lugar enquanto escreve.
export function Digitado({ texto, de, ate, cursor = true }: { texto: string; de: number; ate: number; cursor?: boolean }) {
  const { f, k } = useAndamento(de, ate)
  const feito = digitado(texto, k)
  return (
    <span style={{ whiteSpace: 'pre-wrap' }}>
      {feito}
      {cursor && k > 0 && k < 1 ? <span style={{ display: 'inline-block', width: 0, opacity: f % 30 < 18 ? 1 : 0.2 }}>|</span> : null}
      <span style={{ visibility: 'hidden' }}>{texto.slice(feito.length)}</span>
    </span>
  )
}

// Imagem (ou qualquer conteúdo) que aparece em faixas, como se fosse escrita linha por linha.
export function Escrito({ de, ate, linhas = 6, children, style }: { de: number; ate: number; linhas?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const { k } = useAndamento(de, ate)
  const n = k * linhas
  const cheias = Math.floor(n)
  const h = 100 / linhas
  const x = (n - cheias) * 100
  const forma = k >= 1 ? undefined : `polygon(0 0, 100% 0, 100% ${cheias * h}%, ${x}% ${cheias * h}%, ${x}% ${(cheias + 1) * h}%, 0 ${(cheias + 1) * h}%)`
  return <div style={{ ...style, clipPath: forma }}>{children}</div>
}

export function Embaralhado({ de, para, inicio, fim }: { de: string; para: string; inicio: number; fim: number }) {
  const { f, k } = useAndamento(inicio, fim)
  return <>{embaralhado(de, para, k, f)}</>
}
