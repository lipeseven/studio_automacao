import React from 'react'
import { AbsoluteFill, interpolate, staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, quica, suave, Texto, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Seta que aponta no vídeo',
  descricao: 'Vídeo em tela cheia, sem alterar as cores, com o nome da obra embaixo; na palavra, uma seta à mão se desenha até alguém que já aparece no vídeo, com um rótulo na origem.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: { tipo: 'numero', rotulo: 'Começo no vídeo (s)', padrao: 0 },
    proporcao: { tipo: 'numero', rotulo: 'Proporção do vídeo (largura ÷ altura)', padrao: 2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    nome: { tipo: 'texto', rotulo: 'Nome da obra', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'O nome entra em (s)', padrao: 0.6 },
    tempoNomeSai: { tipo: 'numero', rotulo: 'O nome começa a sair em (s)', padrao: 3.2 },
    rotulo: { tipo: 'texto', rotulo: 'Rótulo da seta', padrao: '' },
    tempoSeta: { tipo: 'numero', rotulo: 'A seta se desenha em (s)', padrao: 4.46 },
    alvoX: { tipo: 'numero', rotulo: 'Alvo no vídeo, X (0 a 1)', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Alvo no vídeo, Y (0 a 1)', padrao: 0.25 },
    alvoXAte: { tipo: 'numero', rotulo: 'Alvo no fim, X', padrao: -1 },
    alvoYAte: { tipo: 'numero', rotulo: 'Alvo no fim, Y', padrao: -1 },
    folga: { tipo: 'numero', rotulo: 'Distância entre a ponta e o alvo (px)', padrao: 105 },
    rotuloX: { tipo: 'numero', rotulo: 'Rótulo na tela, X (0 a 1)', padrao: 0.21 },
    rotuloY: { tipo: 'numero', rotulo: 'Rótulo na tela, Y (0 a 1)', padrao: 0.41 },
    tamanhoRotulo: { tipo: 'numero', rotulo: 'Tamanho do rótulo', padrao: 120 },
    corSeta: { tipo: 'cor', rotulo: 'Cor da seta', padrao: '#FFFFFF' },
    corContorno: { tipo: 'cor', rotulo: 'Contorno da seta', padrao: '#111111' },
  },
}

type Campos = {
  video?: string; videoInicio?: number; proporcao?: number
  nome?: string; tempoNome?: number; tempoNomeSai?: number
  rotulo?: string; tempoSeta?: number
  alvoX?: number; alvoY?: number; alvoXAte?: number; alvoYAte?: number; folga?: number
  rotuloX?: number; rotuloY?: number; tamanhoRotulo?: number
  corSeta?: string; corContorno?: string
}

const CORPO = 0.36 // s que o traço leva até o alvo; a ponta fecha logo depois (0,45 s no total)

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const t0 = campos.tempoSeta ?? 4.46

  // Do ponto no quadro do vídeo para a tela: recorte do "cover" e depois o zoom, com a mesma origem do enquadre().
  const [fx, fy] = a.origem.split(' ').map((v) => parseFloat(v) / 100)
  const prop = Math.max(0.1, campos.proporcao ?? 2)
  const w = Math.max(1920, 1080 * prop), h = Math.max(1080, 1920 / prop)
  const anda = (de: number, ate?: number) => (ate != null && ate >= 0 ? interpolate(frame, [0, Math.max(1, quadros - 1)], [de, ate], { extrapolateRight: 'clamp' }) : de)
  const naTela = (v: number, lado: number, tela: number, foco: number) => foco * tela + (v * lado - (lado - tela) * foco - foco * tela) * a.z
  const ax = naTela(anda(campos.alvoX ?? 0.5, campos.alvoXAte), w, 1920, fx)
  const ay = naTela(anda(campos.alvoY ?? 0.25, campos.alvoYAte), h, 1080, fy)

  // A origem fica presa ao rótulo (parado); só a ponta acompanha o alvo.
  const tam = campos.tamanhoRotulo ?? 120
  const rx = (campos.rotuloX ?? 0.21) * 1920, ry = (campos.rotuloY ?? 0.41) * 1080
  const lado = ry > ay ? -1 : 1
  const ox = rx, oy = ry + lado * tam * 0.8
  const cx = ox + (ax - ox) * 0.16, cy = (lado < 0 ? Math.min(oy, ay) : Math.max(oy, ay)) + lado * 100
  const dist = Math.hypot(ax - cx, ay - cy) || 1
  const passada = P(t0 + CORPO, 0.36, (t) => t)
  const empurra = P(t0 + CORPO + 0.36, 1.4, suave) * 14
  const falta = (campos.folga ?? 105) - Math.sin(passada * Math.PI) * (1 - passada) * 26 - empurra
  const px = ax - ((ax - cx) / dist) * falta, py = ay - ((ay - cy) / dist) * falta

  const corpo = P(t0, CORPO, suave), cabeca = P(t0 + CORPO - 0.03, 0.12)
  const ponto = (t: number): [number, number] => {
    const u = 1 - t
    const x = u * u * ox + 2 * u * t * cx + t * t * px, y = u * u * oy + 2 * u * t * cy + t * t * py
    const dx = 2 * u * (cx - ox) + 2 * t * (px - cx), dy = 2 * u * (cy - oy) + 2 * t * (py - cy), n = Math.hypot(dx, dy) || 1
    const treme = (Math.sin(t * 17 + 0.6) * 4 + Math.sin(t * 31 + 2) * 2.4) * Math.sin(t * Math.PI) // fixo no traço: não vibra
    return [x - (dy / n) * treme, y + (dx / n) * treme]
  }
  const linha = Array.from({ length: 41 }, (_, i) => ponto((i / 40) * corpo)).map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
  const ang = Math.atan2(py - cy, px - cx)
  const aba = (giro: number, comp: number, torto: number) => {
    const g = ang + Math.PI + giro, c = comp * cabeca
    const x = px + Math.cos(g) * c, y = py + Math.sin(g) * c
    const mx = (px + x) / 2 - Math.sin(g) * torto * cabeca, my = (py + y) / 2 + Math.cos(g) * torto * cabeca
    return `M ${px.toFixed(2)} ${py.toFixed(2)} Q ${mx.toFixed(2)} ${my.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`
  }
  const d = cabeca > 0 ? `${linha} ${aba(0.6, 88, 7)} ${aba(-0.68, 80, -5)}` : linha

  const entraNome = P(campos.tempoNome ?? 0.6, 0.45, quica), saiNome = P(campos.tempoNomeSai ?? 3.2, 0.8, suave)
  const entraRotulo = P(t0, 0.28)

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {campos.video ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
        </div>
      ) : null}
      {campos.nome ? <Texto x={960} y={920} tam={130} claro o={entraNome * (1 - saiNome)} dy={(1 - entraNome) * 50 + saiNome * 24}>{campos.nome}</Texto> : null}
      {T >= t0 ? (
        <Desenho>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} stroke={campos.corContorno ?? '#111111'} strokeWidth={36} />
            <path d={d} stroke={campos.corSeta ?? '#FFFFFF'} strokeWidth={21} />
          </g>
        </Desenho>
      ) : null}
      {campos.rotulo ? <Texto x={rx} y={ry} tam={tam} claro o={entraRotulo} dy={(1 - entraRotulo) * 28}>{campos.rotulo}</Texto> : null}
    </AbsoluteFill>
  )
}
