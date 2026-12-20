import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Ficha de arquivo',
  descricao: 'Cartão de registro na página branca (título do capítulo e esfera em cima): cabeçalho, citação oficial com trecho em vermelho sincronizado e até três campos que entram na fala, podem ser rasurados (com valor novo ao lado) e receber carimbo. Para registros incertos, arquivos perdidos e fontes que divergem.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    cabecalho: { tipo: 'texto', rotulo: 'Cabeçalho da ficha', padrao: 'REGISTRO' },
    citacao: { tipo: 'texto', rotulo: 'Citação oficial', padrao: '' },
    citacaoTempo: { tipo: 'numero', rotulo: 'Citação entra em (s)', padrao: 0 },
    destaque: { tipo: 'texto', rotulo: 'Trecho da citação em vermelho', padrao: '' },
    destaqueTempo: { tipo: 'numero', rotulo: 'Vermelho entra em (s)', padrao: 0 },
    campo1Rotulo: { tipo: 'texto', rotulo: 'Campo 1: nome', padrao: '' },
    campo1Valor: { tipo: 'texto', rotulo: 'Campo 1: valor', padrao: '' },
    campo1Tempo: { tipo: 'numero', rotulo: 'Campo 1 entra em (s)', padrao: 0 },
    campo1Rasura: { tipo: 'numero', rotulo: 'Campo 1 rasurado em (s; -1 = não)', padrao: -1 },
    campo1Novo: { tipo: 'texto', rotulo: 'Campo 1: valor depois da rasura', padrao: '' },
    campo2Rotulo: { tipo: 'texto', rotulo: 'Campo 2: nome', padrao: '' },
    campo2Valor: { tipo: 'texto', rotulo: 'Campo 2: valor', padrao: '' },
    campo2Tempo: { tipo: 'numero', rotulo: 'Campo 2 entra em (s)', padrao: 0 },
    campo2Rasura: { tipo: 'numero', rotulo: 'Campo 2 rasurado em (s; -1 = não)', padrao: -1 },
    campo2Novo: { tipo: 'texto', rotulo: 'Campo 2: valor depois da rasura', padrao: '' },
    campo3Rotulo: { tipo: 'texto', rotulo: 'Campo 3: nome', padrao: '' },
    campo3Valor: { tipo: 'texto', rotulo: 'Campo 3: valor', padrao: '' },
    campo3Tempo: { tipo: 'numero', rotulo: 'Campo 3 entra em (s)', padrao: 0 },
    campo3Rasura: { tipo: 'numero', rotulo: 'Campo 3 rasurado em (s; -1 = não)', padrao: -1 },
    campo3Novo: { tipo: 'texto', rotulo: 'Campo 3: valor depois da rasura', padrao: '' },
    carimbo1: { tipo: 'texto', rotulo: 'Carimbo 1', padrao: '' },
    carimbo1Tempo: { tipo: 'numero', rotulo: 'Carimbo 1 em (s)', padrao: 0 },
    carimbo1Campo: { tipo: 'numero', rotulo: 'Carimbo 1 sobre o campo (1 a 3)', padrao: 1 },
    carimbo2: { tipo: 'texto', rotulo: 'Carimbo 2', padrao: '' },
    carimbo2Tempo: { tipo: 'numero', rotulo: 'Carimbo 2 em (s)', padrao: 0 },
    carimbo2Campo: { tipo: 'numero', rotulo: 'Carimbo 2 sobre o campo (1 a 3)', padrao: 2 },
  },
}

type Campos = {
  titulo?: string; esfera?: string; cabecalho?: string
  citacao?: string; citacaoTempo?: number; destaque?: string; destaqueTempo?: number
  campo1Rotulo?: string; campo1Valor?: string; campo1Tempo?: number; campo1Rasura?: number; campo1Novo?: string
  campo2Rotulo?: string; campo2Valor?: string; campo2Tempo?: number; campo2Rasura?: number; campo2Novo?: string
  campo3Rotulo?: string; campo3Valor?: string; campo3Tempo?: number; campo3Rasura?: number; campo3Novo?: string
  carimbo1?: string; carimbo1Tempo?: number; carimbo1Campo?: number
  carimbo2?: string; carimbo2Tempo?: number; carimbo2Campo?: number
}

