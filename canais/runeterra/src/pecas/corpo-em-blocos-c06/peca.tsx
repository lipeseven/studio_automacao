import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Arte, Brilho, C, cam, Desenho, img, Midia, num, pousa, rnd, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Corpo que se desfaz em blocos',
  descricao: 'Arte em tela cheia que falha, se parte em blocos e despenca; do escuro sobra uma luz (a mente), que foge por um túnel de dados; na volta os blocos retornam um a um e montam a arte de novo, com as linhas do projeto à mostra. Para corpos destruídos, consciências digitais e renascimentos.',
  motor: 'remotion',
  campos: {
    imagem: img('Arte antes'), ...cam('', 'Arte antes'), imagem2: img('Arte depois'), ...cam('2', 'Arte depois'),
    cabecaX: num('Cabeça na tela sem zoom, X (0 a 1)', 0.5), cabecaY: num('Cabeça na tela sem zoom, Y (0 a 1)', 0.3),
    tempoFalha: num('A arte começa a falhar em (s)', 1.9), tempoDestroi: num('Os blocos despencam em (s)', 2.7), tempoFoge: num('A mente foge em (s)', 4.5), tempoVolta: num('Os blocos voltam em (s)', 7), tempoProjeto: num('As linhas do projeto se apagam em (s)', 8.8),
    corDados: { tipo: 'cor', rotulo: 'Cor dos dados', padrao: '#E05BFF' },
  },
}

