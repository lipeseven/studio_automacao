import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Calendário que dispara com recorte livre',
  descricao: 'Um calendário mostra o tempo que o personagem acha que passou; as folhas disparam e voam por trás e pela frente de um GIF recortado, solto na página branca, até cair o tempo de verdade.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'GIF recortado', padrao: '' },
    memeAltura: { tipo: 'numero', rotulo: 'Altura do GIF (px)', padrao: 760 },
    memeX: { tipo: 'numero', rotulo: 'Posição horizontal do GIF (px)', padrao: 1060 },
    antes: { tipo: 'texto', rotulo: 'Folha inicial', padrao: 'hoje' },
    achava: { tipo: 'texto', rotulo: 'Tempo que ele achava', padrao: '1 ano' },
    tempoAchava: { tipo: 'numero', rotulo: 'Folha vira em (s)', padrao: 1.46 },
    tempoDispara: { tipo: 'numero', rotulo: 'Folhas disparam em (s)', padrao: 2.08 },
    verdade: { tipo: 'texto', rotulo: 'Tempo de verdade', padrao: 'séculos' },
    tempoVerdade: { tipo: 'numero', rotulo: 'Tempo de verdade cai em (s)', padrao: 3.08 },
  },
}

type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; memeAltura?: number; memeX?: number
  antes?: string; achava?: string; tempoAchava?: number; tempoDispara?: number; verdade?: string; tempoVerdade?: number
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CW = 620, CH = 560
const PROPORCAO = 490 / 476 // do GIF original
const VOO = 0.85 // segundos que cada folha leva até sair da tela
// A figura do GIF termina num corte reto embaixo: fica esta folga abaixo da tela para o pulo e o balanço não mostrarem o corte.
const FOLGA = 34

export function Peca({ campos, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const linear = (t: number) => t
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const ta = campos.tempoAchava ?? 1.46, td = campos.tempoDispara ?? 2.08, tv = campos.tempoVerdade ?? 3.08
  const entra = campos.esferaEntra ? P(0, 0.3) : 1

  // Calendário
  const N = 10, passo = Math.max(0.05, (tv - td) / N)
  const anos = Array.from({ length: N }, (_, i) => (i === 0 ? campos.achava ?? '' : `${[7, 19, 42, 88, 130, 175, 230, 310, 390][i - 1]} anos`))
  const folhas = [{ t: ta, txt: campos.antes ?? 'hoje' }, ...anos.map((txt, i) => ({ t: td + i * passo, txt }))]
  const visivel = T < ta ? campos.antes ?? 'hoje' : T < td ? campos.achava : anos[Math.min(N - 1, Math.floor((T - td) / passo) + 1)]
  const cai = P(tv, 0.32, peso)
  const baque = P(tv + 0.04, 0.08) * Math.exp(-Math.max(0, T - tv - 0.04) * 6)
  const chega = P(0, 0.45, peso)
  const caixa: React.CSSProperties = { position: 'absolute', left: 170, top: 340, width: CW, height: CH, transform: `translateY(${(1 - chega) * 800 + baque * 26}px) rotate(${-3 + baque * -3}deg)` }
  const face = (txt: string, grande = false): React.ReactNode => (
    <div style={{ position: 'absolute', inset: 0, background: '#FFFDF3', border: `6px solid ${cor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: grande ? 136 : 116, fontWeight: 700, lineHeight: 1.2, color: cor, whiteSpace: 'nowrap' }}>{txt}</div>
  )

  // Uma em cada três folhas passa pela frente, na altura do peito; as outras passam por trás, mais altas.
  const naFrente = (i: number) => i % 3 === 2
  const voando = (frente: boolean) => folhas.map((f, i) => {
    const q = (T - f.t) / VOO
    if (naFrente(i) !== frente || q < 0 || q >= 1) return null
    const lado = i % 2 ? 1 : -1
    const x = q * q * (1800 + (i % 4) * 90)
    const y = frente ? -Math.sin(q * 2.4) * 60 + q * q * 620 : -Math.sin(q * 2.4) * (100 + (i % 4) * 45) + q * q * 260
    const giro = q * (frente ? 42 : 70 + (i % 4) * 35) * lado
    const escala = 1 - q * (frente ? 0.45 : 0.55)
    return <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: '50% 0%', transform: `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})` }}>{face(f.txt)}</div>
  })

  // GIF: sobe com peso, balança com o vento das folhas e pula com o baque
  const altura = campos.memeAltura ?? 760
  const largura = Math.round(altura * PROPORCAO)
  const sobe = P(0, 0.45, Easing.out(Easing.back(1.2)))
  const vento = P(td, 0.35, Easing.inOut(Easing.quad)) * (1 - P(tv, 0.5, Easing.inOut(Easing.quad)))
  const inclina = vento * (0.75 + 0.45 * Math.sin((T - td) * 9))
  const pulo = Math.sin(Math.PI * P(tv + 0.1, 0.28, linear)) * 22
  const assenta = Math.sin(Math.PI * P(tv + 0.38, 0.26, linear)) * 0.022

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={caixa}>
        <div style={{ position: 'absolute', inset: 0, transform: 'translate(16px, 16px)', background: '#E2DCCF', border: `6px solid ${cor}` }} />
        {face(T >= tv ? '' : String(visivel ?? ''))}
        {T >= tv ? <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.7 - 0.7 * cai})`, opacity: Math.min(1, cai * 2) }}>{face(String(campos.verdade ?? ''), true)}</div> : null}
        {voando(false)}
      </div>

      {campos.imagem ? (
        <div style={{ position: 'absolute', left: campos.memeX ?? 1060, top: 1080 + FOLGA - altura, width: largura, height: altura, transformOrigin: '50% 100%', transform: `translateY(${(1 - sobe) * altura * 0.55 - pulo}px) rotate(${inclina}deg) scaleY(${1 - assenta})` }}>
          <Img src={staticFile(campos.imagem)} style={{ display: 'block', width: largura, height: altura, objectFit: 'contain', objectPosition: '50% 100%' }} />
        </div>
      ) : null}

      <div style={caixa}>
        {voando(true)}
        <div style={{ position: 'absolute', left: -14, right: -14, top: -52, height: 82, background: '#6B4FC0', border: `6px solid ${cor}`, borderRadius: 14 }} />
        {[0.22, 0.5, 0.78].map((k) => <div key={k} style={{ position: 'absolute', left: k * CW - 15, top: -84, width: 30, height: 78, borderRadius: 16, background: '#fff', border: `6px solid ${cor}`, boxSizing: 'border-box' }} />)}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
