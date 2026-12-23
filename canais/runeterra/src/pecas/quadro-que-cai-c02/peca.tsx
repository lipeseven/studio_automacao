import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Quadro que cai',
  descricao: 'Um quadro pendurado na página balança, solta do prego e despenca; outro cai no lugar dele e grades desenhadas à mão descem sobre a arte. Para viradas de destino: do sucesso à condenação.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Primeira arte' },
    texto1: { tipo: 'texto', rotulo: 'Legenda da primeira arte', padrao: '' },
    tempoTexto1: { tipo: 'numero', rotulo: 'Legenda 1 entra em (s)', padrao: 0 },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda arte' },
    tempoQueda: { tipo: 'numero', rotulo: 'Quadro cai em (s)', padrao: 3 },
    texto2: { tipo: 'texto', rotulo: 'Legenda da segunda arte', padrao: '' },
    tempoGrade: { tipo: 'numero', rotulo: 'Grades e legenda 2 em (s)', padrao: 4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte 2: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte 2: zoom final', padrao: 1.15 },
    focoX2: { tipo: 'numero', rotulo: 'Arte 2: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte 2: foco Y', padrao: 0.3 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte 2: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte 2: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const L = 360, A = 205, W = 1200, H = 690
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const peso = Easing.out(Easing.back(1.3))
const suave = Easing.inOut(Easing.cubic)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const tq = campos.tempoQueda ?? 3, tg = campos.tempoGrade ?? 4
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre
  const e1 = enquadre(campos, frame, Math.round(tq * fps), { zoomAte: 1.1, focoY: 0.3 })
  const e2 = enquadre(c2, frame, quadros, { zoomAte: 1.15, focoY: 0.3 }, Math.round(tq * fps))
  const k = Math.max(0, T - tq)
  const queda = 0.5 * 9000 * Math.max(0, k - 0.16) ** 2
  const giro = Math.sin(T * 2.1) * 0.7 * (1 - P(tq, 0.1)) + P(tq, 0.5, Easing.in(Easing.quad)) * 34
  const p2 = P(tq, 0.5, peso)
  const balanco = k > 0 ? Math.exp(-3 * k) * Math.sin(k * 11) * 2.4 : 0
  const grade = P(tg, 0.5)

  const quadro = (src: string, e: { z: number; origem: string }, cinza: number) => (
    <>
      <svg width={W} height={70} style={{ position: 'absolute', left: 0, top: -62, overflow: 'visible' }}>
        <path d={`M 330 64 L ${W / 2} 0 L ${W - 330} 64`} fill="none" stroke={cor} strokeWidth={5} strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem, filter: `grayscale(${cinza * 0.85}) brightness(${1 - cinza * 0.3})` }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}`, borderRadius: 10 }} />
    </>
  )
  const legenda = (t: string, op: number, dy: number) => <div style={{ position: 'absolute', left: 0, right: 0, top: 928, textAlign: 'center', fontSize: 78, fontWeight: 700, color: cor, opacity: op, transform: `translateY(${dy}px)` }}>{t}</div>
  const l1 = P(campos.tempoTexto1 ?? 0, 0.35, peso), l2 = P(tg, 0.4, peso)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {k > 0 && campos.imagem2 ? (
        <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translateY(${(1 - p2) * -1050}px) rotate(${balanco}deg)`, transformOrigin: `50% -62px` }}>
          {quadro(campos.imagem2, e2, grade)}
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {Array.from({ length: 8 }, (_, i) => {
              const g = P(tg + i * 0.035, 0.28, Easing.out(Easing.cubic))
              const x = 75 + i * 150
              const d = caminhoDoTraco([x, -14], [x, H + 12], i + 3, g)
              return g > 0 ? <g key={i} fill="none" strokeLinecap="round"><path d={d} stroke="#111" strokeWidth={28} /><path d={d} stroke="#6b6f7d" strokeWidth={9} /></g> : null
            })}
          </svg>
        </div>
      ) : null}
      {queda < 1300 ? (
        <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translateY(${queda}px) rotate(${giro}deg)`, transformOrigin: '50% -62px' }}>{quadro(campos.imagem, e1, 0)}</div>
      ) : null}
      <div style={{ position: 'absolute', left: 951, top: A - 72, width: 18, height: 18, borderRadius: '50%', background: cor }} />
      {campos.texto1 ? legenda(campos.texto1, l1 * (1 - P(tq, 0.6)), (1 - l1) * 60 + P(tq, 0.6) * 40) : null}
      {campos.texto2 ? legenda(campos.texto2, Math.min(1, l2), (1 - l2) * 60) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
