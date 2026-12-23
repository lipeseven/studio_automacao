import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Arte viva: a tela cheia reage ao verbo',
  descricao: 'Arte ou cinemática em tela cheia que sofre o que a frase conta: apaga, acende num ponto, leva um golpe, é cortada e perde um pedaço, tem a constelação arrancada do céu ou some numa explosão branca. Cada reação tem o seu instante.',
  motor: 'remotion',
  campos: {
    midia: { tipo: 'imagem', rotulo: 'Imagem ou vídeo (img/... ou vid/...)' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    tempoApagar: { tipo: 'numero', rotulo: 'A arte se apaga em (s; -1 = não)', padrao: -1 },
    tempoAcender: { tipo: 'numero', rotulo: 'A luz acende em (s; -1 = não)', padrao: -1 },
    escuroAntes: { tipo: 'booleano', rotulo: 'Arte escura até a luz acender', padrao: false },
    luzX: { tipo: 'numero', rotulo: 'Ponto da luz, X (0 a 1)', padrao: 0.5 },
    luzY: { tipo: 'numero', rotulo: 'Ponto da luz, Y (0 a 1)', padrao: 0.5 },
    tempoGolpe: { tipo: 'numero', rotulo: 'Golpe em (s; -1 = não)', padrao: -1 },
    golpeDeX: { tipo: 'numero', rotulo: 'Golpe: começo X (0 a 1)', padrao: 1 },
    golpeDeY: { tipo: 'numero', rotulo: 'Golpe: começo Y (0 a 1)', padrao: 0.22 },
    golpeAteX: { tipo: 'numero', rotulo: 'Golpe: fim X (0 a 1)', padrao: 0.6 },
    golpeAteY: { tipo: 'numero', rotulo: 'Golpe: fim Y (0 a 1)', padrao: 1 },
    tempoCorte: { tipo: 'numero', rotulo: 'Pedaço cortado cai em (s; -1 = não)', padrao: -1 },
    tempoConstelacao: { tipo: 'numero', rotulo: 'Constelação se desenha em (s; -1 = não)', padrao: -1 },
    tempoArranca: { tipo: 'numero', rotulo: 'Constelação é arrancada em (s; -1 = não)', padrao: -1 },
    tempoExplosao: { tipo: 'numero', rotulo: 'Explosão branca em (s; -1 = não)', padrao: -1 },
    palavra: { tipo: 'texto', rotulo: 'Palavra', padrao: '' },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra em (s)', padrao: 0 },
    palavraX: { tipo: 'numero', rotulo: 'Palavra: X (0 a 1)', padrao: 0.5 },
    palavraY: { tipo: 'numero', rotulo: 'Palavra: Y (0 a 1)', padrao: 0.84 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho da palavra (px)', padrao: 130 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & {
  midia: string; videoInicio?: number
  tempoApagar?: number; tempoAcender?: number; escuroAntes?: boolean; luzX?: number; luzY?: number
  tempoGolpe?: number; golpeDeX?: number; golpeDeY?: number; golpeAteX?: number; golpeAteY?: number
  tempoCorte?: number; tempoConstelacao?: number; tempoArranca?: number; tempoExplosao?: number
  palavra?: string; tempoPalavra?: number; palavraX?: number; palavraY?: number; tamanho?: number
}

const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
const contorno = (r: number) =>
  Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

// Constelação da Guerra: lança em diagonal com o escudo ao lado (1920x1080).
const ESTRELAS: [number, number][] = [[1180, 470], [1290, 370], [1400, 270], [1520, 165], [1610, 80], [1450, 130], [1560, 235], [1610, 340], [1735, 330], [1790, 440], [1700, 530], [1590, 460]]
const LINHAS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 3], [3, 6], [7, 8], [8, 9], [9, 10], [10, 11], [11, 7]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number | undefined, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) =>
    (ini ?? -1) < 0 ? 0 : curva(interpolate(T, [ini as number, (ini as number) + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const ehVideo = /^vid\//.test(campos.midia)

  const apaga = p(campos.tempoApagar, 1, Easing.inOut(Easing.cubic))
  const acende = p(campos.tempoAcender, 0.45)
  const escuro = campos.escuroAntes ? 1 - acende : 0
  const pulso = 0.88 + 0.12 * Math.sin(T * 5.2)
  const luz = acende * (1 - apaga) * pulso

  // Tremor do golpe e da explosão, sempre voltando ao lugar.
  const abalo = [campos.tempoGolpe, campos.tempoExplosao].reduce<number>((s, t) => ((t ?? -1) >= 0 && T >= (t as number) ? s + Math.exp(-(T - (t as number)) * 7) : s), 0)
  const dx = Math.sin(T * 78) * 20 * abalo
  const dy = Math.cos(T * 63) * 15 * abalo

  const golpe = p(campos.tempoGolpe, 0.16, Easing.in(Easing.quad))
  const golpeSome = p((campos.tempoGolpe ?? -1) < 0 ? -1 : (campos.tempoGolpe as number) + 0.45, 0.6)
  const [ax, ay, bx, by] = [(campos.golpeDeX ?? 1) * 1920, (campos.golpeDeY ?? 0.22) * 1080, (campos.golpeAteX ?? 0.6) * 1920, (campos.golpeAteY ?? 1) * 1080]
  const temCorte = !ehVideo && (campos.tempoCorte ?? -1) >= 0
  const queda = p(campos.tempoCorte, 0.75, Easing.in(Easing.quad))
  const pc = (x: number, y: number) => `${(x / 19.2).toFixed(2)}% ${(y / 10.8).toFixed(2)}%`

  const arte = (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${Math.max(apaga, escuro * 0.7)}) brightness(${(1 - 0.58 * Math.max(apaga, escuro)).toFixed(3)})` }}>
      {ehVideo ? (
        <Video src={staticFile(campos.midia)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
      ) : (
        <Img src={staticFile(campos.midia)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
      )}
      {luz > 0 ? (
        <div style={{ position: 'absolute', left: `${(campos.luzX ?? 0.5) * 100}%`, top: `${(campos.luzY ?? 0.5) * 100}%`, width: 760, height: 760, marginLeft: -380, marginTop: -380, opacity: luz, transform: `scale(${0.35 + 0.65 * acende})`, mixBlendMode: 'screen', background: 'radial-gradient(circle, rgba(255,250,220,0.95) 0%, rgba(255,196,84,0.6) 18%, rgba(255,130,30,0.22) 42%, rgba(255,120,20,0) 68%)' }} />
      ) : null}
    </div>
  )

  const desenha = p(campos.tempoConstelacao, 1.1, Easing.inOut(Easing.cubic))
  const caem = (campos.tempoArranca ?? -1) >= 0
  const some = p(campos.tempoArranca, 0.3)
  const explode = p(campos.tempoExplosao, 0.65, Easing.in(Easing.quad))
  const pw = campos.palavra ? p(Math.max(0, campos.tempoPalavra ?? 0), 0.3) : 0
  const tam = campos.tamanho ?? 130

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ position: 'absolute', inset: -36, transform: `translate(${dx}px, ${dy}px)` }}>
        {temCorte ? (
          <>
            <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(0% 0%, 100% 0%, ${pc(ax, ay)}, ${pc(bx, by)}, 0% 100%)` }}>{arte}</div>
            <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${pc(ax, ay)}, 100% 100%, ${pc(bx, by)})`, transform: `translate(${queda * 90}px, ${queda * 1150}px) rotate(${queda * 9}deg)`, transformOrigin: '85% 75%' }}>{arte}</div>
          </>
        ) : arte}
      </div>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {desenha > 0 ? LINHAS.map(([a, b], i) => {
          const q = Math.max(0, Math.min(1, desenha * LINHAS.length - i))
          if (q <= 0) return null
          const [x0, y0] = ESTRELAS[a], [x1, y1] = ESTRELAS[b]
          return <line key={i} x1={x0} y1={y0} x2={x0 + (x1 - x0) * q} y2={y0 + (y1 - y0) * q} stroke="#CFE4FF" strokeWidth={4} strokeLinecap="round" opacity={0.75 * (1 - some)} />
        }) : null}
        {desenha > 0 ? ESTRELAS.map(([x, y], i) => {
          const nasce = Math.max(0, Math.min(1, desenha * ESTRELAS.length - i))
          const t = caem ? Math.max(0, T - (campos.tempoArranca as number) - rnd(i) * 0.35) : 0
          const r = (7 + rnd(i + 40) * 6) * nasce
          const Y = y + 1300 * t * t
          return (
            <g key={i} opacity={Math.max(0, 1 - t * 0.9)}>
              {t > 0 ? <line x1={x} y1={Y} x2={x - 50 * t} y2={Y - 330 * t} stroke="#CFE4FF" strokeWidth={5} strokeLinecap="round" opacity={0.6} /> : null}
              <circle cx={x} cy={Y} r={r * 2.4} fill="#9CC6FF" opacity={0.28} />
              <circle cx={x} cy={Y} r={r} fill="#fff" />
            </g>
          )
        }) : null}
        {golpe > 0 && golpeSome < 1 ? (
          <g opacity={1 - golpeSome} strokeLinecap="round" fill="none">
            {[{ w: 30, c: '#D62828' }, { w: 11, c: '#fff' }].map((k) => (
              <path key={k.w} d={`M ${ax} ${ay} Q ${(ax + bx) / 2 + 46} ${(ay + by) / 2 - 34} ${bx} ${by}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - golpe} stroke={k.c} strokeWidth={k.w} />
            ))}
          </g>
        ) : null}
      </svg>

      {campos.palavra ? (
        <div style={{ position: 'absolute', left: `${(campos.palavraX ?? 0.5) * 100}%`, top: `${(campos.palavraY ?? 0.84) * 100}%`, transform: `translate(-50%, -50%) translateY(${(1 - pw) * -60}px)`, opacity: pw, fontSize: tam, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(Math.max(4, tam * 0.06)) }}>{campos.palavra}</div>
      ) : null}

      {explode > 0 ? (
        <>
          <div style={{ position: 'absolute', left: `${(campos.luzX ?? 0.5) * 100}%`, top: `${(campos.luzY ?? 0.5) * 100}%`, width: 4800, height: 4800, marginLeft: -2400, marginTop: -2400, transform: `scale(${explode})`, background: 'radial-gradient(circle, #fff 0%, #fff 52%, rgba(255,214,130,0.85) 62%, rgba(255,150,40,0) 70%)' }} />
          <AbsoluteFill style={{ background: '#fff', opacity: interpolate(explode, [0.55, 1], [0, 1], { extrapolateLeft: 'clamp' }) }} />
        </>
      ) : null}
    </AbsoluteFill>
  )
}
