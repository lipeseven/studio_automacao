import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Desenho, mix, naTela, num, quica, Risca, rnd, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Lança acende, braço cai',
  descricao: 'Tela cheia apagada: a brasa corre pela lança da arte até a ponta e tudo acende; um braço enorme com garras entra em primeiro plano, um golpe de luz o corta e ele despenca, quica e se apaga no chão. Para o golpe que vira a luta.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.695), caboX: num('Cabo da lança X (0 a 1)', 0.41), caboY: num('Cabo da lança Y (0 a 1)', 0.235), pontaX: num('Ponta da lança X (0 a 1)', 0.03), pontaY: num('Ponta da lança Y (0 a 1)', 0.265),
    tempoAcende: num('A lança acende em (s)', 1.16), tempoBraco: num('O braço entra em (s)', 1.95), tempoCorte: num('O golpe corta em (s)', 2.74), tempoChao: num('O braço bate no chão em (s)', 3.38),
  },
}

const PELE = '#7A1624', PLACA = '#241B26', LAVA = '#FF7A2E'

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 1.695), [cx, cy] = em(campos.caboX ?? 0.41, campos.caboY ?? 0.235), [px, py] = em(campos.pontaX ?? 0.03, campos.pontaY ?? 0.265)
  const ta = campos.tempoAcende ?? 1.16, tb = campos.tempoBraco ?? 1.95, tc = campos.tempoCorte ?? 2.74, tq = Math.max(tc + 0.2, campos.tempoChao ?? 3.38)
  const corre = P(ta - 0.3, 0.45, suave), acende = P(ta, 0.45), entra = P(tb, 0.5, quica), corte = P(tc, 0.14, cai), cai2 = P(tc + 0.1, tq - tc - 0.1, cai), foge = P(tc + 0.12, 0.6, suave), k = Math.max(0, T - tq)
  const quique = k > 0 ? Math.abs(Math.sin(k * 11)) * 60 * Math.exp(-k * 6) : 0, morto = P(tq, 0.45), garra = Math.sin(T * 13) * 7 * (1 - morto)
  const dx = (1 - entra) * -1300, d = `M 1180 -60 Q 930 420 860 1140`
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tc + 0.08, 20) + abalo(tq, 12)} dy={abalo(tq, 24, 6)} filtro={`grayscale(${0.8 * (1 - acende)}) brightness(${0.38 + acende * 0.7})`}>
      <Desenho>{corre > 0 ? <g opacity={0.75 + 0.2 * Math.sin(T * 16)}><Risca d={`M ${cx} ${cy} L ${px} ${py}`} q={corre} cor="#FF7A1E" w={26 * a.z} o={0.55} /><Risca d={`M ${cx} ${cy} L ${px} ${py}`} q={corre} cor="#FFF1B8" w={9 * a.z} /></g> : null}</Desenho>
      <Brilho x={mix(cx, px, corre)} y={mix(cy, py, corre)} r={(150 + acende * 330) * (1 + 0.06 * Math.sin(T * 14))} o={corre > 0 ? 0.6 + acende * 0.4 : 0} cor="255,140,40" />
      <Desenho>
        {entra > 0 ? <g strokeLinejoin="round" strokeLinecap="round">
          <g transform={`translate(${dx - foge * 1150} ${foge * -60}) rotate(${-foge * 10})`}>
            <path d="M -160 560 Q 240 520 900 640 L 884 850 Q 300 900 -160 860 Z" fill={PELE} stroke="#0B0709" strokeWidth={14} /><path d="M -160 540 Q 120 480 420 552 L 520 700 L 380 640 L 300 760 L 180 640 L -160 720 Z" fill={PLACA} stroke="#0B0709" strokeWidth={10} /><path d="M 520 790 L 610 730 L 700 780 L 830 710" fill="none" stroke={LAVA} strokeWidth={12} />
            {corte >= 1 ? <ellipse cx={892} cy={745} rx={34} ry={104} fill={LAVA} stroke="#0B0709" strokeWidth={10} /> : null}
          </g>
          <g transform={`translate(${dx + cai2 * 130} ${Math.sin((T - tb) * 3) * 8 * (1 - corte) + cai2 * 205 - quique}) rotate(${cai2 * 17 + quique * 0.05} 1200 760)`} style={{ filter: `brightness(${1 - morto * 0.4}) grayscale(${morto * 0.5})` }}>
            <path d="M 896 640 Q 1100 650 1220 640 Q 1330 640 1370 730 Q 1350 860 1210 870 Q 1040 880 884 850 Z" fill={PELE} stroke="#0B0709" strokeWidth={14} /><path d="M 930 632 L 1170 616 L 1230 700 L 1120 690 L 1070 760 L 1010 690 L 920 730 Z" fill={PLACA} stroke="#0B0709" strokeWidth={10} />
            {[[1330, 660, -26], [1366, 716, -8], [1360, 780, 10], [1310, 842, 30]].map(([x, y, g], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${g + garra * (i % 2 ? 1 : -1) + morto * 22})`}><path d="M -20 -30 Q 90 -44 150 -14 L 246 34 Q 160 40 96 28 L -20 30 Z" fill={PLACA} stroke="#0B0709" strokeWidth={10} /></g>)}
            <path d="M 960 800 L 1050 780 L 1130 816 L 1240 770" fill="none" stroke={LAVA} strokeWidth={12} opacity={1 - morto} />
            {corte >= 1 ? <ellipse cx={890} cy={745} rx={34} ry={104} fill={LAVA} stroke="#0B0709" strokeWidth={10} opacity={1 - morto * 0.6} /> : null}
          </g>
        </g> : null}
        {corte > 0 ? <g opacity={1 - P(tc + 0.22, 0.45)}><Risca d={d} q={corte} cor="#FF9A2E" w={64} /><Risca d={d} q={corte} cor="#fff" w={22} /></g> : null}
        {k > 0 && k < 0.7 ? Array.from({ length: 12 }, (_, i) => <circle key={i} cx={1330 + (rnd(i) - 0.5) * 900 * (0.4 + k)} cy={1050 - k * (120 + rnd(i + 8) * 260)} r={(14 + rnd(i + 5) * 26) * (1 + k)} fill="#6A4A48" opacity={0.6 * (1 - k / 0.7)} />) : null}
      </Desenho>
    </Tela>
  )
}
