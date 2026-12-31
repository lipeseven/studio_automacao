import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Troca de arte no mesmo quadro',
  descricao: 'Continua a cena anterior sem remontar a página: o quadro já está na tela, o texto ao lado dá lugar a um nome e, na palavra, uma sombra desce por dentro do quadro e revela outra arte. Para ligar quem já está na tela a quem está por trás dele.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    texto1: txt('Texto que já estava na tela: linha 1'),
    texto2: txt('Texto que já estava na tela: linha 2'),
    tamanhoTexto: num('Tamanho do texto que já estava', 138),
    tempoSaiTexto: num('O texto antigo começa a sair em (s)', 0),
    imagem: { tipo: 'imagem', rotulo: 'Arte que já está no quadro', padrao: '' },
    zoomDe: num('Arte 1: zoom inicial', 1.14), zoomAte: num('Arte 1: zoom final', 1.24), focoX: num('Arte 1: foco X', 0.5), focoY: num('Arte 1: foco Y', 0.3), focoXAte: num('Arte 1: foco X no fim', -1), focoYAte: num('Arte 1: foco Y no fim', -1),
    nome1: txt('Nome da primeira arte'),
    tamanhoNome1: num('Tamanho do primeiro nome', 190),
    tempoNome1: num('O primeiro nome entra em (s)', 0.6),
    tempoSaiNome1: num('O primeiro nome começa a sair em (s)', 1.2),
    imagem2: { tipo: 'imagem', rotulo: 'Arte revelada', padrao: '' },
    zoomDe2: num('Arte 2: zoom inicial', 1), zoomAte2: num('Arte 2: zoom final', 1.25), focoX2: num('Arte 2: foco X', 0.5), focoY2: num('Arte 2: foco Y', 0.4), focoXAte2: num('Arte 2: foco X no fim', -1), focoYAte2: num('Arte 2: foco Y no fim', -1),
    tempoTroca: num('A sombra começa a descer em (s)', 1.7),
    duracaoTroca: num('Duração da troca (s)', 0.85),
    corSombra: { tipo: 'cor', rotulo: 'Cor da sombra', padrao: '#17132B' },
    nome2a: txt('Nome da arte revelada: linha 1'), tempoNome2a: num('Linha 1 do nome entra em (s)', 1.7),
    nome2b: txt('Nome da arte revelada: linha 2'), tempoNome2b: num('Linha 2 do nome entra em (s)', 2.2),
    tamanhoNome2: num('Tamanho do nome revelado', 138),
    complemento: txt('Complemento embaixo do nome'), tempoComplemento: num('O complemento entra em (s)', 3),
    tamanhoComplemento: num('Tamanho do complemento', 76),
    quadroX: num('Quadro: esquerda (px)', 850), quadroY: num('Quadro: topo (px)', 180), larguraQuadro: num('Quadro: largura (px)', 930), alturaQuadro: num('Quadro: altura (px)', 800),
    textoX: num('Coluna de texto: esquerda (px)', 60), larguraTexto: num('Coluna de texto: largura (px)', 760),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const suave = Easing.inOut(Easing.cubic)

