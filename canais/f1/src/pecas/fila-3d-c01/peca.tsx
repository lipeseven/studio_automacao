import React from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'
import { embaralhado } from '../../../../../motores/remotion/base/efeitos'

// O número sobe com letras erradas e se decifra atrás do carro.
const erradas = (t: string) => Array.from(t, (x, i) => (/[\s,.]/.test(x) ? x : 'KMRNHS'[i % 6])).join('')

export const meta: MetaDaPeca = {
  nome: 'Câmera que corre de um carro ao outro',
  descricao: 'Dois carros 3D em fila no mesmo estúdio, vistos no mesmo ângulo. A câmera corre do primeiro ao segundo e cada um tem o seu número gigante atrás.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Primeiro carro' },
    modelo2: { tipo: 'modelo', rotulo: 'Segundo carro' },
    palavra1: { tipo: 'texto', rotulo: 'Número do primeiro', padrao: '' },
    palavra2: { tipo: 'texto', rotulo: 'Número do segundo', padrao: '' },
    nome1: { tipo: 'texto', rotulo: 'Tarja do primeiro', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Tarja do segundo', padrao: '' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    tempoPalavra1: { tipo: 'numero', rotulo: 'Primeiro número entra', padrao: 1 },
    tempoCorre: { tipo: 'numero', rotulo: 'Câmera corre', padrao: 3 },
    tempoPalavra2: { tipo: 'numero', rotulo: 'Segundo número entra', padrao: 4 },
    azimute: { tipo: 'numero', rotulo: 'Ângulo', padrao: 82 },
    elevacao: { tipo: 'numero', rotulo: 'Altura da câmera', padrao: 6 },
    aproximacao: { tipo: 'numero', rotulo: 'Aproximação', padrao: 1 },
    virar: { tipo: 'booleano', rotulo: 'Virar o primeiro', padrao: false },
    virar2: { tipo: 'booleano', rotulo: 'Virar o segundo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const VAO = 8 // distância entre os centros dos dois carros, em unidades da cena (o carro tem 5,6)

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const letra = escuro ? '#F4F1EA' : texto
  const corre = p(c.tempoCorre ?? 3, 1, Easing.inOut(Easing.cubic))
  const resto = interpolate(f, [0, quadros], [0, 1], K)
  const total = 5.6 + VAO
  const alvo = (VAO / 2 / total) * (1 - 2 * corre)
  const camera = {
    azimute: (c.azimute ?? 82) + resto * 5,
    elevacao: c.elevacao ?? 6,
    aproximacao: (total / 5.6) * 0.9 * (c.aproximacao ?? 1) * (1 + resto * 0.04),
    alvo: [0, 0.42, alvo] as [number, number, number],
    desvio: [0, 0.12] as [number, number],
  }
  const bloco = (palavra: string, nome: string, em: number, x: number) => {
    const k = p(em, 0.5)
    const corpo = Math.min(560, 1500 / (0.54 * Math.max(3, String(palavra ?? '').length)))
    return { atras: <div style={{ position: 'absolute', left: x, top: 60, width: 1920, textAlign: 'center', fontSize: corpo, lineHeight: 1.16, color: letra, whiteSpace: 'nowrap', opacity: k, transform: `translateY(${(1 - k) * 110}px)` }}><span style={{ position: 'relative', display: 'inline-block' }}><span style={{ visibility: 'hidden' }}>{palavra}</span><span style={{ position: 'absolute', left: 0, top: 0 }}>{embaralhado(erradas(String(palavra ?? '')), String(palavra ?? ''), interpolate(f, [em * fps, (em + 0.6) * fps], [0, 1], K), f)}</span></span></div>,
      frente: nome ? <div style={{ position: 'absolute', left: x + 90, bottom: 80, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 66, lineHeight: 1.2, padding: '8px 28px', background: destaque, color: '#fff', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - k) * 100}% 0 0)` }}>{nome}</div> : null }
  }
  const a = bloco(c.palavra1, c.nome1, c.tempoPalavra1 ?? 1, -corre * 2050)
  const b = bloco(c.palavra2, c.nome2, c.tempoPalavra2 ?? 4, (1 - corre) * 2050)
  return (
    <AbsoluteFill style={{ background: escuro ? texto : fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,.16), rgba(0,0,0,.45))' : 'linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,0) 58%, rgba(0,0,0,.1))' }} />
      {corre < 1 ? a.atras : null}
      {corre > 0 ? b.atras : null}
      <Cena3D modelos={[{ arquivo: c.modelo, z: VAO / 2, virar: !!c.virar }, { arquivo: c.modelo2, z: -VAO / 2, virar: !!c.virar2 }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      {corre < 1 ? a.frente : null}
      {corre > 0 ? b.frente : null}
    </AbsoluteFill>
  )
}