const forte = Easing.bezier(0.16, 1, 0.3, 1)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'

  const pCartao = prog(0, 0.28)

  const linhas = [
    { r: campos.campo1Rotulo, v: campos.campo1Valor, t: campos.campo1Tempo, x: campos.campo1Rasura, n: campos.campo1Novo },
    { r: campos.campo2Rotulo, v: campos.campo2Valor, t: campos.campo2Tempo, x: campos.campo2Rasura, n: campos.campo2Novo },
    { r: campos.campo3Rotulo, v: campos.campo3Valor, t: campos.campo3Tempo, x: campos.campo3Rasura, n: campos.campo3Novo },
  ]
  const carimbos = [
    { texto: campos.carimbo1, t: campos.carimbo1Tempo, c: campos.carimbo1Campo ?? 1 },
    { texto: campos.carimbo2, t: campos.carimbo2Tempo, c: campos.carimbo2Campo ?? 2 },
  ].filter((c) => c.texto)

  const citacao = campos.citacao ?? ''
  const iDest = campos.destaque ? citacao.indexOf(campos.destaque) : -1
  const vermelho = frame >= s(campos.destaqueTempo)
  const pCit = prog(s(campos.citacaoTempo), 0.22)

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {/* Cartão de registro */}
      <div style={{ position: 'absolute', left: 170, top: 150, width: 1580, height: 880, transform: `translateY(${(1 - pCartao) * 1000}px)` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 16, overflow: 'hidden', background: fundo }}>
          <div style={{ position: 'absolute', inset: 0, padding: '46px 80px', display: 'flex', flexDirection: 'column', gap: 26 }}>
            <div style={{ fontSize: 46, fontWeight: 700, color: cor, letterSpacing: 6, opacity: 0.75 }}>{campos.cabecalho}</div>
            {citacao ? (
              <div style={{ fontSize: 62, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pCit, transform: `translateY(${(1 - pCit) * 24}px)` }}>
                “{iDest >= 0 ? (
                  <>
                    {citacao.slice(0, iDest)}
                    <span style={{ color: vermelho ? corDestaque : cor }}>{campos.destaque}</span>
                    {citacao.slice(iDest + (campos.destaque as string).length)}
                  </>
                ) : citacao}”
              </div>
            ) : null}
            {linhas.map((l, i) => {
              if (!l.r && !l.v) return null
              const p = prog(s(l.t), 0.22)
              const rasura = (l.x ?? -1) >= 0 ? prog(s(l.x), 0.3) : 0
              const novo = (l.x ?? -1) >= 0 && l.n ? prog(s(l.x) + Math.round(0.3 * fps), 0.22) : 0
              return (
                <div key={i} style={{ position: 'relative', opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
                  <div style={{ fontSize: 38, fontWeight: 700, color: cor, opacity: 0.55 }}>{l.r}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 36 }}>
                    <div style={{ position: 'relative', fontSize: 60, fontWeight: 700, color: cor }}>
                      {l.v}
                      <Rasura progresso={rasura} cor={cor} semente={i * 5 + (l.v?.length ?? 1) + 11} espessura={18} />
                    </div>
                    {l.n ? <div style={{ fontSize: 60, fontWeight: 700, color: cor, opacity: novo, transform: `translateX(${(1 - novo) * 30}px)` }}>{l.n}</div> : null}
                  </div>
                  {carimbos.filter((c) => c.c === i + 1).map((c, k) => {
                    const pc = prog(s(c.t), 0.2)
                    return (
                      <div key={k} style={{ position: 'absolute', right: 10 + k * 60, top: -30, fontSize: 108, fontWeight: 700, color: cor, border: `10px double ${cor}`, borderRadius: 16, padding: '6px 38px', letterSpacing: 6, transform: `rotate(${k % 2 ? 5 : -7}deg) scale(${1.25 - 0.25 * pc})`, opacity: pc, background: fundo }}>
                        {c.texto}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 16 }} />
      </div>

      {/* Título e esfera do capítulo */}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
