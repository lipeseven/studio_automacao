import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Subida a dois',
  descricao: 'Página branca com título e esfera: a montanha num quadro largo e dois círculos com nome que a escalam por lados opostos, aos trancos, deixando a trilha pontilhada; a luz do cume acende quando a frase fala do poder. Para jornadas de duas pessoas ao mesmo destino.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte da montanha', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Montanha: zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Montanha: zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Montanha: foco X', padrao: 0.34 },
    focoY: { tipo: 'numero', rotulo: 'Montanha: foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Montanha: foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Montanha: foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte do primeiro círculo', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Círculo: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Círculo: zoom final', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Círculo: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Círculo: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Círculo: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Círculo: foco Y no fim', padrao: -1 },
    nome1: { tipo: 'texto', rotulo: 'Nome do primeiro', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Primeiro entra em (s)', padrao: 0 },
    nome2: { tipo: 'texto', rotulo: 'Nome do segundo (círculo com escudo desenhado)', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Segundo entra em (s)', padrao: 0.5 },
    tempoSobe: { tipo: 'numero', rotulo: 'Começam a subir em (s)', padrao: 1 },
    cumeX: { tipo: 'numero', rotulo: 'Cume na arte, X (0 a 1)', padrao: 0.34 },
    cumeY: { tipo: 'numero', rotulo: 'Cume na arte, Y (0 a 1)', padrao: 0.24 },
    tempoLuz: { tipo: 'numero', rotulo: 'Luz do cume acende em (s)', padrao: 2 },
  },
}

type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; imagem2?: string
  nome1?: string; tempo1?: number; nome2?: string; tempo2?: number; tempoSobe?: number; cumeX?: number; cumeY?: number; tempoLuz?: number
}
type Enq = Parameters<typeof enquadre>[0]
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq
const contorno = (r: number) =>
  Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

const W = 1580, H = 780, D = 176, PASSOS = 5

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const mont = enquadre(campos as Enq, frame, quadros, { zoomAte: 1.15, focoY: 0.4 })
  const ret = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const entra = p(0, 0.45, Easing.out(Easing.back(1.1)))

  // Subida aos trancos: cada passo arranca, cansa e para um instante.
  const ini = campos.tempoSobe ?? 1
  const dur = Math.max(1, quadros / fps - ini - 0.1)
  const subida = (atraso: number) => {
    const t = Math.max(0, Math.min(1, (T - ini - atraso) / dur)) * PASSOS
    const k = Math.min(PASSOS - 1, Math.floor(t))
    return (k + Easing.inOut(Easing.cubic)(Math.min(1, (t - k) * 1.25))) / PASSOS
  }
  const cx = (campos.cumeX ?? 0.34) * W, cy = (campos.cumeY ?? 0.24) * H
  const rotas = [
    { de: [cx - 330, H - 110], meio: [cx - 190, H * 0.62], ate: [cx - 96, cy + 150] },
    { de: [cx + 340, H - 100], meio: [cx + 230, H * 0.6], ate: [cx + 106, cy + 165] },
  ]
  const ponto = (r: (typeof rotas)[number], t: number) => ({
    x: (1 - t) * (1 - t) * r.de[0] + 2 * (1 - t) * t * r.meio[0] + t * t * r.ate[0],
    y: (1 - t) * (1 - t) * r.de[1] + 2 * (1 - t) * t * r.meio[1] + t * t * r.ate[1],
  })
  const luz = p(campos.tempoLuz ?? 2, 0.7)
  const dois = [
    { nome: campos.nome1, t: campos.tempo1 ?? 0, sub: subida(0), r: rotas[0], arte: true },
    { nome: campos.nome2, t: campos.tempo2 ?? 0.5, sub: subida(0.14), r: rotas[1], arte: false },
  ]

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 170, top: 160, width: W, height: H, transform: `translateY(${(1 - entra) * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${mont.z})`, transformOrigin: mont.origem }}>
            {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: mont.origem }} /> : null}
            <div style={{ position: 'absolute', left: cx - 260, top: cy - 300, width: 520, height: 520, opacity: luz * (0.85 + 0.15 * Math.sin(T * 6)), mixBlendMode: 'screen', background: 'radial-gradient(circle, rgba(255,250,220,0.95) 0%, rgba(255,205,90,0.55) 28%, rgba(255,190,60,0) 68%)' }} />
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
              {dois.map((d, k) => Array.from({ length: 17 }, (_, i) => i / 16).filter((t) => t < d.sub - 0.02).map((t) => {
                const q = ponto(d.r, t)
                return <circle key={`${k}-${t}`} cx={q.x} cy={q.y} r={7} fill="#fff" stroke="#111" strokeWidth={3} />
              }))}
            </svg>
            {dois.map((d, k) => {
              const e = p(d.t, 0.4, Easing.out(Easing.back(1.6)))
              if (!d.nome || e <= 0) return null
              const q = ponto(d.r, d.sub)
              const esforco = Math.sin(T * 9 + k * 2) * 2.5 * (d.sub > 0 && d.sub < 1 ? 1 : 0)
              return (
                <div key={k} style={{ position: 'absolute', left: q.x - D / 2, top: q.y - D / 2, width: D, height: D, transform: `translateY(${(1 - e) * 420}px) rotate(${esforco}deg)` }}>
                  <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: apoio }}>
                    {d.arte && campos.imagem2 ? (
                      <Img src={staticFile(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: ret.origem, transform: `scale(${ret.z})`, transformOrigin: ret.origem }} />
                    ) : (
                      <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0 }}>
                        <line x1={74} y1={96} x2={68} y2={18} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
                        <path d="M 68 8 L 61 24 L 76 23 Z" fill="#fff" />
                        <circle cx={44} cy={56} r={25} fill={apoio} stroke="#fff" strokeWidth={5} />
                        <circle cx={44} cy={56} r={9} fill="#fff" />
                      </svg>
                    )}
                  </div>
                  <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '7px solid #111' }} />
                  <div style={{ position: 'absolute', left: -140, right: -140, top: D - 26, textAlign: 'center', fontSize: 62, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(5) }}>{d.nome}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
