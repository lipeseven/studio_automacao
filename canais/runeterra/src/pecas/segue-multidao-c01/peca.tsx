import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, naTela, num, Pt, quica, solta, suave, Tela, Texto, Traco, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Segue a multidão',
  descricao: 'Arte em tela cheia: uma figura ganha nome e seta à mão; a câmera se abre, uma trilha tracejada parte dela e entra na multidão, e um balão de pensamento mostra o barco que ela espera encontrar. Para quem segue os outros com a ideia errada do destino.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Proporção da arte (largura ÷ altura)', 1.778), pontoX: num('Figura na arte, X (0 a 1)', 0.2), pontoY: num('Figura na arte, Y (0 a 1)', 0.7), nome: txt('Nome da figura'), tempoNome: num('O nome entra em (s)', 1.6), trilha: txt('Trilha na arte (x,y de cada ponto, separados por ;)'), tempoTrilha: num('A trilha começa em (s)', 3.9), tempoPensa: num('O balão com o barco surge em (s)', 6.7), tamanho: num('Tamanho do nome (px)', 110) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const base = useArte(campos, frame, quadros)
  const a = { ...base, z: base.z * (1 + T * 0.008) }
  const onde = naTela(a, campos.proporcao ?? 1.778)
  const [x, y] = onde(campos.pontoX ?? 0.2, campos.pontoY ?? 0.7)
  const n = P(campos.tempoNome, 0.4, quica), seta = P((campos.tempoNome ?? 1.6) + 0.15, 0.35), tri = P(campos.tempoTrilha, 2.4, suave), pensa = P(campos.tempoPensa, 0.5, quica), tp = campos.tempoPensa ?? 6.7
  const pontos = String(campos.trilha ?? '').split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)) as Pt[]
  // Pegadas ao longo da trilha, presas à arte.
  const passos = pontos.length > 1 ? Array.from({ length: 26 }, (_, i) => {
    const u = (i / 25) * (pontos.length - 1), k = Math.min(pontos.length - 2, Math.floor(u)), f = u - k
    const p = onde(mix(pontos[k][0], pontos[k + 1][0], f), mix(pontos[k][1], pontos[k + 1][1], f)), q = onde(pontos[k + 1][0], pontos[k + 1][1]), o = onde(pontos[k][0], pontos[k][1])
    return { p, g: (Math.atan2(q[1] - o[1], q[0] - o[0]) * 180) / Math.PI, s: mix(1, 0.5, i / 25), v: solta(Math.max(0, Math.min(1, tri * 26 - i))) }
  }) : []
  const bx = 900, by = 270, onda = Math.sin(T * 3) * 5
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {passos.map((s, i) => s.v > 0 ? <g key={i} transform={`translate(${s.p[0]} ${s.p[1] + (i % 2 ? 7 : -7) * s.s}) rotate(${s.g}) scale(${s.s * s.v})`}><ellipse rx={17} ry={9} fill="#fff" stroke="#111" strokeWidth={6} /></g> : null)}
        {[['#111', 22], ['#fff', 10]].map(([cor, w]) => <g key={cor}>
          <Traco de={[x - 150, y - 118]} ate={[x - 52, y - 28]} q={seta} s={4} cor={cor as string} w={w as number} />
          <Traco de={[x - 52, y - 28]} ate={[x - 96, y - 34]} q={seta * 2 - 1} s={6} cor={cor as string} w={w as number} />
          <Traco de={[x - 52, y - 28]} ate={[x - 58, y - 72]} q={seta * 2 - 1} s={8} cor={cor as string} w={w as number} />
        </g>)}
        {[0, 1, 2].map((i) => { const q = P(tp - 0.24 + i * 0.09, 0.25, quica), u = 0.14 + i * 0.2; return q > 0 ? <circle key={i} cx={mix(x + 40, bx - 130, u)} cy={mix(y - 60, by + 130, u)} r={(15 + i * 10) * q} fill="#fff" stroke="#111" strokeWidth={7} /> : null })}
        {pensa > 0 ? <g transform={`translate(${bx} ${by}) scale(${pensa})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -230 60 Q -310 10 -240 -56 Q -236 -150 -120 -132 Q -50 -206 40 -146 Q 150 -190 196 -96 Q 300 -70 250 24 Q 260 120 140 112 Q 70 176 -20 126 Q -130 176 -230 60 Z" fill="#fff" />
          <g transform={`translate(0 ${onda}) rotate(${onda * 0.7})`}>
            <path d="M -110 26 Q -84 84 -40 84 L 56 84 Q 100 80 118 22 Q 0 44 -110 26 Z" fill="#A9623A" /><path d="M 4 30 L 0 -112" strokeWidth={12} /><path d="M 14 -106 Q 104 -56 92 8 Q 54 -4 14 6 Z" fill="#7A1F3D" /><path d="M -12 -92 Q -76 -44 -74 6 Q -42 -4 -12 4 Z" fill="#F4EAD2" />
          </g>
          <path d="M -170 92 q 28 -24 56 0 q 28 24 56 0 q 28 -24 56 0 q 28 24 56 0 q 28 -24 56 0" fill="none" stroke="#2F6FB3" strokeWidth={12} transform={`translate(${Math.sin(T * 2) * 12} 0)`} />
        </g> : null}
      </Desenho>
      <Texto x={x - 215} y={y - 185} tam={campos.tamanho ?? 110} claro o={n * 1.5} esc={mix(0.6, 1, n)}>{campos.nome}</Texto>
    </Tela>
  )
}
