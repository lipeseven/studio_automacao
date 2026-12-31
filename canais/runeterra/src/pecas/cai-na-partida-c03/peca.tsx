import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { cai, cam, Desenho, mix, num, PAPEL, Quadro, quica, rnd, solta, suave, Tela, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Briga que cai no mapa',
  descricao: 'Sobre um mapa em tela cheia, a folha de um conto traz dois rivais em círculos que se batem; eles saltam para fora do papel, que voa embora, e despencam dentro do mapa, onde continuam brigando. Para uma história que vira outra coisa.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Mapa'), ...cam('2', 'Rival da esquerda'), ...cam('3', 'Rival da direita'),
    texto: txt('Título na folha'), tempoSai: num('Saltam do papel em (s)', 0.8), tempoCai: num('Caem no mapa em (s)', 2.3),
    pontoX: num('Onde caem: X na tela (px)', 960), pontoY: num('Onde caem: Y na tela (px)', 540),
  },
}

const D = 380

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const m = useArte(campos, frame, quadros, '', 0.5), e = useArte(campos, frame, quadros, '2'), d = useArte(campos, frame, quadros, '3')
  const ts = campos.tempoSai ?? 0.8, tc = campos.tempoCai ?? 2.3, px = campos.pontoX ?? 960, py = campos.pontoY ?? 540
  const sobe = P(ts, 0.55, quica), voa = P(ts + 0.12, 0.85, suave), desce = P(tc, 0.4, cai), chao = tc + 0.4
  const bate = Math.pow(Math.abs(Math.sin(T * 7)), 3), treme = abalo(chao, 20)
  const rival = (k: number, src: string, a: typeof e) => {
    const x = mix(mix(960 + k * 235, 960 + k * 330, sobe), px + k * 92, desce) - k * bate * mix(42, 22, desce)
    const y = mix(mix(600, 430, sobe) + Math.sin(T * 5 + k) * 14 * sobe, py, desce)
    const s = mix(mix(0.86, 1.18, sobe), 0.46, desce)
    return <Quadro redondo src={src} a={a} x={x - D / 2} y={y - D / 2} w={D} h={D} transform={`rotate(${k * (bate * 9 - 4) + Math.sin(desce * Math.PI) * k * 40}deg) scale(${s})`} />
  }
  return (
    <Tela src={campos.imagem} a={m} dx={treme} dy={treme * 0.7}>
      {voa < 1 ? (
        <div style={{ position: 'absolute', left: 430, top: 150, width: 1060, height: 790, background: PAPEL, border: '7px solid #111', borderRadius: 12, transform: `translate(${voa * -1300}px, ${-voa * 900}px) rotate(${-2 - voa * 50}deg)` }}>
          <Texto x={523} y={100} tam={110}>{campos.texto}</Texto>
          <svg width={1046} height={776} style={{ position: 'absolute', inset: 0 }}>{[660, 710].map((y, i) => <path key={y} d={`M 110 ${y} ${Array.from({ length: i ? 15 : 22 }, () => 'q 9 -22 18 0 t 18 0').join(' ')}`} stroke="#5B5346" strokeWidth={6} fill="none" strokeLinecap="round" />)}</svg>
        </div>
      ) : null}
      <Desenho>
        {T >= chao ? [0, 1, 2].map((i) => { const q = P(chao + i * 0.13, 0.7, solta); return q < 1 && q > 0 ? <ellipse key={i} cx={px} cy={py + 40} rx={120 + q * 620} ry={60 + q * 330} fill="none" stroke="#fff" strokeWidth={18 * (1 - q) + 2} opacity={1 - q} /> : null }) : null}
        {T >= chao ? Array.from({ length: 12 }, (_, i) => { const q = P(chao, 0.8, solta), g = (i / 12) * Math.PI * 2 + rnd(i); return q < 1 ? <circle key={i} cx={px + Math.cos(g) * (90 + q * 330)} cy={py + 40 + Math.sin(g) * (50 + q * 190) - Math.sin(q * Math.PI) * 90} r={(12 + rnd(i + 5) * 16) * (1 - q)} fill="#D9B77A" stroke="#111" strokeWidth={4} /> : null }) : null}
      </Desenho>
      {rival(-1, campos.imagem2, e)}
      {rival(1, campos.imagem3, d)}
    </Tela>
  )
}
