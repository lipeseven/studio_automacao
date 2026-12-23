import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco } from '../alinhamento-c08/base'
import { Brilho, C, cai, cam, Desenho, Lanca, mix, naTela, num, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Visor do elmo e caçada',
  descricao: 'A cena é vista de dentro de um elmo, com um homem pequeno preso no escuro; o visor se abre até a tela cheia, uma lança voa no alvo e, no fim, uma espada de olho vermelho crava no chão e suga a luz dele. Para posse, caçada e seres presos em armas.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcao: num('Largura dividida pela altura da arte', 2), alvoX: num('Alvo na arte, X (0 a 1)', 0.52), alvoY: num('Alvo na arte, Y (0 a 1)', 0.22),
    preso: txt('Palavra dentro do elmo'), tempoPreso: num('Palavra dentro do elmo em (s)', 0.84), tempoAbre: num('O visor se abre em (s)', 2.58), tempoLanca: num('A lança voa em (s)', 3.78), nome: txt('Nome do alvo'), tempoNome: num('Nome do alvo em (s)', 4.3), fecho: txt('Texto da espada'), tempoEspada: num('A espada crava em (s)', 6.36),
  },
}

const VISOR = 'M -640 -120 Q -360 -240 -70 -78 L 70 -78 Q 360 -240 640 -120 Q 560 96 130 70 L 92 420 L -92 420 L -130 70 Q -560 96 -640 -120 Z'

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [mx, my] = naTela(a, campos.proporcao ?? 2)(campos.alvoX ?? 0.52, campos.alvoY ?? 0.22)
  const ta = campos.tempoAbre ?? 2.58, tl = campos.tempoLanca ?? 3.78, te = campos.tempoEspada ?? 6.36
  const abre = P(ta, 1, suave), k = Math.pow(12, abre), preso = P(campos.tempoPreso ?? 0.84, 0.4, quica), some = P(ta - 0.05, 0.6, suave)
  const anda = Math.sin(T * 5.2), bate = Math.max(0, Math.sin(T * 7))
  const voa = P(tl, 0.5, cai), nome = P(campos.tempoNome ?? 4.3, 0.4, quica), espada = P(te - 0.3, 0.3, cai), suga = P(te + 0.1, 0.9, suave), f = P(te, 0.4, quica)
  const ex = 420, ey = 1010
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tl + 0.5, 14)} dy={abalo(te, 20, 6) + anda * 5 * (1 - abre)} filtro={`saturate(${1 - suga * 0.75}) brightness(${1 - suga * 0.35})`}>
      <Brilho x={mx} y={my} r={230 * a.z} o={P(tl + 0.48, 0.1) * (1 - P(tl + 0.6, 0.7))} cor="255,170,70" />
      {voa > 0 && T < tl + 0.62 ? <Desenho><g transform={`translate(${mix(-160, mx, voa)} ${mix(1000, my, voa) - Math.sin(voa * Math.PI) * 90}) rotate(${58 - voa * 6}) scale(1.5) translate(0 250)`} opacity={1 - P(tl + 0.5, 0.12)}><Lanca /></g></Desenho> : null}
      {suga > 0 ? <Desenho>{Array.from({ length: 26 }, (_, i) => { const q = Math.max(0, Math.min(1, suga * 1.5 - rnd(i) * 0.5)), x0 = mx + (rnd(i + 9) - 0.5) * 520, y0 = my + (rnd(i + 19) - 0.3) * 420; return q > 0 && q < 1 ? <circle key={i} cx={mix(x0, ex, q) + Math.sin(q * 9 + i) * 60 * (1 - q)} cy={mix(y0, ey - 560, q) - Math.sin(q * Math.PI) * 80} r={mix(15, 5, q)} fill="#E36BFF" opacity={0.9} /> : null })}</Desenho> : null}
      {espada > 0 ? <Desenho>
        <g transform={`translate(${ex} ${mix(-120, ey, espada)}) rotate(${T > te ? Math.sin((T - te) * 40) * 5 * Math.exp(-(T - te) * 7) + 3 : 3}) scale(1.25)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -58 -400 L -92 -330 L -52 -300 L -74 -170 L -40 -150 L 0 30 L 44 -150 L 78 -176 L 52 -300 L 92 -330 L 58 -400 Z" fill="#5C1220" /><path d="M -14 -380 L -20 -150 L 0 -30 L 22 -150 L 14 -380 Z" fill="#B4202E" />
          <path d="M -150 -470 Q -90 -400 0 -402 Q 90 -400 150 -470 Q 120 -370 0 -362 Q -120 -370 -150 -470 Z" fill="#2A2333" /><path d="M -16 -404 L -14 -590 L 14 -590 L 16 -404 Z" fill="#2A2333" />
          <ellipse cy={-404} rx={46} ry={14 + suga * 22} fill="#FFD75A" /><ellipse cy={-404} rx={11} ry={12 + suga * 20} fill="#111" stroke="none" />
        </g>
        <path d={`M ${ex - 190} 1090 L ${ex - 120} 1010 L ${ex - 40} 1030 L ${ex + 30} 1000 L ${ex + 120} 1034 L ${ex + 210} 1090 Z`} fill="#1A1320" stroke="#111" strokeWidth={7} opacity={P(te, 0.12)} />
      </Desenho> : null}
      <Brilho x={ex} y={ey - 505} r={260} o={suga * (0.55 + 0.2 * Math.sin(T * 10))} cor="227,90,120" />
      <Texto x={1500} y={850} tam={150} claro o={nome * (1 - P(te - 0.5, 0.7, suave))} dy={(1 - nome) * 110}>{campos.nome}</Texto>
      <Texto x={1210} y={930} tam={124} claro o={f} dy={(1 - f) * 110}>{campos.fecho}</Texto>
      {abre < 1 ? <Desenho>
        <g opacity={1 - P(ta + 0.75, 0.25)}>
          <g transform={`translate(960 ${430 + anda * 9 * (1 - abre)}) rotate(${Math.sin(T * 2.6) * 1.2 * (1 - abre)}) scale(${k})`}>
            <path d={`M -3200 -3200 H 3200 V 3200 H -3200 Z ${VISOR}`} fillRule="evenodd" fill="#0E0B12" /><path d={VISOR} fill="none" stroke="#C98A1E" strokeWidth={16} strokeLinejoin="round" /><path d={VISOR} fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          </g>
        </g>
        <Boneco x={470} y={1050 + some * 420} s={1.75} giro={anda * 4} pose="bracos" cor="#8A5A3A" linha="#BFD9FF" />
        {[0, 1].map((i) => <path key={i} d={`M ${392 + i * 156} ${690 + some * 420} l ${i ? 30 : -30} ${-34 - bate * 14}`} stroke="#BFD9FF" strokeWidth={9} strokeLinecap="round" opacity={bate * (1 - some)} />)}
      </Desenho> : null}
      <Texto x={1450} y={900} tam={122} claro o={preso * (1 - some)} dy={(1 - preso) * 100 + some * 160}>{campos.preso}</Texto>
    </Tela>
  )
}
