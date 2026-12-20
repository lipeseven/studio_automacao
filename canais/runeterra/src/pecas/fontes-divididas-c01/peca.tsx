import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Fontes divididas',
  descricao: 'Página branca com título e esfera dividida em duas fontes (cartões lado a lado que entram pelas bordas na fala), um "≠" desenhado à mão entre elas, um bilhete de aviso inclinado que cai por cima e, no fim, a fonte escolhida ganha um círculo à mão enquanto a outra esmaece, com uma linha de conclusão embaixo. Para ressalvas, fontes que divergem e "o que eu trouxe é o que o texto oficial sustenta".',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    fonteA: { tipo: 'texto', rotulo: 'Fonte da esquerda: nome', padrao: '' },
    textoA: { tipo: 'texto', rotulo: 'Fonte da esquerda: o que ela conta', padrao: '' },
    tempoA: { tipo: 'numero', rotulo: 'Fonte da esquerda entra em (s)', padrao: 0 },
    fonteB: { tipo: 'texto', rotulo: 'Fonte da direita: nome', padrao: '' },
    textoB: { tipo: 'texto', rotulo: 'Fonte da direita: o que ela conta', padrao: '' },
    tempoB: { tipo: 'numero', rotulo: 'Fonte da direita entra em (s)', padrao: 0 },
    diferenteTempo: { tipo: 'numero', rotulo: '"≠" desenhado em (s; -1 = não)', padrao: -1 },
    aviso: { tipo: 'texto', rotulo: 'Bilhete de aviso', padrao: '' },
    avisoTempo: { tipo: 'numero', rotulo: 'Bilhete cai em (s)', padrao: 0 },
    avisoInclinacao: { tipo: 'numero', rotulo: 'Inclinação do bilhete (graus, até ±8)', padrao: -4 },
    escolha: { tipo: 'opcao', rotulo: 'Fonte escolhida', opcoes: ['nenhuma', 'esquerda', 'direita'], padrao: 'nenhuma' },
    escolhaTempo: { tipo: 'numero', rotulo: 'Escolha marcada em (s)', padrao: 0 },
    conclusao: { tipo: 'texto', rotulo: 'Linha de conclusão (embaixo)', padrao: '' },
    conclusaoTempo: { tipo: 'numero', rotulo: 'Conclusão entra em (s)', padrao: 0 },
  },
}

type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  fonteA?: string; textoA?: string; tempoA?: number
  fonteB?: string; textoB?: string; tempoB?: number
  diferenteTempo?: number
  aviso?: string; avisoTempo?: number; avisoInclinacao?: number
  escolha?: 'nenhuma' | 'esquerda' | 'direita'; escolhaTempo?: number
  conclusao?: string; conclusaoTempo?: number
}

const forte = Easing.bezier(0.16, 1, 0.3, 1)
const suave = Easing.inOut(Easing.cubic)

const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Elipse torta à mão, que passa um pouco do começo; revelada até "ate".
function elipseMao(cx: number, cy: number, rx: number, ry: number, semente: number, ate: number) {
  const a0 = -Math.PI * 0.6 + rnd(semente, 1) * 0.5
  const volta = Math.PI * 2 * (1.07 + rnd(semente, 2) * 0.06)
  const passos = 60
  const fim = Math.max(0, Math.min(1, ate))
  let d = ''
  for (let k = 0; k <= passos; k++) {
    const t = (k / passos) * fim
    const a = a0 + volta * t
    const f = 1 + (rnd(semente, 10 + Math.floor(t * 7)) - 0.5) * 0.03 + t * 0.04
    d += `${k === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rx * f).toFixed(1)} ${(cy + Math.sin(a) * ry * f).toFixed(1)} `
  }
  return d
}

const CA = { left: 170, top: 190, width: 700, height: 500 }
const CB = { left: 1050, top: 190, width: 700, height: 500 }

