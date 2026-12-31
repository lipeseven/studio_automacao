import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Chama } from '../alinhamento-c08/base'
import { Brilho, C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Asose, Escudo } from '../suplica-aspecto-c01/base'

export const meta: MetaDaPeca = {
  nome: 'Chama que passa adiante',
  descricao: 'Um escudo rachado ficou no chão; dele sobe uma chama que atravessa a página, entra no quadro e acende a arma da arte. No fim, a dona do escudo aparece de pé atrás dele. Para coragem que passa de uma pessoa a outra.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), palavra: txt('Nome da chama'), tempoPalavra: num('A chama nasce em (s)', 0.44), tempoAcende: num('A arma acende em (s)', 1.3), alvoX: num('Arma no quadro, X (0 a 1)', 0.36), alvoY: num('Arma no quadro, Y (0 a 1)', 0.8), fecho: txt('De quem era'), tempoFecho: num('A dona aparece em (s)', 2.3) },
}

const X = 900, Y = 170, W = 850, H = 740

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPalavra ?? 0.44, ta = Math.max(tp + 0.4, campos.tempoAcende ?? 1.3), tf = campos.tempoFecho ?? 2.3
  const chega = P(0, 0.45, quica), nasce = P(tp, 0.35, quica), voa = P(ta - 0.5, 0.5, suave), acende = P(ta, 0.45), dona = P(tf, 0.55, quica), pal = P(tp, 0.35, quica), f = P(tf + 0.15, 0.4, quica)
  const ax = (campos.alvoX ?? 0.36) * W, ay = (campos.alvoY ?? 0.8) * H
  const cx = mix(470, X + ax, voa), cy = mix(mix(780, 560, nasce), Y + ay, voa) - Math.sin(voa * Math.PI) * 240
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translateY(${(1 - chega) * 1000}px) rotate(${Math.sin(acende * Math.PI) * 1.4}deg)`} filtro={`grayscale(${0.85 * (1 - acende)}) brightness(${0.5 + acende * 0.55})`} dentro={<Brilho x={ax} y={ay} r={mix(60, 460, acende) * (1 + 0.05 * Math.sin(T * 9))} o={acende} cor="255,160,60" />} />
      <Desenho>
        <Traco de={[110, 930]} ate={[830, 926]} q={P(0, 0.4)} s={6} w={10} />
        {dona > 0 ? <Asose x={470} y={926 + (1 - dona) * 380} s={2.7} giro={Math.sin(T * 1.8) * 1.2} comEscudo={false} o={Math.min(1, dona * 1.6)} /> : null}
        <path d="M 80 938 H 860 V 1080 H 80 Z" fill={identidade.paleta.fundo ?? '#fff'} />
        <g transform={`translate(470 ${830 + Math.sin(T * 40) * 3 * (nasce > 0 && nasce < 1 ? 1 : 0)}) rotate(${-9 + dona * 7}) scale(${1.02 * P(0, 0.35, quica)})`}><Escudo racha={1} luz={nasce * (0.6 + 0.25 * Math.sin(T * 6))} /></g>
        {nasce > 0 && acende < 1 ? <g opacity={1 - acende}><Chama x={cx} y={cy} s={mix(1.3, 0.8, voa) * nasce} T={T} />{[0.08, 0.16, 0.24].map((d) => { const v = Math.max(0, voa - d); return voa > 0 && voa < 1 ? <Chama key={d} x={mix(470, X + ax, v)} y={mix(560, Y + ay, v) - Math.sin(v * Math.PI) * 240} s={0.55 - d} T={T} i={d * 20} /> : null })}</g> : null}
      </Desenho>
      <Texto x={470} y={300} tam={112} o={pal} dy={(1 - pal) * 120}>{campos.palavra}</Texto>
      <Texto x={470} y={1008} tam={96} o={f} dy={(1 - f) * 80}>{campos.fecho}</Texto>
    </Pagina>
  )
}
