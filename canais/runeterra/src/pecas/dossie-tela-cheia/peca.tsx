import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Dossiê: tela cheia com palavras',
  descricao: 'Arte ou cinemática em tela cheia com zoom/pan lento e até três palavras em branco com contorno preto que entram na fala e podem sair juntas (definição pela negação, rótulo de lugar). Sem título nem esfera: a tela cheia cobre o canto.',
  motor: 'remotion',
  campos: {
    midia: { tipo: 'imagem', rotulo: 'Imagem ou vídeo (img/... ou vid/...)' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X (0 a 1)', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y (0 a 1)', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    entrada: { tipo: 'opcao', rotulo: 'Entrada', opcoes: ['corte', 'fusao'], padrao: 'corte' },
    palavra1: { tipo: 'texto', rotulo: 'Palavra 1', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Palavra 1 entra em (s)', padrao: 0 },
    x1: { tipo: 'numero', rotulo: 'Palavra 1 X (0 a 1)', padrao: 0.5 },
    y1: { tipo: 'numero', rotulo: 'Palavra 1 Y (0 a 1)', padrao: 0.82 },
    palavra2: { tipo: 'texto', rotulo: 'Palavra 2', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Palavra 2 entra em (s)', padrao: 0 },
    x2: { tipo: 'numero', rotulo: 'Palavra 2 X (0 a 1)', padrao: 0.5 },
    y2: { tipo: 'numero', rotulo: 'Palavra 2 Y (0 a 1)', padrao: 0.82 },
    palavra3: { tipo: 'texto', rotulo: 'Palavra 3', padrao: '' },
    tempo3: { tipo: 'numero', rotulo: 'Palavra 3 entra em (s)', padrao: 0 },
    x3: { tipo: 'numero', rotulo: 'Palavra 3 X (0 a 1)', padrao: 0.5 },
    y3: { tipo: 'numero', rotulo: 'Palavra 3 Y (0 a 1)', padrao: 0.82 },
    saidaPalavras: { tipo: 'numero', rotulo: 'Palavras saem juntas em (s; -1 = ficam)', padrao: -1 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho das palavras (px)', padrao: 110 },
  },
}

type Campos = {
  midia: string
  videoInicio?: number
  zoomDe?: number
  zoomAte?: number
  focoX?: number
  focoY?: number
  focoXAte?: number
  focoYAte?: number
  entrada?: 'corte' | 'fusao'
  palavra1?: string; tempo1?: number; x1?: number; y1?: number
  palavra2?: string; tempo2?: number; x2?: number; y2?: number
  palavra3?: string; tempo3?: number; x3?: number; y3?: number
  saidaPalavras?: number
  tamanho?: number
}

const saida = Easing.bezier(0.16, 1, 0.3, 1)
const contorno = (r: number) => {
  const s: string[] = []
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * r).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * r).toFixed(1)}px 0 #111`)
  return s.join(', ')
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.5 })
  const op = campos.entrada === 'fusao' ? interpolate(frame, [0, Math.round(0.3 * fps)], [0, 1], { extrapolateRight: 'clamp' }) : 1
  const ehVideo = /^vid\//.test(campos.midia)
  const tam = campos.tamanho ?? 110
  const saidaQ = (campos.saidaPalavras ?? -1) >= 0 ? Math.round((campos.saidaPalavras as number) * fps) : -1
  const palavras = [
    { t: campos.palavra1, s: campos.tempo1, x: campos.x1, y: campos.y1 },
    { t: campos.palavra2, s: campos.tempo2, x: campos.x2, y: campos.y2 },
    { t: campos.palavra3, s: campos.tempo3, x: campos.x3, y: campos.y3 },
  ].filter((p) => p.t)
  const dur = Math.round(0.22 * fps)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', opacity: op, background: '#000' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        {ehVideo ? (
          <Video src={staticFile(campos.midia)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
        ) : (
          <Img src={staticFile(campos.midia)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        )}
      </AbsoluteFill>
      {palavras.map((p, i) => {
        const ini = Math.round((p.s ?? 0) * fps)
        const e = saida(interpolate(frame, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
        const x = p.x ?? 0.5
        const sai = saidaQ >= 0 ? saida(interpolate(frame, [saidaQ, saidaQ + Math.round(0.2 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : 0
        const dx = sai * (x < 0.5 ? -1400 : 1400)
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: `${x * 100}%`, top: `${(p.y ?? 0.82) * 100}%`,
              transform: `translate(-50%, -50%) translate(${dx}px, ${(1 - e) * 40}px)`,
              opacity: e, fontSize: tam, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap',
              textShadow: contorno(Math.max(4, tam * 0.06)),
            }}
          >
            {p.t}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