export function Peca({ campos, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25, curva = forte) => curva(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  const pA = prog(s(campos.tempoA), 0.26)
  const pB = prog(s(campos.tempoB), 0.26)
  const temDif = (campos.diferenteTempo ?? -1) >= 0
  const d1 = temDif ? prog(s(campos.diferenteTempo), 0.16) : 0
  const d2 = temDif ? prog(s(campos.diferenteTempo) + Math.round(0.14 * fps), 0.16) : 0
  const d3 = temDif ? prog(s(campos.diferenteTempo) + Math.round(0.28 * fps), 0.14) : 0
  const pAv = campos.aviso ? prog(s(campos.avisoTempo), 0.26) : 0
  const incAv = Math.max(-8, Math.min(8, campos.avisoInclinacao ?? -4))
  const escolha = campos.escolha ?? 'nenhuma'
  const pEsc = escolha !== 'nenhuma' ? prog(s(campos.escolhaTempo), 0.4) : 0
  const pApaga = escolha !== 'nenhuma' ? prog(s(campos.escolhaTempo), 0.7, suave) : 0
  const pConc = campos.conclusao ? prog(s(campos.conclusaoTempo), 0.25) : 0
  // Deriva lenta (cerca de 2%) dos cartões parados.
  const deriva = interpolate(frame, [0, 60 * fps], [0, 1], { extrapolateRight: 'clamp' })

  const cartao = (caixa: typeof CA, nome: string | undefined, texto: string | undefined, p: number, dir: -1 | 1, opac: number, key: string) => (
    <div key={key} style={{ position: 'absolute', ...caixa, transform: `translateX(${(1 - p) * dir * 1200 + deriva * dir * -14}px)`, opacity: opac }}>
      <div style={{ position: 'absolute', inset: 0, background: fundo, borderRadius: 16, padding: '40px 46px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div style={{ fontSize: 64, fontWeight: 700, color: cor, lineHeight: 1.1, textAlign: 'center' }}>{nome}</div>
        <div style={{ fontSize: 50, fontWeight: 700, color: cor, lineHeight: 1.2, textAlign: 'center', opacity: 0.85 }}>{texto}</div>
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 16 }} />
    </div>
  )

  const escolhida = escolha === 'esquerda' ? CA : escolha === 'direita' ? CB : null
  const esp = 9

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.fonteA || campos.textoA ? cartao(CA, campos.fonteA, campos.textoA, pA, -1, escolha === 'direita' ? 1 - 0.6 * pApaga : 1, 'a') : null}
      {campos.fonteB || campos.textoB ? cartao(CB, campos.fonteB, campos.textoB, pB, 1, escolha === 'esquerda' ? 1 - 0.6 * pApaga : 1, 'b') : null}

      {/* "≠" e círculo: traços à mão, sem recorte. */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
        <g fill="none" stroke={cor} strokeWidth={esp + 2} strokeLinecap="round" strokeLinejoin="round">
          {d1 > 0 ? <path d={caminhoDoTraco([915, 410], [1005, 404], 31, d1)} /> : null}
          {d2 > 0 ? <path d={caminhoDoTraco([915, 462], [1005, 458], 37, d2)} /> : null}
          {d3 > 0 ? <path d={caminhoDoTraco([985, 365], [935, 505], 43, d3)} /> : null}
        </g>
        {escolhida && pEsc > 0 ? (
          <path d={elipseMao(escolhida.left + escolhida.width / 2, escolhida.top + escolhida.height / 2, escolhida.width * 0.58, escolhida.height * 0.62, escolha === 'esquerda' ? 7 : 13, pEsc)} fill="none" stroke={cor} strokeWidth={esp} strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
      </svg>

      {campos.aviso ? (
        <div style={{ position: 'absolute', left: 960 - 330, top: 600, width: 660, transform: `translateY(${-(1 - pAv) * 1100}px) rotate(${incAv}deg)`, opacity: pAv > 0 ? 1 : 0 }}>
          <div style={{ background: '#FFF4B8', borderRadius: 6, padding: '30px 40px', boxShadow: '0 14px 30px rgba(0,0,0,0.22)', fontSize: 50, fontWeight: 700, color: cor, lineHeight: 1.18, textAlign: 'center' }}>{campos.aviso}</div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 6 }} />
        </div>
      ) : null}

      {campos.conclusao ? (
        <div style={{ position: 'absolute', left: 170, right: 170, top: 920, textAlign: 'center', fontSize: 66, fontWeight: 700, color: cor, lineHeight: 1.15, opacity: pConc, transform: `translateY(${(1 - pConc) * 24}px)` }}>{campos.conclusao}</div>
      ) : null}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
