import React from 'react'
import { Img, staticFile } from 'remotion'
import type { Pt } from '../nega-pergunta-c09/base'

// Partes comuns das peças do capítulo das Guardiãs Estelares: recorte solto, centelha e contas de movimento.
export const ROXO = '#7A4FD0', APOIO = '#17132B'
export const imagem = (rotulo: string) => ({ tipo: 'imagem' as const, rotulo, padrao: '' })
export const numeros = (s: unknown) => String(s ?? '').split(/\s+/).filter(Boolean).map(Number)
export const partes = (s: unknown) => String(s ?? '').split('|').map((x) => x.trim())

// Recorte sem fundo, solto na página, centrado em (x, y).
export function Solto({ src, x, y, w, giro = 0, esc = 1, o = 1, filtro }: { src?: string; x: number; y: number; w: number; giro?: number; esc?: number; o?: number; filtro?: string }) {
  if (!src || o <= 0) return null
  return <div style={{ position: 'absolute', left: x - w / 2, top: y - w / 2, width: w, height: w, opacity: Math.min(1, o), transform: `rotate(${giro}deg) scale(${esc})`, filter: filtro }}><Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></div>
}

// Estrela de quatro pontas, 60 de raio.
export const Centelha = ({ cor = '#fff', borda = '#111', w = 6 }: { cor?: string; borda?: string; w?: number }) => <path d="M 0 -60 Q 8 -8 60 0 Q 8 8 0 60 Q -8 8 -60 0 Q -8 -8 0 -60 Z" fill={cor} stroke={borda} strokeWidth={w} strokeLinejoin="round" />

// Ponto no arco entre dois lugares (q de 0 a 1; alto = quanto sobe no meio).
export const noArco = (a: Pt, b: Pt, q: number, alto: number): Pt => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(Math.max(0, Math.min(1, q)) * Math.PI) * alto]

export const Coracao = ({ cor = '#F08CB4' }: { cor?: string }) => <path d="M 0 36 Q -52 0 -38 -28 Q -20 -48 0 -20 Q 20 -48 38 -28 Q 52 0 0 36 Z" fill={cor} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
export const Pena = ({ cor = '#C2304A' }: { cor?: string }) => <g stroke="#111" strokeWidth={4} strokeLinejoin="round"><path d="M -46 6 Q -14 -28 48 -10 Q 14 22 -46 6 Z" fill={cor} /><path d="M -60 9 L 34 -7" fill="none" /></g>
