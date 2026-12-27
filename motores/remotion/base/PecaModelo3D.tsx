import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from './tipos'
import { Cena3D, entre, type Camera3D, type Luz3D, type Modelo3D } from './Cena3D'

// Peça do sistema para canais com modelos 3D ([direcao] modelos3d no canal.toml): um ou dois modelos em estúdio, câmera que anda entre dois
// pontos de vista, palavra gigante atrás e isolamento de partes. Composição que não cabe aqui: peça própria com o Cena3D.
export const meta: MetaDaPeca = {
  nome: 'Modelo 3D em estúdio',
  descricao: 'Modelo 3D do acervo em estúdio claro ou escuro, com sombra real e câmera que se move entre dois pontos de vista. Aceita um segundo modelo ao lado (comparação), palavra gigante atrás e uma parte isolada.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D', padrao: '' },
    modelo2: { tipo: 'modelo', rotulo: 'Segundo modelo (comparação)', padrao: '' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    fundo: { tipo: 'cor', rotulo: 'Cor do fundo', padrao: '' },
    palavra: { tipo: 'texto', rotulo: 'Palavra atrás do modelo', padrao: '' },
    corDaPalavra: { tipo: 'cor', rotulo: 'Cor da palavra', padrao: '' },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 60 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 30 },
    elevacaoDe: { tipo: 'numero', rotulo: 'Altura da câmera no começo', padrao: 10 },
    elevacaoAte: { tipo: 'numero', rotulo: 'Altura da câmera no fim', padrao: 7 },
    aproximacaoDe: { tipo: 'numero', rotulo: 'Aproximação no começo', padrao: 1 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação no fim', padrao: 1.15 },
    alvoDe: { tipo: 'numero', rotulo: 'Ponto olhado no começo (comprimento)', padrao: 0 },
    alvoAte: { tipo: 'numero', rotulo: 'Ponto olhado no fim (comprimento)', padrao: 0 },
    alvoLadoDe: { tipo: 'numero', rotulo: 'Ponto olhado no começo (lado)', padrao: 0 },
    alvoLadoAte: { tipo: 'numero', rotulo: 'Ponto olhado no fim (lado)', padrao: 0 },
    alvoAltura: { tipo: 'numero', rotulo: 'Altura do ponto olhado', padrao: 0.42 },
    lente: { tipo: 'numero', rotulo: 'Lente (mm)', padrao: 60 },
    partes: { tipo: 'texto', rotulo: 'Partes para isolar', padrao: '' },
    resto: { tipo: 'numero', rotulo: 'Quanto do resto fica visível', padrao: 0.12 },
    tempoIsolar: { tipo: 'numero', rotulo: 'Isolamento', padrao: 0.6 },
    tempoCamera: { tipo: 'numero', rotulo: 'Câmera começa', padrao: 0 },
    tempoFimDaCamera: { tipo: 'numero', rotulo: 'Câmera chega', padrao: 0 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

type Campos = {
  modelo: string; modelo2?: string; luz?: Luz3D; fundo?: string; palavra?: string; corDaPalavra?: string; azimuteDe?: number; azimuteAte?: number; elevacaoDe?: number; elevacaoAte?: number
  aproximacaoDe?: number; aproximacaoAte?: number; alvoDe?: number; alvoAte?: number; alvoLadoDe?: number; alvoLadoAte?: number; alvoAltura?: number; lente?: number; partes?: string; resto?: number; tempoIsolar?: number
  tempoCamera?: number; tempoFimDaCamera?: number; virar?: boolean
}

export function Peca({ campos: c, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const luz: Luz3D = c.luz === 'escuro' ? 'escuro' : 'claro'
  const partes = (c.partes ?? '').split(',').map((p) => p.trim()).filter(Boolean)
  const isolar = Math.round((c.tempoIsolar ?? 0.6) * fps)
  const fantasma = partes.length ? interpolate(frame, [isolar, isolar + 0.7 * fps], [1, Math.min(1, Math.max(0, c.resto ?? 0.12))], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1
  const comum = { virar: !!c.virar, ...(partes.length && { mostrar: partes, fantasma }) }
  const modelos: Modelo3D[] = c.modelo2
    ? [{ arquivo: c.modelo, x: 1.7, ...comum }, { arquivo: c.modelo2, x: -1.7, ...comum }]
    : [{ arquivo: c.modelo, ...comum }]
  const ponto = (azimute: number, elevacao: number, aproximacao: number, comprimento: number, lado: number): Camera3D => ({ azimute, elevacao, aproximacao, lente: c.lente ?? 60, alvo: [lado, c.alvoAltura ?? 0.42, comprimento] })
  const parte = (c.tempoCamera ?? 0) * fps
  const chega = (c.tempoFimDaCamera ?? 0) * fps > parte ? Math.min(quadros - 1, c.tempoFimDaCamera! * fps) : quadros - 1 // sem instante de chegada, ela anda até o fim da cena
  const camera = entre(
    ponto(c.azimuteDe ?? 60, c.elevacaoDe ?? 10, c.aproximacaoDe ?? 1, c.alvoDe ?? 0, c.alvoLadoDe ?? 0),
    ponto(c.azimuteAte ?? 30, c.elevacaoAte ?? 7, c.aproximacaoAte ?? 1.15, c.alvoAte ?? 0, c.alvoLadoAte ?? 0),
    (frame - parte) / Math.max(1, chega - parte),
  )
  const palavra = c.palavra?.trim()
  // A palavra enche a largura; letra larga ou palavra comprida diminuem a altura.
  const corpo = palavra ? Math.min(620, 3300 / Math.max(1, palavra.length)) : 0
  const base = c.fundo || (luz === 'escuro' ? '#191a1d' : '#d9dbdf')
  return (
    <AbsoluteFill style={{ background: base, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: luz === 'escuro' ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,0.16), rgba(0,0,0,0.45))' : 'linear-gradient(rgba(255,255,255,0.35), rgba(255,255,255,0) 58%, rgba(0,0,0,0.1))' }} />
      {palavra ? (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `translate(${interpolate(frame, [0, quadros], [26, -26])}px, ${-540 + 1080 * 0.36}px)` }}>
          <div style={{ fontSize: corpo, lineHeight: 1, whiteSpace: 'nowrap', textTransform: 'uppercase', color: c.corDaPalavra || (luz === 'escuro' ? '#f2f3f5' : '#15161a'), opacity: interpolate(frame, [0, 0.35 * fps], [0, 1], { extrapolateRight: 'clamp' }) }}>{palavra}</div>
        </AbsoluteFill>
      ) : null}
      <Cena3D modelos={modelos} camera={camera} luz={luz} />
    </AbsoluteFill>
  )
}
