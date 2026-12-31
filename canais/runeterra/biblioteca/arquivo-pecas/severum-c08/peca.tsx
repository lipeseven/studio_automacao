import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cai, cam, Desenho, mix, num, Pistola, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Ilha arrancada do ar',
  descricao: 'Tela cheia: uma pistola agarra com um raio uma ilha de pedra que flutua, arranca-a do ar e a derruba sobre os inimigos; poucos escapam correndo. Para golpes que usam o cenário.',
  motor: 'remotion',
  campos: { ...cam(), nome: txt('Nome da arma', 'Severum'), tempoNome: num('Nome entra em (s)', 0.05), tempoPistola: num('A pistola sobe em (s)', 0.74), tempoRaio: num('O raio agarra a ilha em (s)', 1.72), tempoEsmaga: num('A ilha esmaga em (s)', 3.82) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEsmaga ?? 3.82, tr = campos.tempoRaio ?? 1.72
  const nome = P(campos.tempoNome, 0.4, quica), arma = P(campos.tempoPistola, 0.45, quica), raio = P(tr, 0.25), solta = P(te - 0.1, 0.2), arranca = P(tr + 0.3, 1.2, suave), queda = P(te - 0.38, 0.38, cai), po = P(te, 1.3)
  const luta = raio * (1 - queda), ix = 540 + arranca * 30 + Math.sin(T * 41) * 7 * luta, iy = mix(235 + Math.sin(T * 1.5) * 12 * (1 - raio) + arranca * 45, 905, queda) + abalo(te, 10)
  const px = 1130, py = mix(1300, 770, arma)
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(te, 20, 4)} dy={abalo(te + 0.02, 24, 4)}>
      <Desenho>
        <path d="M -20 1100 L -20 1030 Q 500 1002 1000 1026 Q 1500 1050 1940 1020 L 1940 1100 Z" fill="#0B0A14" />
        {[270, 400, 520, 650, 790, 900].map((x, i) => {
          const escapa = i > 3, q = P(0.15 + i * 0.08, 0.45, quica), corre = escapa ? P(te - 0.5, 2, (t) => t) : 0
          if (!escapa && T > te) return null
          return <Boneco key={i} x={x + corre * 1500} y={mix(1330, 1040, q)} s={1.08} cor="#7A2A10" linha="#FFC23D" capuz passo={corre > 0 ? Math.sin(T * 18 + i) * 34 : 0} pose={!escapa && queda > 0 ? 'bracos' : 'pe'} giro={corre > 0 ? 10 : Math.sin(T * 5 + i) * 3} />
        })}
        {raio > 0 && solta < 1 ? <g opacity={1 - solta} fill="none" strokeLinecap="round">{[24, 9].map((w, i) => <path key={w} d={`M ${px - 156} ${py - 152} Q ${mix(px, ix, 0.3 + raio * 0.2) + Math.sin(T * 30) * 26} ${mix(py - 152, iy, 0.5) - 60} ${mix(px - 156, ix + 60, raio)} ${mix(py - 152, iy + 20, raio)}`} stroke={i ? '#FFE3E7' : '#FF3B58'} strokeWidth={w} />)}</g> : null}
        <g transform={`translate(${ix} ${iy}) rotate(${Math.sin(T * 1.3) * 3 * (1 - queda) + arranca * 9 * (1 - queda) - queda * 4}) scale(1.25)`} stroke="#0B0A14" strokeWidth={8} strokeLinejoin="round">
          <path d="M -250 -34 L -170 -78 L -40 -66 L 70 -92 L 190 -62 L 258 -24 L 196 34 L 120 58 L 84 124 L 22 86 L -30 146 L -92 78 L -166 62 Z" fill="#55607E" />
          <path d="M -250 -34 L -170 -78 L -40 -66 L 70 -92 L 190 -62 L 258 -24 L 120 -30 L 20 -14 L -110 -28 Z" fill="#9FB0D2" /><path d="M -92 78 L -60 10 M 84 124 L 66 40 M 22 86 L 6 26" fill="none" strokeWidth={6} />
        </g>
        {arranca > 0 ? Array.from({ length: 9 }, (_, i) => { const t = Math.max(0, T - tr - 0.35 - rnd(i) * 1.1); return t > 0 && t < 1.2 ? <path key={i} transform={`translate(${ix - 230 + i * 58} ${iy + 60 + 720 * t * t}) rotate(${t * 300}) scale(${0.6 + rnd(i + 4)})`} d="M -16 -10 L 10 -18 L 20 8 L -6 18 Z" fill="#7D8AAA" stroke="#0B0A14" strokeWidth={4} /> : null }) : null}
        {po > 0 && po < 1 ? Array.from({ length: 12 }, (_, i) => { const k = i % 2 ? 1 : -1; return <circle key={i} cx={570 + k * (200 + rnd(i) * 160 + po * 420)} cy={1010 - rnd(i + 6) * 130 * po} r={(40 + rnd(i + 2) * 55) * (0.5 + po)} fill="#AEB7CC" opacity={(1 - po) * 0.7} /> }) : null}
        <g transform={`translate(${px} ${py + Math.sin(T * 2.4) * 8}) scale(-2 2) rotate(${-34 + Math.sin(T * 37) * 3 * luta - solta * 14})`}><Pistola /></g>
      </Desenho>
      <Brilho x={ix} y={iy} r={330} o={luta * (0.45 + 0.2 * Math.sin(T * 17))} cor="255,60,90" />
      <Texto x={1510} y={945} tam={138} claro o={nome} dy={(1 - nome) * 120}>{campos.nome}</Texto>
    </Tela>
  )
}
