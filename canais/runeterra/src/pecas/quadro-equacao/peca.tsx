import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

export const meta: MetaDaPeca = {
  nome: 'Quadro de equação',
  descricao: 'Página branca com título e esfera: arte num quadro de um lado e, do outro, uma equação montada termo a termo na fala. Cada termo pode ser rasurado e receber um valor novo escrito acima dele, sem mexer no resto (a conta que é refeita). Linha de conclusão opcional embaixo. Para "fez a conta e mudou o número", lógica fria, causa e efeito.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado da arte', opcoes: ['esquerda', 'direita'], padrao: 'esquerda' },
    largura: { tipo: 'numero', rotulo: 'Largura da arte (0 a 1 da página)', padrao: 0.44 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial da arte', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final da arte', padrao: 1.04 },
    rotulo: { tipo: 'texto', rotulo: 'Legenda embaixo da arte', padrao: '' },
    rotuloTempo: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    termo1: { tipo: 'texto', rotulo: 'Termo 1', padrao: '' },
    tempo1: { tipo: 'numero', rotulo: 'Termo 1 entra em (s)', padrao: 0 },
    rasura1: { tipo: 'numero', rotulo: 'Termo 1 rasurado em (s; -1 = não)', padrao: -1 },
    novo1: { tipo: 'texto', rotulo: 'Termo 1: valor novo', padrao: '' },
    termo2: { tipo: 'texto', rotulo: 'Termo 2', padrao: '' },
    tempo2: { tipo: 'numero', rotulo: 'Termo 2 entra em (s)', padrao: 0 },
    rasura2: { tipo: 'numero', rotulo: 'Termo 2 rasurado em (s; -1 = não)', padrao: -1 },
    novo2: { tipo: 'texto', rotulo: 'Termo 2: valor novo', padrao: '' },
    termo3: { tipo: 'texto', rotulo: 'Termo 3', padrao: '' },
    tempo3: { tipo: 'numero', rotulo: 'Termo 3 entra em (s)', padrao: 0 },
    rasura3: { tipo: 'numero', rotulo: 'Termo 3 rasurado em (s; -1 = não)', padrao: -1 },
    novo3: { tipo: 'texto', rotulo: 'Termo 3: valor novo', padrao: '' },
    termo4: { tipo: 'texto', rotulo: 'Termo 4', padrao: '' },
    tempo4: { tipo: 'numero', rotulo: 'Termo 4 entra em (s)', padrao: 0 },
    rasura4: { tipo: 'numero', rotulo: 'Termo 4 rasurado em (s; -1 = não)', padrao: -1 },
    novo4: { tipo: 'texto', rotulo: 'Termo 4: valor novo', padrao: '' },
    termo5: { tipo: 'texto', rotulo: 'Termo 5', padrao: '' },
    tempo5: { tipo: 'numero', rotulo: 'Termo 5 entra em (s)', padrao: 0 },
    rasura5: { tipo: 'numero', rotulo: 'Termo 5 rasurado em (s; -1 = não)', padrao: -1 },
    novo5: { tipo: 'texto', rotulo: 'Termo 5: valor novo', padrao: '' },
    conclusao: { tipo: 'texto', rotulo: 'Linha de conclusão (embaixo)', padrao: '' },
    conclusaoTempo: { tipo: 'numero', rotulo: 'Conclusão entra em (s)', padrao: 0 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho dos termos (px)', padrao: 92 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita'; largura?: number; entradaImagem?: Dir
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number; rotulo?: string; rotuloTempo?: number
  termo1?: string; tempo1?: number; rasura1?: number; novo1?: string
  termo2?: string; tempo2?: number; rasura2?: number; novo2?: string
  termo3?: string; tempo3?: number; rasura3?: number; novo3?: string
  termo4?: string; tempo4?: number; rasura4?: number; novo4?: string
  termo5?: string; tempo5?: number; rasura5?: number; novo5?: string
  conclusao?: string; conclusaoTempo?: number; tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number, dist: number) {
  const r = (1 - p) * dist
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return 'none'
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 92

  const W = X1 - X0
  const wi = Math.round(W * Math.min(0.7, Math.max(0.25, campos.largura ?? 0.44)))
  const direita = campos.lado === 'direita'
  const caixaI = { left: direita ? X1 - wi : X0, top: Y0, width: wi, height: Y1 - Y0 }
  const caixaE = { left: direita ? X0 : X0 + wi + 40, top: Y0, width: W - wi - 40, height: Y1 - Y0 + 60 }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  const termos = [
    { t: campos.termo1, q: campos.tempo1, x: campos.rasura1, n: campos.novo1 },
    { t: campos.termo2, q: campos.tempo2, x: campos.rasura2, n: campos.novo2 },
    { t: campos.termo3, q: campos.tempo3, x: campos.rasura3, n: campos.novo3 },
    { t: campos.termo4, q: campos.tempo4, x: campos.rasura4, n: campos.novo4 },
    { t: campos.termo5, q: campos.tempo5, x: campos.rasura5, n: campos.novo5 },
  ].filter((t) => t.t)
  const pRot = campos.rotulo ? prog(s(campos.rotuloTempo), 0.22) : 0
  const pConc = campos.conclusao ? prog(s(campos.conclusaoTempo), 0.25) : 0

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...caixaI, transform: desloc(campos.entradaImagem, pI, 1200) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}
      {campos.rotulo ? (
        <div style={{ position: 'absolute', left: caixaI.left, width: caixaI.width, top: Y1 + 18, textAlign: 'center', fontSize: 54, fontWeight: 700, color: cor, opacity: pRot, transform: `translateY(${(1 - pRot) * 20}px)` }}>{campos.rotulo}</div>
      ) : null}

      {/* Equação: todos os termos ocupam o lugar desde o começo (sem reflow); só a opacidade muda. */}
      <div style={{ position: 'absolute', ...caixaE, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: tam * 0.35, rowGap: tam * 1.05, paddingTop: tam * 0.8 }}>
          {termos.map((t, i) => {
            const p = prog(s(t.q), 0.22)
            const temRasura = (t.x ?? -1) >= 0
            const r = temRasura ? prog(s(t.x), 0.3) : 0
            const pn = temRasura && t.n ? prog(s(t.x) + Math.round(0.3 * fps), 0.24) : 0
            return (
              <div key={i} style={{ position: 'relative', fontSize: tam, fontWeight: 700, color: cor, lineHeight: 1.1, whiteSpace: 'nowrap', opacity: p, transform: `translateY(${(1 - p) * 26}px)` }}>
                {t.t}
                <Rasura progresso={r} cor={cor} semente={i * 7 + (t.t?.length ?? 1) + 3} espessura={Math.max(8, tam * 0.11)} />
                {t.n ? (
                  <div style={{ position: 'absolute', left: '50%', bottom: '96%', fontSize: tam * 0.72, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: pn, transform: `translate(-50%, ${(1 - pn) * 18}px)` }}>{t.n}</div>
                ) : null}
              </div>
            )
          })}
        </div>
        {campos.conclusao ? (
          <div style={{ marginTop: tam * 0.9, fontSize: tam * 0.62, fontWeight: 700, color: cor, textAlign: 'center', lineHeight: 1.2, opacity: pConc, transform: `translateY(${(1 - pConc) * 22}px)` }}>{campos.conclusao}</div>
        ) : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
