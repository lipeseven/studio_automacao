import React from 'react'
import { AbsoluteFill, AnimatedImage, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Calendário com meme animado',
  descricao: 'Um calendário mostra o tempo que o personagem acha que passou; as folhas disparam por trás de um meme animado, recortado na página branca, até cair o tempo de verdade.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Meme (GIF animado)', padrao: '' },
    imagemReserva: { tipo: 'imagem', rotulo: 'Imagem parada de reserva', padrao: '' },
    memeAltura: { tipo: 'numero', rotulo: 'Altura do meme (px)', padrao: 760 },
    memeX: { tipo: 'numero', rotulo: 'Posição horizontal do meme (px)', padrao: 1060 },
    antes: { tipo: 'texto', rotulo: 'Folha inicial', padrao: 'hoje' },
    achava: { tipo: 'texto', rotulo: 'Tempo que ele achava', padrao: '' },
    tempoAchava: { tipo: 'numero', rotulo: 'Folha vira em (s)', padrao: 1.4 },
    tempoDispara: { tipo: 'numero', rotulo: 'Folhas disparam em (s)', padrao: 2.1 },
    verdade: { tipo: 'texto', rotulo: 'Tempo de verdade', padrao: '' },
    tempoVerdade: { tipo: 'numero', rotulo: 'Tempo de verdade cai em (s)', padrao: 3.1 },
  },
}

type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; imagemReserva?: string; memeAltura?: number; memeX?: number
  antes?: string; achava?: string; tempoAchava?: number; tempoDispara?: number; verdade?: string; tempoVerdade?: number
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CW = 620, CH = 560
const PROPORCAO = 490 / 476 // do GIF original

export function Peca({ campos, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const ta = campos.tempoAchava ?? 1.4, td = campos.tempoDispara ?? 2.1, tv = campos.tempoVerdade ?? 3.1
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const N = 10, passo = Math.max(0.05, (tv - td) / N)
  const anos = Array.from({ length: N }, (_, i) => (i === 0 ? campos.achava ?? '' : `${[7, 19, 42, 88, 130, 175, 230, 310, 390][i - 1]} anos`))
  const folhas = [{ t: ta, txt: campos.antes ?? 'hoje' }, ...anos.map((txt, i) => ({ t: td + i * passo, txt }))]
  const visivel = T < ta ? campos.antes ?? 'hoje' : T < td ? campos.achava : anos[Math.min(N - 1, Math.floor((T - td) / passo) + 1)]
  const cai = P(tv, 0.32, peso)
  const baque = T > tv ? Math.exp(-(T - tv) * 6) : 0
  const chega = P(0, 0.45, peso)
  const face = (txt: string, grande = false): React.ReactNode => (
    <div style={{ position: 'absolute', inset: 0, background: '#FFFDF3', border: `6px solid ${cor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: grande ? 136 : 116, fontWeight: 700, lineHeight: 1, color: cor, whiteSpace: 'nowrap' }}>{txt}</div>
  )

  // O meme sobe sem passar do alvo e só se achata pelo pé: a figura é cortada embaixo e o corte nunca pode aparecer.
  const altura = campos.memeAltura ?? 760
  const largura = Math.round(altura * PROPORCAO)
  const sobe = P(0.05, 0.5)
  const achata = 1 - 0.035 * baque * P(tv, 0.08)
  const meme = campos.imagem || campos.imagemReserva
  const estiloMeme: React.CSSProperties = { display: 'block', width: largura, height: altura }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 170, top: 340, width: CW, height: CH, transform: `translateY(${(1 - chega) * 800 + baque * 26}px) rotate(${-3 + baque * -3}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: 'translate(16px, 16px)', background: '#E2DCCF', border: `6px solid ${cor}` }} />
        {face(T >= tv ? '' : String(visivel ?? ''))}
        {T >= tv ? <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.7 - 0.7 * cai})`, opacity: Math.min(1, cai * 2) }}>{face(String(campos.verdade ?? ''), true)}</div> : null}
        {folhas.map((f, i) => {
          const q = (T - f.t) / 0.75
          if (q < 0 || q > 1) return null
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: '50% 0%', opacity: Math.min(1, (1 - q) * 3), transform: `translate(${q * q * (1050 + (i % 3) * 170)}px, ${-Math.sin(q * 2.4) * (230 + (i % 4) * 60) + q * q * 330}px) rotate(${q * (90 + (i % 3) * 60) * (i % 2 ? 1 : -1)}deg) scale(${1 - q * 0.45})` }}>{face(f.txt)}</div>
          )
        })}
        <div style={{ position: 'absolute', left: -14, right: -14, top: -52, height: 82, background: '#6B4FC0', border: `6px solid ${cor}`, borderRadius: 14 }} />
        {[0.22, 0.5, 0.78].map((k) => <div key={k} style={{ position: 'absolute', left: k * CW - 15, top: -84, width: 30, height: 78, borderRadius: 16, background: '#fff', border: `6px solid ${cor}`, boxSizing: 'border-box' }} />)}
      </div>
      {meme ? (
        <div style={{ position: 'absolute', left: campos.memeX ?? 1060, bottom: -4, width: largura, height: altura, transformOrigin: '50% 100%', transform: `translateY(${(1 - sobe) * (altura + 40)}px) scaleY(${achata})` }}>
          {/\.gif$/i.test(meme)
            ? <AnimatedImage src={staticFile(meme)} width={largura} height={altura} fit="contain" loopBehavior="loop" playbackRate={1} style={estiloMeme} />
            : <Img src={staticFile(meme)} style={{ ...estiloMeme, objectFit: 'contain', objectPosition: '50% 100%' }} />}
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
