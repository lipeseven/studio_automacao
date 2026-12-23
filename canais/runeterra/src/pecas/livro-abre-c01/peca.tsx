import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Livro que se abre',
  descricao: 'Página branca com título e esfera: um livro fechado no centro vira a capa e se abre, com a arte na página da direita; na da esquerda, uma seta de medida desenhada à mão cresce ao lado de uma palavra. Para apresentar um conto ou uma obra e dizer o que ela mostra.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte da página', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.12 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    capa: { tipo: 'texto', rotulo: 'Texto da capa do livro', padrao: 'Conto oficial' },
    tempoAbre: { tipo: 'numero', rotulo: 'O livro se abre em (s)', padrao: 0.9 },
    palavra: { tipo: 'texto', rotulo: 'Palavra medida', padrao: '' },
    tempoMedida: { tipo: 'numero', rotulo: 'A seta de medida cresce em (s)', padrao: 2.3 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra em (s)', padrao: 3 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; capa?: string; tempoAbre?: number; palavra?: string; tempoMedida?: number; tempoPalavra?: number
}
const PW = 660, PH = 790, TOPO = 165

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.3 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const chega = p(0, 0.45, Easing.out(Easing.back(1.2)))
  const ta = campos.tempoAbre ?? 0.9
  const abre = p(ta, 0.95, Easing.inOut(Easing.cubic))
  // Antes de abrir, a capa dá uma leve levantada, como quem procura a folha.
  const espia = interpolate(T, [ta - 0.35, ta - 0.1, ta], [0, 9, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const giro = -(abre * 180 + espia)
  const med = p(campos.tempoMedida ?? 2.3, 0.85, Easing.out(Easing.back(1.1)))
  const pp = campos.palavra ? p(campos.tempoPalavra ?? 3, 0.4) : 0
  const altura = 580 * med
  const face: React.CSSProperties = { position: 'absolute', inset: 0, borderRadius: 8, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 960, top: TOPO, width: PW, height: PH, perspective: 2600, perspectiveOrigin: '0% 45%', transform: `translate(${(1 - abre) * -PW / 2}px, ${(1 - chega) * 1050}px) rotate(${(1 - abre) * -3}deg)` }}>
        {/* Folhas de baixo */}
        {[14, 7].map((d) => <div key={d} style={{ position: 'absolute', left: 0, top: d, width: PW + d, height: PH, background: '#fff', border: `3px solid ${cor}`, borderRadius: 8 }} />)}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 8, background: '#ddd' }}>
          {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} /> : null}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.45), rgba(0,0,0,0) 14%)' }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 8 }} />
        {/* Capa: vira sobre a lombada; no verso está a página da esquerda. */}
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '0% 50%', transformStyle: 'preserve-3d', transform: `rotateY(${giro}deg)` }}>
          <div style={{ ...face, background: apoio, border: `4px solid ${cor}`, boxSizing: 'border-box' }}>
            <svg viewBox={`0 0 ${PW} ${PH}`} style={{ position: 'absolute', inset: 0 }}>
              <path d={`M 40 44 Q ${PW / 2} 34 ${PW - 42} 42 Q ${PW - 34} ${PH / 2} ${PW - 44} ${PH - 46} Q ${PW / 2} ${PH - 36} 42 ${PH - 44} Q 34 ${PH / 2} 40 44`} fill="none" stroke="#EDB021" strokeWidth={8} strokeLinecap="round" />
              <circle cx={PW / 2} cy={560} r={74} fill="none" stroke="#EDB021" strokeWidth={10} />
              <circle cx={PW / 2} cy={560} r={24} fill="#EDB021" />
            </svg>
            <div style={{ position: 'absolute', left: 50, right: 50, top: 190, textAlign: 'center', fontSize: 108, fontWeight: 700, lineHeight: 1.12, color: '#fff' }}>{campos.capa}</div>
          </div>
          <div style={{ ...face, background: '#fff', border: `3px solid ${cor}`, boxSizing: 'border-box', transform: 'rotateY(180deg)' }}>
            <svg viewBox={`0 0 ${PW} ${PH}`} style={{ position: 'absolute', inset: 0 }}>
              {med > 0 ? (
                <g fill="none" stroke={cor} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
                  <path d={`M 130 ${690} Q 118 ${690 - altura / 2} 132 ${690 - altura}`} />
                  <path d={`M 98 ${690 - altura + 40} L 132 ${690 - altura} L 168 ${690 - altura + 44}`} />
                  <path d="M 94 648 L 130 690 L 164 652" />
                </g>
              ) : null}
            </svg>
            {campos.palavra ? <div style={{ position: 'absolute', left: 190, right: 24, top: 340, textAlign: 'center', fontSize: Math.min(104, 440 / Math.max(3, campos.palavra.length * 0.56)), fontWeight: 700, lineHeight: 1.15, color: cor, opacity: pp, transform: `translateY(${(1 - pp) * 70}px)` }}>{campos.palavra}</div> : null}
          </div>
        </div>
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
