import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Quadro que apanha, cai e levanta',
  descricao: 'Página branca com título e esfera: o próprio quadro da arte faz o que a frase conta. Leva o tranco, tomba sobre a quina, levanta com esforço; ou a arte da frente se solta e despenca, revelando outra por baixo (o elmo que cai, o rosto que aparece). Ao lado, até duas palavras negadas que são riscadas e caem.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte revelada por baixo', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte de baixo: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte de baixo: zoom final', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Arte de baixo: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte de baixo: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte de baixo: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte de baixo: foco Y no fim', padrao: -1 },
    largura: { tipo: 'numero', rotulo: 'Largura do quadro (px)', padrao: 620 },
    altura: { tipo: 'numero', rotulo: 'Altura do quadro (px)', padrao: 800 },
    centroX: { tipo: 'numero', rotulo: 'Centro do quadro na página (0 a 1)', padrao: 0.7 },
    palavra1: { tipo: 'texto', rotulo: 'Palavra negada 1', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Palavra 1 entra em (s)', padrao: 0 },
    tempoRisco1: { tipo: 'numero', rotulo: 'Palavra 1 é riscada em (s)', padrao: 0.5 },
    palavra2: { tipo: 'texto', rotulo: 'Palavra negada 2', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Palavra 2 entra em (s)', padrao: 1 },
    tempoRisco2: { tipo: 'numero', rotulo: 'Palavra 2 é riscada em (s)', padrao: 1.5 },
    tempoSaem: { tipo: 'numero', rotulo: 'Palavras negadas saem em (s)', padrao: 2.5 },
    tempoGolpe: { tipo: 'numero', rotulo: 'O quadro leva o tranco em (s; -1 = não)', padrao: -1 },
    tempoCai: { tipo: 'numero', rotulo: 'O quadro cai em (s; -1 = não)', padrao: -1 },
    angulo: { tipo: 'numero', rotulo: 'Ângulo da queda (graus)', padrao: -80 },
    tempoLevanta: { tipo: 'numero', rotulo: 'O quadro levanta em (s; -1 = fica caído)', padrao: -1 },
    tempoSolta: { tipo: 'numero', rotulo: 'A arte da frente se solta em (s; -1 = não)', padrao: -1 },
    fecho: { tipo: 'texto', rotulo: 'Palavra final', padrao: '' },
    tempoFecho: { tipo: 'numero', rotulo: 'Palavra final entra em (s)', padrao: 0 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 96 },
  },
}

type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; imagem2?: string
  largura?: number; altura?: number; centroX?: number
  palavra1?: string; tempo1?: number; tempoRisco1?: number; palavra2?: string; tempo2?: number; tempoRisco2?: number; tempoSaem?: number
  tempoGolpe?: number; tempoCai?: number; angulo?: number; tempoLevanta?: number; tempoSolta?: number
  fecho?: string; tempoFecho?: number; tamanho?: number
}
type Enq = Parameters<typeof enquadre>[0]
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq

const CHAO = 955

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number | undefined, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) =>
    (ini ?? -1) < 0 ? 0 : curva(interpolate(T, [ini as number, (ini as number) + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const vermelho = identidade.paleta.destaque ?? '#D62828'
  const w = campos.largura ?? 620, h = campos.altura ?? 800
  const left = (campos.centroX ?? 0.7) * 1920 - w / 2
  const tam = campos.tamanho ?? 96
  const a1 = enquadre(campos as Enq, frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1

  const entra = p(0, 0.45, Easing.out(Easing.back(1.2)))
  const tg = campos.tempoGolpe ?? -1
  const tranco = tg >= 0 && T >= tg ? Math.exp(-(T - tg) * 5.5) * Math.sin((T - tg) * 21) : 0
  const cai = p(campos.tempoCai, 0.42, Easing.in(Easing.quad))
  // Bate no chão e quica um pouco antes de assentar.
  const tc = (campos.tempoCai ?? -1) + 0.42
  const quica = (campos.tempoCai ?? -1) >= 0 && T > tc ? Math.exp(-(T - tc) * 9) * Math.abs(Math.sin((T - tc) * 17)) : 0
  const levanta = p(campos.tempoLevanta, 0.6, Easing.out(Easing.back(1.3)))
  const ang = (campos.angulo ?? -80) * (cai - quica * 0.09) * (1 - levanta) + tranco * 6
  const paraEsquerda = (campos.angulo ?? -80) < 0

  const ts = campos.tempoSolta ?? -1
  const solta = ts >= 0 ? Math.max(0, T - ts) : 0
  const balanca = Math.min(1, solta / 0.25)
  const queda = Math.max(0, solta - 0.2)

  const cartao = (src: string, a: { z: number; origem: string }, estilo: React.CSSProperties) => (
    <div style={{ position: 'absolute', inset: 0, ...estilo }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
    </div>
  )

  const saem = campos.palavra1 ? p(campos.tempoSaem, 0.8, Easing.inOut(Easing.cubic)) : 0
  const areaTexto = { left: 120, width: Math.max(400, left - 170) }
  const negada = (t: string | undefined, ini: number | undefined, risco: number | undefined, y: number, semente: number) => {
    if (!t) return null
    const e = p(ini ?? 0, 0.28)
    return (
      <div style={{ position: 'absolute', ...areaTexto, top: y, textAlign: 'center', opacity: e * (1 - saem), transform: `translateY(${(1 - e) * 40 + saem * 170}px)` }}>
        <span style={{ position: 'relative', display: 'inline-block', fontSize: tam, fontWeight: 700, lineHeight: 1.15, color: cor, whiteSpace: 'nowrap' }}>
          {t}
          <Rasura progresso={p(risco, 0.3)} cor={vermelho} semente={semente} espessura={13} />
        </span>
      </div>
    )
  }
  const pf = campos.fecho ? p(campos.tempoFecho ?? 0, 0.45, Easing.out(Easing.back(1.3))) : 0
  const lateral = left > 760

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {negada(campos.palavra1, campos.tempo1, campos.tempoRisco1, 380, 3)}
      {negada(campos.palavra2, campos.tempo2, campos.tempoRisco2, 570, 8)}
      {campos.fecho && lateral ? <div style={{ position: 'absolute', ...areaTexto, top: 470, textAlign: 'center', fontSize: tam * 1.15, fontWeight: 700, lineHeight: 1.15, color: cor, opacity: Math.min(1, pf), transform: `translateY(${(1 - pf) * 180}px)` }}>{campos.fecho}</div> : null}

      <div style={{ position: 'absolute', left, top: CHAO - h, width: w, height: h, transform: `translate(${tranco * 46}px, ${(1 - entra) * 1000}px) rotate(${ang}deg)`, transformOrigin: paraEsquerda ? '0% 100%' : '100% 100%' }}>
        {campos.imagem2 ? cartao(campos.imagem2, a2, {}) : null}
        {campos.imagem && queda < 1.3 ? cartao(campos.imagem, a1, { transform: `translate(${queda * 260}px, ${queda * queda * 2100}px) rotate(${balanca * 5 + queda * 38}deg)`, transformOrigin: '92% 8%' }) : null}
      </div>
      {campos.fecho && !lateral ? <div style={{ position: 'absolute', left: 0, right: 0, top: CHAO + 4, textAlign: 'center', fontSize: Math.min(tam, 88), fontWeight: 700, lineHeight: 1.2, color: cor, opacity: Math.min(1, pf), transform: `translateY(${(1 - pf) * 60}px)` }}>{campos.fecho}</div> : null}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
