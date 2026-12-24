import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Chama, Desenho, Espada, img, Midia, num, quica, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Espada que despenca e se parte',
  descricao: 'Sobre arte ou cinemática em tela cheia, um brilho aparece no céu, uma espada em chamas despenca, crava no chão e se abre em duas metades. Para presságios e heranças partidas.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), tempoBrilho: num('O brilho surge no céu em (s)', 2), tempoCai: num('A espada despenca em (s)', 3), tempoParte: num('A espada se parte em (s)', 4.5) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCai ?? 3, tp = campos.tempoParte ?? 4.5, bateu = tc + 0.55
  const estrela = P(campos.tempoBrilho, tc - (campos.tempoBrilho ?? 2)), q = P(tc, 0.55, cai), abre = P(tp, 0.55, quica), k = T - bateu
  const y = -520 + q * 1000
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(bateu, 24, 6) + abalo(tp, 14)}px, ${abalo(bateu, 30, 6)}px) scale(1.05)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${1 - estrela * 0.35 + (k > 0 ? 0.6 * Math.exp(-k * 4) : 0)})`} />
        <Brilho x={960} y={90} r={60 + estrela * 260} o={estrela * (1 - q)} />
        <Brilho x={960} y={960} r={760} o={k > 0 ? 0.3 + Math.exp(-k * 3) : 0} />
        <Desenho>
          {k > 0 ? <g fill="none" stroke="#FFE7A8" strokeWidth={14} opacity={Math.max(0, 1 - k)}><ellipse cx={960} cy={1010} rx={120 + k * 900} ry={24 + k * 150} /></g> : null}
          {(['esq', 'dir'] as const).map((lado, i) => {
            const m = i ? 1 : -1
            return (
              <g key={lado} transform={`translate(${960 + m * abre * 230} ${y + abre * 24}) rotate(${180 + m * abre * -13}) scale(${1.18})`} opacity={q > 0 ? 1 : 0}>
                {[-380, -280, -180, -80].map((v, j) => <g key={v} transform={`translate(${-m * 26} ${v}) rotate(180)`}><Chama T={T} i={j + i * 4} s={0.62 + (q < 1 ? 0.5 : 0)} /></g>)}
                <Espada parte={lado === 'esq' ? 'dir' : 'esq'} />
              </g>
            )
          })}
          {T > tp && T - tp < 0.5 ? Array.from({ length: 12 }, (_, i) => { const g = i * 0.524, r = 60 + (T - tp) * 900; return <path key={i} d={`M ${960 + Math.cos(g) * r} ${700 + Math.sin(g) * r} l ${Math.cos(g) * 80} ${Math.sin(g) * 80}`} stroke="#fff" strokeWidth={12} strokeLinecap="round" opacity={1 - (T - tp) * 2} /> }) : null}
          {k > 0 ? <path d="M 700 1085 L 760 1000 L 850 1030 L 905 975 L 960 1020 L 1020 970 L 1080 1032 L 1170 1004 L 1230 1085 Z" fill="#17131A" stroke="#111" strokeWidth={6} /> : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
