import React from 'react'
import { staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, mix, num, pag, Pagina, Quadro, quica, SANGUE, solta, Talho, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Três passos que agem',
  descricao: 'Um vídeo limpo roda num quadro e, ao lado, três espaços tracejados se preenchem na palavra. Cada passo sofre o que diz: o primeiro leva garras, o segundo é mordido, o terceiro cria espinhos. Para um método de predador em três etapas.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0.4),
    tempoVagas: num('Os três espaços surgem em (s)', 1.78),
    passo1: txt('Passo 1 (leva garras)'), tempo1: num('Passo 1 em (s)', 2.86),
    passo2: txt('Passo 2 (é mordido)'), tempo2: num('Passo 2 em (s)', 3.74),
    passo3: txt('Passo 3 (cria espinhos)'), tempo3: num('Passo 3 em (s)', 4.74),
    tamanho: num('Tamanho das palavras (px)', 96),
  },
}

const X = 1125, W = 640, H = 200, YS = [175, 430, 685]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tempos = [campos.tempo1 ?? 2.86, campos.tempo2 ?? 3.74, campos.tempo3 ?? 4.74], tam = campos.tamanho ?? 96
  const entra = P(0, 0.5, quica), bate = tempos.reduce((s, t) => s + abalo(t, 7), 0)
  const espinhos = P(tempos[2] + 0.12, 0.45, quica)
  const pontas = [
    ...[0.08, 0.27, 0.5, 0.72, 0.92].map((u) => [X + W * u, YS[2], 0] as const),
    ...[0.14, 0.38, 0.62, 0.86].map((u) => [X + W * u, YS[2] + H, 180] as const),
    [X + W, YS[2] + 60, 90] as const, [X + W, YS[2] + 142, 90] as const, [X, YS[2] + 60, -90] as const, [X, YS[2] + 142, -90] as const,
  ]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro a={a} x={150} y={180} w={905} h={685} transform={`translate(${(1 - entra) * -1150 - bate}px, 0) rotate(${(1 - entra) * -4}deg)`} dentro={campos.video ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: a.origem }} />
        </div>
      ) : null} />
      <Desenho>
        {pontas.map(([x, y, g], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${g}) scale(1 ${espinhos})`} d={`M -26 6 Q -8 -22 ${i % 2 ? 6 : -6} ${-46 - (i % 3) * 7} Q 12 -20 26 6 Z`} fill={SANGUE} stroke="#111" strokeWidth={6} strokeLinejoin="round" opacity={espinhos > 0 ? 1 : 0} />)}
        {YS.map((y, i) => {
          const vaga = P((campos.tempoVagas ?? 1.78) + i * 0.16, 0.35), cheia = P(tempos[i], 0.3, quica)
          return (
            <g key={y}>
              <rect x={X} y={y} width={W} height={H} rx={14} fill="none" stroke="#8A8A8A" strokeWidth={6} strokeDasharray="26 18" opacity={vaga * (1 - Math.min(1, cheia))} />
              {cheia > 0 ? <rect x={X} y={y} width={W} height={H} rx={14} fill={ABISMO} stroke="#111" strokeWidth={7} transform={`translate(${X + W / 2} ${y + H / 2}) scale(${mix(0.6, 1, cheia)}) translate(${-X - W / 2} ${-y - H / 2})`} /> : null}
            </g>
          )
        })}
        {[0, 1, 2].map((i) => <Talho key={i} de={[X + W - 40 + i * 28 - 60, YS[0] - 34 + i * 8]} ate={[X + W - 175 + i * 28 - 40, YS[0] + H + 30 - i * 10]} q={P(tempos[0] + 0.16 + i * 0.05, 0.16)} w={22} s={i + 2} />)}
        {[[X + W + 14, YS[1] + 34, 46], [X + W + 4, YS[1] + 104, 52], [X + W + 12, YS[1] + 172, 44]].map(([x, y, r], i) => {
          const m = P(tempos[1] + 0.2 + i * 0.09, 0.12, solta)
          return m > 0 ? <g key={i}><circle cx={x} cy={y} r={r * m} fill="#fff" /><path d={`M ${x - r * m * 0.35} ${y - r * m * 0.94} A ${r * m} ${r * m} 0 0 0 ${x - r * m * 0.35} ${y + r * m * 0.94}`} fill="none" stroke="#111" strokeWidth={7} strokeLinecap="round" /></g> : null
        })}
        {[0, 1, 2, 3, 4].map((i) => { const p = P(tempos[1] + 0.3, 0.7); return p > 0 && p < 1 ? <rect key={i} x={-9} y={-9} width={18} height={18} fill={ABISMO} opacity={1 - p} transform={`translate(${X + W + 10 + i * 18 * p * 3} ${YS[1] + 60 + i * 20 + p * p * 260}) rotate(${p * 260 + i * 50})`} /> : null })}
      </Desenho>
      {[campos.passo1, campos.passo2, campos.passo3].map((t, i) => {
        const p = P(tempos[i], 0.28, quica)
        return <Texto key={i} x={X + W / 2 - (i === 2 ? 0 : 50)} y={YS[i] + H / 2} tam={tam} claro o={p} esc={mix(1.6, 1, p)}>{t}</Texto>
      })}
    </Pagina>
  )
}
