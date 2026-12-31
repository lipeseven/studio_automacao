import React from 'react'
import { AbsoluteFill, Easing, interpolate, interpolateColors, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Degraus gigantes na cor da equipe',
  descricao: 'Página clara com até três posições gigantes em escada, atrás de um modelo 3D. A câmera sobe um degrau por palavra e a página inteira se tinge, por igual, com a cor da equipe. O degrau ainda não conquistado fica só em contorno.',
  motor: 'remotion',
  campos: {
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    numero1: { tipo: 'texto', rotulo: 'Primeiro degrau', padrao: '3º' },
    numero2: { tipo: 'texto', rotulo: 'Segundo degrau', padrao: '2º' },
    numero3: { tipo: 'texto', rotulo: 'Terceiro degrau', padrao: '1º' },
    estilo1: { tipo: 'opcao', rotulo: 'Letra do primeiro', padrao: 'solido', opcoes: ['solido', 'contorno'] },
    estilo2: { tipo: 'opcao', rotulo: 'Letra do segundo', padrao: 'solido', opcoes: ['solido', 'contorno'] },
    estilo3: { tipo: 'opcao', rotulo: 'Letra do terceiro', padrao: 'contorno', opcoes: ['solido', 'contorno'] },
    tempo1: { tipo: 'numero', rotulo: 'Primeiro degrau entra', padrao: 0 },
    tempo2: { tipo: 'numero', rotulo: 'Câmera sobe ao segundo', padrao: 1 },
    tempo3: { tipo: 'numero', rotulo: 'Câmera sobe ao terceiro', padrao: 2 },
    subida: { tipo: 'numero', rotulo: 'Duração da subida (s)', padrao: 0.65 },
    antecipa: { tipo: 'numero', rotulo: 'Adiantar a subida (s)', padrao: 0.15 },
    fundoDe: { tipo: 'cor', rotulo: 'Página no começo', padrao: '#FAF9F7' },
    fundoAte: { tipo: 'cor', rotulo: 'Página no fim', padrao: '#F3CFD2' },
    tempoTinta: { tipo: 'numero', rotulo: 'Página começa a tingir', padrao: 0 },
    tempoTintaFim: { tipo: 'numero', rotulo: 'Página termina de tingir', padrao: 3 },
    corNumero: { tipo: 'cor', rotulo: 'Cor do número sólido', padrao: '#17191C' },
    corContorno: { tipo: 'cor', rotulo: 'Cor do contorno', padrao: '#C8102E' },
    preenchimento: { tipo: 'numero', rotulo: 'Cor dentro do contorno', padrao: 0.2 },
    corFio: { tipo: 'cor', rotulo: 'Cor do fio do degrau', padrao: '#5E6B73' },
    corpo: { tipo: 'numero', rotulo: 'Tamanho do número', padrao: 680 },
    baseNumero: { tipo: 'numero', rotulo: 'Altura da base do número', padrao: 730 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: -84 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: -68 },
    elevacao: { tipo: 'numero', rotulo: 'Altura da câmera', padrao: 5 },
    aproximacao: { tipo: 'numero', rotulo: 'Aproximação', padrao: 0.92 },
    modeloBaixo: { tipo: 'numero', rotulo: 'Posição vertical do modelo', padrao: 0.29 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
// Distância entre degraus: com um número no centro, os vizinhos ficam inteiros fora do quadro.
const DX = 1450
const DY = 520
const SUBIR = Easing.bezier(0.45, 0, 0.12, 1)

export function Peca({ campos: c, quadros, fps, identidade, cena }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e: (n: number) => number = Easing.out(Easing.cubic)) =>
    interpolate(f, [t * fps, (t + Math.max(0.05, d)) * fps], [0, 1], { ...K, easing: e })

  const degraus = [1, 2, 3]
    .map((n) => ({
      texto: String(c[`numero${n}`] ?? meta.campos[`numero${n}`].padrao),
      contorno: (c[`estilo${n}`] ?? meta.campos[`estilo${n}`].padrao) === 'contorno',
      tempo: Number(c[`tempo${n}`] ?? meta.campos[`tempo${n}`].padrao),
    }))
    .filter((d) => d.texto.trim())
  const subida = c.subida ?? 0.65
  const antecipa = c.antecipa ?? 0.15
  const base = c.baseNumero ?? 730

  // Quantos degraus a câmera já subiu (0, 1, 2), sempre de forma contínua.
  const passos = degraus.map((d, i) => (i === 0 ? 0 : p(d.tempo - antecipa, subida, SUBIR)))
  const cam = passos.reduce((a, b) => a + b, 0)
  const tempo = interpolate(f, [0, Math.max(1, quadros - 1)], [0, 1], K)

  // Tinta por igual na página: uma cor chapada só, sem gradiente nem brilho.
  const t0 = c.tempoTinta ?? 0
  const tinta = p(t0, (c.tempoTintaFim ?? 3) - t0, Easing.inOut(Easing.sin))
  const pagina = interpolateColors(tinta, [0, 1], [c.fundoDe ?? '#FAF9F7', c.fundoAte ?? '#F3CFD2'])

  // Fio da escada: a ponta espera no fim do degrau atual e só desenha o próximo quando a câmera sobe.
  const ultimo = degraus.length - 1
  const yFio = base + 12
  let fio = `M -200 ${yFio}`
  degraus.forEach((_, i) => {
    const x = 960 + i * DX + DX / 2 + (i === ultimo ? 600 : 0)
    fio += ` H ${x}`
    if (i < ultimo) fio += ` V ${yFio - (i + 1) * DY}`
  })
  const primeiro = 960 + DX / 2 + 200
  const total = primeiro + Math.max(0, ultimo) * (DX + DY) + 600
  const entrada = degraus.length ? p(degraus[0].tempo - antecipa, 0.6) : 0
  const desenhado = entrada * (primeiro + (ultimo <= 0 ? 600 : 0)) + cam * (DX + DY) + (ultimo > 0 ? passos[ultimo] * 600 : 0)

  const giro = 0.65 * (ultimo > 0 ? cam / ultimo : tempo) + 0.35 * tempo
  const vista = { elevacao: c.elevacao ?? 5, desvio: [0, c.modeloBaixo ?? 0.29] as [number, number] }
  const aprox = c.aproximacao ?? 0.92
  const camera = entre(
    { ...vista, azimute: c.azimuteDe ?? -84, aproximacao: aprox },
    { ...vista, azimute: c.azimuteAte ?? -68, aproximacao: aprox * 1.03 },
    giro,
    (n) => n,
  )

  const corContorno = c.corContorno ?? '#C8102E'
  const numero = (d: (typeof degraus)[number], i: number) => {
    if (Math.abs(cam - i) > 0.995) return null // inteiro fora do quadro
    const comeca = d.tempo - antecipa
    const k = p(comeca, i === 0 ? 0.4 : subida)
    const corpo = Math.min(c.corpo ?? 680, 1700 / (0.56 * Math.max(1, d.texto.length)))
    const letra = {
      x: 960 + i * DX,
      y: base - i * DY + (1 - k) * 110,
      textAnchor: 'middle' as const,
      fontSize: corpo,
      style: { fontFamily: identidade.fontes?.titulo?.familia ?? "Impact, 'Arial Black', sans-serif", fontWeight: 400 },
    }
    if (!d.contorno) return <text key={i} {...letra} fill={c.corNumero ?? '#17191C'} opacity={k}>{d.texto}</text>
    // O tracejado fica parado; quem anda é a máscara que o revela.
    const volta = corpo * (/^[\dºª°.]+$/.test(d.texto) ? 3 : 6)
    const traco = p(comeca + 0.1, 0.95, Easing.inOut(Easing.quad))
    const cheio = p(comeca + 0.45, 0.7, Easing.inOut(Easing.quad))
    const id = `traco-${cena.id}-${i}`
    return (
      <g key={i}>
        {/* cor opaca, já misturada com a da página */}
        <text {...letra} fill={interpolateColors(cheio * (c.preenchimento ?? 0.2), [0, 1], [pagina, corContorno])}>{d.texto}</text>
        <mask id={id} maskUnits="userSpaceOnUse" x={i * DX - 400} y={-i * DY - 400} width={2720} height={1880}>
          <text {...letra} fill="none" stroke="#fff" strokeWidth={14} strokeDasharray={`${volta} ${volta}`} strokeDashoffset={volta * (1 - traco)}>{d.texto}</text>
        </mask>
        <g mask={`url(#${id})`}>
          <text {...letra} fill="none" stroke={corContorno} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="16 13">{d.texto}</text>
        </g>
      </g>
    )
  }

  return (
    <AbsoluteFill style={{ background: pagina, overflow: 'hidden' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(960 540) scale(${1 + tempo * 0.03}) translate(${-960 - cam * DX} ${-540 + cam * DY})`}>
          <path d={fio} fill="none" stroke={c.corFio ?? '#5E6B73'} strokeWidth={4} strokeDasharray={`${total} ${total}`} strokeDashoffset={Math.max(0, total - desenhado)} />
          {degraus.map(numero)}
        </g>
      </svg>
      {c.modelo ? <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz="claro" /> : null}
    </AbsoluteFill>
  )
}
