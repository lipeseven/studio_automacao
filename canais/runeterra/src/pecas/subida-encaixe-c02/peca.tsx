import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Subida e encaixe',
  descricao: 'Um guia (retrato em círculo) puxa por uma corda outra ficha montanha acima; no cume, uma estrela desce do alto e se encaixa nela. Ao lado, a arte e linhas que se acumulam. Para quando mortal e Aspecto se unem.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    imagem2: { tipo: 'imagem', rotulo: 'Retrato do guia' },
    tempoGuia: { tipo: 'numero', rotulo: 'Guia aparece em (s)', padrao: 1.5 },
    tempoFicha: { tipo: 'numero', rotulo: 'Ficha guiada aparece em (s)', padrao: 2.5 },
    nome: { tipo: 'texto', rotulo: 'Nome de quem é guiado', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome em (s)', padrao: 3.5 },
    tempoTopo: { tipo: 'numero', rotulo: 'Chega ao topo em (s)', padrao: 5 },
    linha1: { tipo: 'texto', rotulo: 'Linha menor', padrao: '' },
    tempoLinha1: { tipo: 'numero', rotulo: 'Linha menor em (s)', padrao: 6 },
    linha2: { tipo: 'texto', rotulo: 'Linha final', padrao: '' },
    tempoEstrela: { tipo: 'numero', rotulo: 'Estrela desce e linha final em (s)', padrao: 7 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Guia: zoom inicial', padrao: 2.5 },
    zoomAte2: { tipo: 'numero', rotulo: 'Guia: zoom final', padrao: 2.5 },
    focoX2: { tipo: 'numero', rotulo: 'Guia: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Guia: foco Y', padrao: 0.1 },
    focoXAte2: { tipo: 'numero', rotulo: 'Guia: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Guia: foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)
const peso = Easing.out(Easing.back(1.4))
const R = 74
const TRILHA: [number, number][] = [[90, 1000], [270, 850], [400, 660], [600, 440], [800, 545], [930, 720]]
const naTrilha = (s: number) => {
  const xs = TRILHA.map((p) => p[0]), ys = TRILHA.map((p) => p[1])
  const x = xs[0] + (xs[xs.length - 1] - xs[0]) * s
  return { x, y: interpolate(x, xs, ys, lim) - R - 6 }
}
const S_TOPO = (600 - 90) / 840

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, dur: number, curva: (t: number) => number = suave) => curva(interpolate(T, [t0, t0 + dur], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111', apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const c2 = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + '2']])) as CamposEnquadre
  const e1 = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.3 })
  const e2 = enquadre(c2, frame, quadros, { zoomAte: 2.5, focoY: 0.1 })
  const tg = campos.tempoGuia ?? 1.5, tfi = campos.tempoFicha ?? 2.5, tt = campos.tempoTopo ?? 5, te = campos.tempoEstrela ?? 7
  const pe = campos.esferaEntra ? P(0, 0.3) : 1
  const entra = P(0, 0.42, peso)
  // subida em três patamares, terminando no topo
  const d = Math.max(0.6, tt - tg)
  const sobe = (P(tg + 0.2, d * 0.28) + P(tg + d * 0.36, d * 0.28) + P(tg + d * 0.72, d * 0.3)) / 3
  const guia = naTrilha(0.2 + sobe * (S_TOPO + 0.24 - 0.2))
  const ficha = naTrilha(sobe * S_TOPO)
  const pg = P(tg, 0.35, peso), pf = P(tfi, 0.35, peso)
  const desce = P(te - 0.35, 0.95, Easing.out(Easing.cubic))
  const une = P(te + 0.45, 0.4, peso)
  const estrela = { x: ficha.x + Math.sin(desce * 5) * 34 * (1 - desce), y: -110 + (ficha.y + 110) * desce }
  const linhaTexto = (t: string, y: number, tam: number, p: number) => <div style={{ position: 'absolute', left: 1040, width: 840, top: y, textAlign: 'center', whiteSpace: 'nowrap', fontSize: tam, lineHeight: 1.2, fontWeight: 700, color: cor, opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 60}px)` }}>{t}</div>
  const pontas = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 22 : i % 4 ? 42 : 64; const a = (i / 16) * Math.PI * 2 - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}` }).join(' ')
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(0 ${(1 - entra) * 760})`}>
          <path d="M -20 1016 L 90 1000 L 190 905 L 270 850 L 330 742 L 400 660 L 520 520 L 600 440 L 690 505 L 800 545 L 868 640 L 930 720 L 1010 1000 L 1040 1100 L -20 1100 Z" fill="#E6E7F0" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
          <path d="M 520 520 L 560 575 L 598 530 L 640 590 L 690 505 L 600 440 Z" fill="#fff" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
          <path d="M 340 850 L 420 800 L 460 870 M 640 720 L 720 680 L 750 760 M 520 960 L 600 910" fill="none" stroke="#9a9db0" strokeWidth={6} strokeLinecap="round" />
        </g>
        {pf > 0 ? <path d={`M ${ficha.x} ${ficha.y} Q ${(ficha.x + guia.x) / 2} ${(ficha.y + guia.y) / 2 + 60 + Math.sin(T * 4) * 14} ${guia.x} ${guia.y}`} fill="none" stroke="#8a6a3c" strokeWidth={9} strokeLinecap="round" opacity={Math.min(1, pf)} /> : null}
        {T >= tfi ? (
          <g transform={`translate(${ficha.x} ${ficha.y}) scale(${pf + Math.sin(Math.PI * Math.min(1, une)) * 0.18})`}>
            <circle r={R} fill={une > 0 ? apoio : '#fff'} fillOpacity={une > 0 ? Math.min(1, une) : 1} stroke={cor} strokeWidth={8} />
            <g stroke={une > 0.5 ? '#fff' : cor} strokeWidth={8} strokeLinecap="round" fill="none" opacity={1 - Math.min(1, une)}>
              <circle cx={2} cy={-28} r={13} />
              <path d="M 0 -14 L -4 16 L -20 44 M -4 16 L 18 40 M 0 -4 L 24 -14 M 0 -4 L -22 8 M 30 -30 L 28 44" />
            </g>
          </g>
        ) : null}
        {T >= te - 0.35 ? (
          <g transform={`translate(${estrela.x} ${estrela.y}) rotate(${(1 - desce) * -120 + Math.sin(T * 2) * 5})`}>
            <polygon points={pontas} fill="#ffd45c" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
          </g>
        ) : null}
      </svg>
      {campos.imagem2 && T >= tg ? (
        <div style={{ position: 'absolute', left: guia.x - R, top: guia.y - R, width: R * 2, height: R * 2, transform: `scale(${pg})` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: '50%' }}>
            <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e2.origem, transform: `scale(${e2.z})`, transformOrigin: e2.origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `8px solid ${cor}`, borderRadius: '50%' }} />
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: 1060, top: 160, width: 800, height: 420, transform: `translateX(${(1 - entra) * 950}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e1.origem, transform: `scale(${e1.z})`, transformOrigin: e1.origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      {linhaTexto(campos.nome ?? '', 620, 110, P(campos.tempoNome ?? 3.5, 0.4, peso))}
      {linhaTexto(campos.linha1 ?? '', 770, 56, P(campos.tempoLinha1 ?? 6, 0.4, peso))}
      {linhaTexto(campos.linha2 ?? '', 845, 74, P(te, 0.4, peso))}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div>
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe, transform: `scale(${0.7 + 0.3 * pe})`, transformOrigin: '0 0' }} /> : null}
    </AbsoluteFill>
  )
}