// Contorno irregular da sombra: varia no máximo 50 px e ondula com o tempo.
const onda = (x: number, T: number, s: number) => Math.sin(x / 97 + T * 3 + s) * 22 + Math.sin(x / 41 - T * 5 + s * 2) * 10 + Math.sin(x / 190 + s * 3) * 18

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const L = campos.quadroX ?? 850, A = campos.quadroY ?? 180, W = campos.larguraQuadro ?? 930, H = campos.alturaQuadro ?? 800
  const tx = campos.textoX ?? 60, tw = campos.larguraTexto ?? 760
  const meio = A + H / 2
  const tt = campos.tempoTroca ?? 1.7, dt = Math.max(0.2, campos.duracaoTroca ?? 0.85)

  // A primeira câmera termina junto com a troca; a segunda começa com ela.
  const arte1 = enquadre(campos, frame, Math.min(quadros, Math.round((tt + dt) * fps)), { zoomAte: 1.24, focoY: 0.3 })
  const arte2 = enquadre({
    zoomDe: campos.zoomDe2, zoomAte: campos.zoomAte2, focoX: campos.focoX2, focoY: campos.focoY2, focoXAte: campos.focoXAte2, focoYAte: campos.focoYAte2,
    temposEnquadre: campos.temposEnquadre2, pontosEnquadre: campos.pontosEnquadre2,
  }, frame, quadros, { zoomAte: 1.25, focoY: 0.4 }, Math.round(tt * fps))

  // Sombra: a borda da frente encobre a arte 1 e a de trás, atrasada, descobre a arte 2.
  const p = interpolate(T, [tt, tt + dt], [0, 1], lim)
  const anda = (de: number, ate: number) => Easing.inOut(Easing.quad)(interpolate(p, [de, ate], [0, 1], lim))
  const frente = -140 + anda(0, 0.65) * (H + 400)
  const tras = -200 + anda(0.3, 1) * (H + 340)
  const xs = Array.from({ length: Math.ceil((W + 400) / 30) + 1 }, (_, i) => -200 + i * 30)
  const borda = (y: number, s: number) => xs.map((x) => `${x} ${(y + onda(x, T, s)).toFixed(1)}`)
  const sombra = `M ${borda(tras, 0).join(' L ')} L ${borda(frente, 1.7).reverse().join(' L ')} Z`
  // O recorte da arte 2 fica dentro da parte opaca da sombra, então a emenda nunca aparece.
  const recorte = `polygon(-200px -400px, ${W + 230}px -400px, ${xs.slice().reverse().map((x) => `${x}px ${(tras + 110 + onda(x, T, 0)).toFixed(1)}px`).join(', ')})`
  const luz = 0.5 + 0.5 * P(tt + dt * 0.45, 0.9, Easing.inOut(Easing.quad))

  const cabe = (tam: number, ...ts: string[]) => Math.min(tam, tw / (0.62 * Math.max(1, ...ts.map((t) => (t ?? '').length))))
  const base: React.CSSProperties = { position: 'absolute', left: tx, width: tw, textAlign: 'center', lineHeight: 1.25, fontWeight: 700, color: cor }

  const antigo = (t: string, top: number) => {
    const s = P(campos.tempoSaiTexto ?? 0, 0.7, suave)
    return t && s < 1 ? <div style={{ ...base, top, fontSize: campos.tamanhoTexto ?? 138, whiteSpace: 'nowrap', opacity: 1 - s, transform: `translateY(${s * 46}px)` }}>{t}</div> : null
  }
  const entra = (t: string, t0: number, top: number, tam: number, de: number, quebra = false) => {
    if (!t || T < t0) return null
    const e = P(t0, 0.5, Easing.out(Easing.back(1.25)))
    return <div style={{ ...base, top, fontSize: tam, whiteSpace: quebra ? 'normal' : 'nowrap', textWrap: 'balance', opacity: P(t0, 0.28), transform: `translateY(${(1 - e) * de}px)` } as React.CSSProperties}>{t}</div>
  }

  const tam1 = cabe(campos.tamanhoNome1 ?? 190, campos.nome1)
  const sai1 = P(campos.tempoSaiNome1 ?? 1.2, 0.65, suave)
  const tam2 = cabe(campos.tamanhoNome2 ?? 138, campos.nome2a, campos.nome2b)
  const linha2 = tam2 * 1.25
  const topo2 = campos.nome2b ? meio - linha2 - 10 : meio - linha2 / 2
  const fim2 = topo2 + linha2 * (campos.nome2b ? 2 : 1)
  const foto = (src: string, c: { z: number; origem: string }) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.origem, transform: `scale(${c.z})`, transformOrigin: c.origem }} />

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {antigo(campos.texto1, meio - 180)}
      {antigo(campos.texto2, meio - 10)}
      {sai1 < 1 ? (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - sai1, transform: `translateY(${sai1 * 46}px)` }}>
          {entra(campos.nome1, campos.tempoNome1 ?? 0.6, meio - 10 - tam1 * 0.625, tam1, -70)}
        </div>
      ) : null}
      {entra(campos.nome2a, campos.tempoNome2a ?? 1.7, topo2, tam2, -90)}
      {entra(campos.nome2b, campos.tempoNome2b ?? 2.2, topo2 + linha2, tam2, -70)}
      {entra(campos.complemento, campos.tempoComplemento ?? 3, fim2 + 16, campos.tamanhoComplemento ?? 76, 50, true)}

      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
          {campos.imagem && (p < 1 || !campos.imagem2) ? <div style={{ position: 'absolute', inset: 0 }}>{foto(campos.imagem, arte1)}</div> : null}
          {campos.imagem2 ? (
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', visibility: p > 0 ? 'visible' : 'hidden', clipPath: p < 1 ? recorte : undefined, filter: luz < 1 ? `brightness(${luz})` : undefined }}>{foto(campos.imagem2, arte2)}</div>
          ) : null}
          {campos.imagem2 && p > 0 && p < 1 ? (
            <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              <defs>
                <filter id="sombra-macia" filterUnits="userSpaceOnUse" x={-300} y={-500} width={W + 600} height={H + 1000}><feGaussianBlur stdDeviation={26} /></filter>
              </defs>
              <path d={sombra} fill={campos.corSombra || identidade.paleta.apoio || '#17132B'} filter="url(#sombra-macia)" />
            </svg>
          ) : null}
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
