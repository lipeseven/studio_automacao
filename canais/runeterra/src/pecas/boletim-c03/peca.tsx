import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Boletim da aluna',
  descricao: 'Um boletim escolar com a foto da personagem ganha vistos à mão a cada qualidade; depois o papel cai e a foto vai para o meio de uma guarda de escudos que se ergue. Para alunos exemplares e promoções.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.2), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    cabecalho: txt('Cabeçalho do boletim'),
    tempoCabecalho: num('Cabeçalho entra em (s)', 0.5),
    nota1: txt('Qualidade 1'), tempo1: num('Qualidade 1 entra em (s)', 1),
    nota2: txt('Qualidade 2'), tempo2: num('Qualidade 2 entra em (s)', 2),
    tempoPromove: num('O papel cai e a foto vai ao centro em (s)', 3),
    grupo: txt('Nome da guarda'), tempoGrupo: num('A guarda se ergue em (s)', 4),
    tempoSaudacao: num('A guarda ergue as lanças em (s)', 5),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const vermelho = identidade.paleta.destaque ?? '#D62828'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.2 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const sobe = p(0, 0.5, Easing.out(Easing.back(1.2)))
  const tp = campos.tempoPromove ?? 3
  const cai = p(tp, 0.8, Easing.in(Easing.cubic))
  const vai = p(tp + 0.1, 0.7, Easing.inOut(Easing.cubic))
  const cab = p(campos.tempoCabecalho ?? 0.5, 0.3)
  const grupo = p(campos.tempoGrupo ?? 4, 0.4)
  const ergue = p(campos.tempoSaudacao ?? 5, 0.35, Easing.out(Easing.back(2)))
  const batida = (t: number) => (T > t + 0.3 ? Math.sin((T - t - 0.3) * 26) * Math.exp(-(T - t - 0.3) * 8) : 0)
  const abalo = (batida(campos.tempo1 ?? 1) + batida(campos.tempo2 ?? 2)) * 5
  const linha = (t: string, ini: number, y: number, s: number) => {
    const e = p(ini, 0.25), v = p(ini + 0.3, 0.3)
    return t ? (
      <g opacity={e}>
        <text x={640} y={y} fontSize={88} fontWeight={700} fill={cor}>{t}</text>
        <path d={`M 640 ${y + 28} Q 900 ${y + 35} 1300 ${y + 26}`} stroke="#9FB2C8" strokeWidth={4} fill="none" />
        {v > 0 ? <path d={caminhoDoTraco([1165, y - 40], [1205, y + 6], s, Math.min(1, v * 3))} stroke={vermelho} strokeWidth={17} fill="none" strokeLinecap="round" /> : null}
        {v > 0.33 ? <path d={caminhoDoTraco([1205, y + 6], [1310, y - 96], s + 4, (v - 0.33) * 1.5)} stroke={vermelho} strokeWidth={17} fill="none" strokeLinecap="round" /> : null}
      </g>
    ) : null
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 270, top: 160, width: 1380, height: 800, background: '#FBF4E2', border: `4px solid ${cor}`, boxSizing: 'border-box', transformOrigin: '10% 100%', transform: `translate(0, ${(1 - sobe) * 1000 + cai * 1150}px) rotate(${-1.2 + abalo * 0.25 + cai * 14}deg)` }}>
        <svg width={1380} height={800} viewBox="0 0 1380 800" style={{ position: 'absolute', left: -4, top: -4, overflow: 'visible' }}>
          {campos.cabecalho ? <text x={980} y={170} textAnchor="middle" fontSize={76} fontWeight={700} fill={cor} opacity={cab}>{campos.cabecalho}</text> : null}
          <path d="M 640 215 Q 980 205 1320 216" stroke={cor} strokeWidth={5} fill="none" opacity={cab} />
          {linha(campos.nota1, campos.tempo1 ?? 1, 390, 3)}
          {linha(campos.nota2, campos.tempo2 ?? 2, 590, 9)}
        </svg>
      </div>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {[210, 500, 1420, 1710].map((x, i) => {
          const e = p((campos.tempoGrupo ?? 4) + [0.14, 0, 0, 0.14][i], 0.5, Easing.out(Easing.back(1.4)))
          if (e <= 0) return null
          const lado = x < 960 ? 1 : -1
          return (
            <g key={x} transform={`translate(${x} ${600 + (1 - e) * 800 + Math.sin(T * 2.4 + i) * 4})`}>
              <g transform={`translate(${lado * 116} ${-70 * ergue}) rotate(${lado * (1 - ergue) * 6})`}>
                <path d="M 0 330 L 0 -250" stroke="#7A5530" strokeWidth={15} strokeLinecap="round" />
                <path d="M 0 -330 L -24 -245 L 24 -245 Z" fill="#E9EDF2" stroke={cor} strokeWidth={5} />
              </g>
              <path d="M -100 340 L -86 -50 Q 0 -100 86 -50 L 100 340 Z" fill={apoio} stroke={cor} strokeWidth={6} />
              <circle cy={-130} r={62} fill="#F3CFA4" stroke={cor} strokeWidth={6} />
              <path d="M -68 -112 Q -70 -212 0 -214 Q 70 -212 68 -112 L 32 -128 L 0 -92 L -32 -128 Z" fill="#E8A33D" stroke={cor} strokeWidth={6} />
              <circle cy={110} r={128} fill="#E8A33D" stroke={cor} strokeWidth={7} />
              {Array.from({ length: 8 }, (_, k) => <path key={k} d="M -13 -58 L 0 -108 L 13 -58 Z" transform={`translate(0 110) rotate(${k * 45})`} fill="#FBF4E2" stroke={cor} strokeWidth={4} />)}
              <circle cy={110} r={44} fill="#FBF4E2" stroke={cor} strokeWidth={5} />
            </g>
          )
        })}
      </svg>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left: 325 + vai * 390, top: 235 - vai * 65, width: 490, height: 630, transform: `translateY(${(1 - sobe) * 1000}px) rotate(${-4 * (1 - vai) + abalo * 0.4}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}` }} />
          <svg width={70} height={130} viewBox="0 0 70 130" style={{ position: 'absolute', left: 60, top: -52, opacity: 1 - vai }}><path d="M 20 100 L 20 28 Q 20 8 36 8 Q 54 8 54 28 L 54 108 Q 54 122 40 122 Q 30 122 30 108 L 30 44" fill="none" stroke="#6B7785" strokeWidth={8} strokeLinecap="round" /></svg>
        </div>
      ) : null}
      {campos.grupo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', fontSize: 120, fontWeight: 700, lineHeight: 1.15, color: '#fff', textShadow: Array.from({ length: 16 }, (_, k) => `${(Math.cos((k / 8) * Math.PI) * 8).toFixed(1)}px ${(Math.sin((k / 8) * Math.PI) * 8).toFixed(1)}px 0 #111`).join(', '), opacity: grupo, transform: `translateY(${(1 - grupo) * 60}px)` }}>{campos.grupo}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
