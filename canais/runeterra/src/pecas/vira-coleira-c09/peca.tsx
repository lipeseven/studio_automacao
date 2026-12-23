import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Coleira, Coroa, Desenho, mix, naTela, num, quica, rnd, Sol, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Coroa que vira coleira',
  descricao: 'Tela cheia: a coroa escorrega da cabeça e fecha no pescoço como coleira, aperta, drena a luz do personagem e por fim o arremessa para o céu, encolhido num ponto. Para presentes que eram armadilha.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcao: num('Largura ÷ altura da arte', 1.695), cabecaX: num('Cabeça X (0 a 1 da arte)', 0.655), cabecaY: num('Cabeça Y (0 a 1 da arte)', 0.1), pescocoX: num('Pescoço X (0 a 1 da arte)', 0.672), pescocoY: num('Pescoço Y (0 a 1 da arte)', 0.27),
    palavra: txt('Palavra'), tempoPalavra: num('Fecha como coleira em (s)', 0.6), tempoAperta: num('Aperta em (s)', 1.66), tempoDrena: num('Drena em (s)', 3.38), tempoExpulsa: num('Arremessa em (s)', 5.56),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const p = naTela(a, campos.proporcao ?? 1.695), [hx, hy] = p(campos.cabecaX ?? 0.655, campos.cabecaY ?? 0.1), [nx, ny] = p(campos.pescocoX ?? 0.672, campos.pescocoY ?? 0.27)
  const tw = campos.tempoPalavra ?? 0.6, tg = campos.tempoAperta ?? 1.66, td = campos.tempoDrena ?? 3.38, te = campos.tempoExpulsa ?? 5.56
  const desce = P(tw - 0.4, 0.4, cai), aperta = P(tg, 0.25, quica), dreno = P(td, 1.8, suave), palavra = P(tw, 0.35, quica), some = P(tg + 1.1, 0.8), voa = P(te, 1.05, suave)
  const treme = abalo(tw, 16) + abalo(tg, 22, 5), esc = (a.z / 1.7) * mix(1.12, 0.94, aperta)
  const R = mix(2300, 74, voa), cx = mix(nx, 1480, voa), cy = mix(ny, 210, voa), puxa = Math.sin(Math.min(1, Math.max(0, (T - te + 0.25) / 0.25)) * Math.PI) * 30
  return (
    <AbsoluteFill style={{ background: '#0D1030', overflow: 'hidden' }}>
      <Desenho>
        {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={rnd(i) * 1920} cy={rnd(i + 90) * 800} r={2 + rnd(i + 40) * 4 + Math.sin(T * 4 + i) * 1} fill="#EAF2FF" opacity={0.8} />)}
        <path d="M -20 1100 L 260 850 L 470 940 L 900 470 L 1010 560 L 1090 520 L 1480 930 L 1690 850 L 1940 1100 Z" fill="#1B1F4B" stroke="#111" strokeWidth={8} /><path d="M 790 590 L 900 470 L 1010 560 L 1090 520 L 1165 598 L 1080 600 L 1000 650 L 920 590 L 860 640 Z" fill="#EAF2FF" />
        {voa > 0.02 ? <path d={`M ${mix(cx, 960, 0.9)} ${mix(cy, 500, 0.9)} L ${cx - 60} ${cy + 26} L ${cx + 26} ${cy + 60} Z`} fill="#F07A14" opacity={0.75 * voa} /> : null}
      </Desenho>
      <AbsoluteFill style={{ clipPath: `circle(${R}px at ${nx}px ${ny}px)`, transform: `translate(${cx - nx}px, ${cy - ny + puxa}px)` }}>
        <Tela src={campos.imagem} a={a} dx={treme} dy={abalo(tg, 12, 5)} filtro={`saturate(${1 - dreno * 0.75}) brightness(${1 - dreno * 0.3})`}>
          <Desenho>
            <g opacity={1 - P(tw - 0.12, 0.14)} transform={`translate(${mix(hx, nx, desce)} ${mix(hy, ny, desce)}) rotate(${mix(-9, 4, desce)}) scale(${mix(1.25, 1.45, desce)})`}><Coroa /></g>
            {T > tw - 0.12 ? <g opacity={P(tw - 0.12, 0.14)} transform={`translate(${nx + treme} ${ny}) rotate(5) scale(${esc} ${esc})`}><Coleira /></g> : null}
          </Desenho>
          {/* O que ele sabia sai pela coleira, em pequenos sóis. */}
          {dreno > 0 ? Array.from({ length: 9 }, (_, i) => {
            const k = ((T - td) * 0.85 + i / 9) % 1, o = Math.min(1, k * 5) * Math.min(1, (T - td) * 2.5) * (k > 0.85 ? (1 - k) / 0.15 : 1), x = nx + k * (2020 - nx) + Math.sin(k * 7 + i) * 40, y = ny - k * (ny + 60) * (0.7 + (i % 3) * 0.15) + Math.sin(k * 9 + i * 2) * 40
            return <React.Fragment key={i}><Brilho x={x} y={y} r={110} o={o * 0.7} /><Desenho><g opacity={o} transform={`translate(${x} ${y}) scale(${0.42 - k * 0.12})`}><Sol T={T * 4 + i} /></g></Desenho></React.Fragment>
          }) : null}
          <Texto x={470} y={560} tam={180} claro o={palavra * (1 - some)} esc={1.5 - palavra * 0.5} dx={abalo(tw, 10)} dy={some * 60} giro={-3}>{campos.palavra}</Texto>
        </Tela>
      </AbsoluteFill>
      {voa > 0.5 ? <Desenho><circle cx={cx} cy={cy} r={R} fill="none" stroke="#FFC23D" strokeWidth={9} opacity={(voa - 0.5) * 2} /></Desenho> : null}
    </AbsoluteFill>
  )
}