const COL = 12, LIN = 6, BW = 1920 / COL, BH = 1080 / LIN
const naTela = (a: Arte, x: number, y: number) => { const [ox, oy] = a.origem.split(' ').map((v) => parseFloat(v) / 100); return [(ox + (x - ox) * a.z) * 1920, (oy + (y - oy) * a.z) * 1080] }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tf = campos.tempoFalha ?? 1.9, td = campos.tempoDestroi ?? 2.7, tm = campos.tempoFoge ?? 4.5, tv = campos.tempoVolta ?? 7, tp = campos.tempoProjeto ?? 8.8
  const cor = campos.corDados ?? '#E05BFF'
  const volta = T >= tv - 0.1
  const falha = P(tf, 0.7), arte = volta ? b : a, src = volta ? campos.imagem2 || campos.imagem : campos.imagem
  const montada = P(tv + 1.5, 0.15), linhas = P(tv, 0.2) * (1 - P(tp + 0.1, 0.7))
  const [hx, hy] = naTela(a, campos.cabecaX ?? 0.5, campos.cabecaY ?? 0.3), [fx, fy] = naTela(b, campos.cabecaX ?? 0.5, campos.cabecaY ?? 0.3)
  // A mente: nasce na cabeça, dispara para o fundo do túnel e volta para a cabeça nova.
  const nasce = P(td + 0.35, 0.5), foge = P(tm, 1.3, suave), chega = P(tv + 0.1, 1, suave)
  const mx = (hx + (960 - hx) * foge) * (1 - chega) + fx * chega + Math.sin(T * 3.1) * 70 * foge * (1 - chega)
  const my = (hy + (520 - hy) * foge) * (1 - chega) + fy * chega + Math.cos(T * 2.3) * 46 * foge * (1 - chega)
  const tunel = P(tm - 0.2, 0.8) * (1 - P(tv + 0.7, 0.8)), corrida = (T - tm) * 0.55 + 10
  const some = P(tp, 0.5)

  const blocos = T >= tf && (T < td + 2 || volta) && montada < 1
  return (
    <AbsoluteFill style={{ background: identidade.paleta.apoio ?? '#17132B', overflow: 'hidden' }}>
      {tunel > 0 ? (
        <Desenho>
          <g opacity={tunel} fill="none" stroke={cor}>
            {Array.from({ length: 16 }, (_, i) => { const g = (i / 16) * Math.PI * 2 + 0.12; return <path key={i} d={`M ${960 + Math.cos(g) * 60} ${520 + Math.sin(g) * 34} L ${960 + Math.cos(g) * 2100} ${520 + Math.sin(g) * 1200}`} strokeWidth={4} opacity={0.35} /> })}
            {Array.from({ length: 8 }, (_, i) => { const k = (corrida + i / 8) % 1, r = 60 + k * k * 1500; return <rect key={i} x={960 - r} y={520 - r * 0.57} width={r * 2} height={r * 1.14} strokeWidth={3 + k * 9} opacity={Math.sin(k * Math.PI) * 0.8} /> })}
            {Array.from({ length: 46 }, (_, i) => { const k = (corrida * (0.8 + rnd(i) * 0.7) + rnd(i + 60)) % 1, g = rnd(i + 20) * Math.PI * 2, r = 50 + k * k * 1300; return <rect key={i} x={960 + Math.cos(g) * r} y={520 + Math.sin(g) * r * 0.62} width={8 + k * 34} height={8 + k * 34} fill={i % 3 ? cor : '#fff'} stroke="none" opacity={Math.sin(k * Math.PI)} /> })}
          </g>
        </Desenho>
      ) : null}

      {T < td || montada > 0 ? <AbsoluteFill style={{ opacity: T < td ? 1 : montada }}><Midia src={src} a={arte} /></AbsoluteFill> : null}
      {blocos ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${arte.z})`, transformOrigin: arte.origem }}>
          {Array.from({ length: COL * LIN }, (_, i) => {
            const c = i % COL, l = Math.floor(i / COL), x = c * BW, y = l * BH
            let t = '', o = 1
            if (!volta) {
              const k = Math.max(0, T - td - rnd(i) * 0.55 - (LIN - l) * 0.03)
              o = Math.max(0, 1 - k * 0.95)
              t = `translate(${Math.sin(T * 34 + l * 2.1) * 13 * falha * (l % 2 ? 1 : -1) + (rnd(i + 90) - 0.5) * 520 * k}px, ${-120 * k + 1150 * k * k}px) rotate(${(rnd(i + 30) - 0.5) * 260 * k}deg)`
            } else {
              const q = P(tv + rnd(i + 7) * 0.7, 0.7, pousa)
              o = Math.min(1, q * 3)
              t = `translate(${(1 - q) * (rnd(i + 11) - 0.5) * 1900}px, ${(1 - q) * (rnd(i + 44) - 0.5) * 1300}px) scale(${0.25 + 0.75 * q}) rotate(${(1 - q) * 120 * (i % 2 ? 1 : -1)}deg)`
            }
            if (o <= 0) return null
            return (
              <div key={i} style={{ position: 'absolute', left: x, top: y, width: BW + 0.5, height: BH + 0.5, overflow: 'hidden', transform: t, opacity: o }}>
                <Img src={staticFile(src)} style={{ position: 'absolute', maxWidth: 'none', left: -x, top: -y, width: 1920, height: 1080, objectFit: 'cover', objectPosition: arte.origem }} />
              </div>
            )
          })}
        </div>
      ) : null}
      {falha > 0 && T < td + 0.4 ? <AbsoluteFill style={{ opacity: falha * 0.35 * (1 - P(td, 0.4)), background: `linear-gradient(180deg, transparent, ${cor}, transparent)`, transform: `translateY(${Math.sin(T * 6) * 500}px)`, mixBlendMode: 'screen' }} /> : null}

      {linhas > 0 ? (
        <Desenho>
          <g opacity={linhas} stroke="#fff" fill="none">
            {Array.from({ length: COL - 1 }, (_, i) => <path key={`v${i}`} d={`M ${(i + 1) * BW} 0 V 1080`} strokeWidth={3} strokeDasharray="16 12" strokeDashoffset={-T * 40} opacity={0.75} />)}
            {Array.from({ length: LIN - 1 }, (_, i) => <path key={`h${i}`} d={`M 0 ${(i + 1) * BH} H 1920`} strokeWidth={3} strokeDasharray="16 12" strokeDashoffset={T * 40} opacity={0.75} />)}
          </g>
        </Desenho>
      ) : null}
      <Brilho x={mx} y={my} r={(230 - 90 * foge + 90 * chega) * (1 + 0.08 * Math.sin(T * 11))} o={nasce * (1 - some)} cor="236,150,255" />
    </AbsoluteFill>
  )
}
