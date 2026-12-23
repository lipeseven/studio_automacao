import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Se mete no meio',
  descricao: 'Página branca com título e esfera: o agressor à esquerda avança sobre a palavra à direita; quem defende sobe de baixo entre os dois, empurra cada um para o seu lado e segura a investida com um arco de escudo desenhado à mão. Para defesa, intervenção e barreira.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Quem se mete no meio', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Centro: zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Centro: zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Centro: foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Centro: foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Centro: foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Centro: foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Agressor', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Agressor: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Agressor: zoom final', padrao: 1.06 },
    focoX2: { tipo: 'numero', rotulo: 'Agressor: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Agressor: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Agressor: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Agressor: foco Y no fim', padrao: -1 },
    palavra: { tipo: 'texto', rotulo: 'Quem é defendido (à direita)', padrao: '' },
    nota: { tipo: 'texto', rotulo: 'Nota embaixo da palavra', padrao: '' },
    tempoNota: { tipo: 'numero', rotulo: 'Nota entra em (s)', padrao: 0 },
    tempoMete: { tipo: 'numero', rotulo: 'Entra no meio em (s)', padrao: 0.7 },
    tempoEscudo: { tipo: 'numero', rotulo: 'Arco do escudo em (s)', padrao: 1.7 },
  },
}

type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; imagem2?: string
  palavra?: string; nota?: string; tempoNota?: number; tempoMete?: number; tempoEscudo?: number
}
type Enq = Parameters<typeof enquadre>[0]
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq

const Y = 160, H = 800

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const centro = enquadre(campos as Enq, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const agr = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const tm = campos.tempoMete ?? 0.7, te = campos.tempoEscudo ?? 1.7

  const chega = p(0, 0.35)
  const mete = p(tm, 0.45, Easing.out(Easing.back(1.25)))
  const abre = p(tm + 0.08, 0.42, Easing.out(Easing.back(1.5)))
  // O agressor investe de novo contra o escudo e ricocheteia; o do meio quase não cede.
  const investe = [te, te + 1.05].reduce((s, t) => (T >= t - 0.2 ? s + (T < t ? Easing.in(Easing.quad)((T - t + 0.2) / 0.2) : Math.exp(-(T - t) * 6) * Math.cos((T - t) * 12)) : s), 0)
  const largEsq = 860 - abre * 360
  const arco = p(te - 0.05, 0.3)

  const quadro = (src: string | undefined, e: { z: number; origem: string }, caixa: React.CSSProperties) => src ? (
    <div style={{ position: 'absolute', top: Y, height: H, ...caixa }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
    </div>
  ) : null
  const pn = campos.nota ? p(campos.tempoNota ?? 0, 0.35) : 0
  const xTexto = 1000 + abre * 270
  const largTexto = 860 - abre * 240

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {quadro(campos.imagem2, agr, { left: 60, width: largEsq, transform: `translateX(${(1 - chega) * -1000 + investe * 34}px)` })}
      <div style={{ position: 'absolute', left: xTexto, width: largTexto, top: 420, textAlign: 'center', color: cor, fontWeight: 700, lineHeight: 1.15, opacity: chega }}>
        <div style={{ fontSize: 104 }}>{campos.palavra}</div>
        {campos.nota ? <div style={{ fontSize: 66, marginTop: 34, opacity: pn, transform: `translateY(${(1 - pn) * 36}px)` }}>{campos.nota}</div> : null}
      </div>
      {mete > 0 ? quadro(campos.imagem, centro, { left: 620, width: 620, transform: `translate(${investe * 7}px, ${(1 - mete) * 1000}px)` }) : null}
      {arco > 0 ? (
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {[{ c: cor, e: 34 }, { c: '#EDB021', e: 19 }].map((k) => (
            <path key={k.e} d="M 668 205 Q 520 330 536 566 Q 528 780 676 926" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - arco} fill="none" stroke={k.c} strokeWidth={k.e} strokeLinecap="round" transform={`translate(${investe * 10} 0)`} />
          ))}
        </svg>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
