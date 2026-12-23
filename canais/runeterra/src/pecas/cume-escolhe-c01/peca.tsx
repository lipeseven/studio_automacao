import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco } from '../alinhamento-c08/base'
import { Brilho, C, cai, cam, Desenho, mix, num, pousa, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Um cai, o outro é escolhido',
  descricao: 'Tela cheia apagada com um cume em primeiro plano: dois escalam, o primeiro chega e tomba; uma coluna de luz desce devagar do céu sobre o que ficou e a arte inteira acende. Para morte e escolha no mesmo lugar.',
  motor: 'remotion',
  campos: { ...cam(), nome1: txt('Quem cai'), tempoNome1: num('Nome de quem cai em (s)', 0.1), tempoMorre: num('O primeiro tomba em (s)', 1.3), nome2: txt('Quem é escolhido'), tempoNome2: num('Nome do escolhido em (s)', 2.4), tempoLuz: num('A luz o alcança em (s)', 3.24) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMorre ?? 1.3, tl = campos.tempoLuz ?? 3.24
  const s1 = P(0, tm - 0.1, suave), s2 = P(0.25, tm + 0.25, suave), tomba = P(tm, 0.45, cai), desce = P(tl - 0.85, 0.85, pousa), acende = P(tl, 0.6), n1 = P(campos.tempoNome1 ?? 0.1, 0.4, quica), n2 = P(campos.tempoNome2 ?? 2.4, 0.4, quica)
  const x1 = mix(60, 400, s1), y1 = mix(1130, 742, s1), x2 = mix(980, 610, s2), y2 = mix(1150, 736, s2)
  const passo = (s: number, k: number) => (s > 0 && s < 1 ? Math.sin(T * 11 + k) * 28 : 0)
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(tl, 10, 4) + abalo(tm + 0.42, 7)} filtro={`grayscale(${0.85 * (1 - acende)}) brightness(${0.42 + acende * 0.62})`}>
      {desce > 0 ? <div style={{ position: 'absolute', left: 610 - 130, width: 260, top: 0, height: 760 * desce, opacity: 0.55 + acende * 0.35 + Math.sin(T * 9) * 0.05, mixBlendMode: 'screen', background: 'linear-gradient(90deg, rgba(255,214,110,0) 0%, rgba(255,226,150,0.8) 34%, #fff 50%, rgba(255,226,150,0.8) 66%, rgba(255,214,110,0) 100%)' }} /> : null}
      <Desenho>
        <path d="M -40 1120 L -40 1010 L 120 900 L 210 912 L 340 760 L 420 738 L 540 744 L 690 728 L 760 800 L 860 830 L 960 960 L 1090 1000 L 1210 1120 Z" fill="#171426" stroke={acende > 0 ? '#FFE79A' : '#5663C8'} strokeWidth={7} strokeLinejoin="round" />
        <path d="M 340 760 L 420 738 L 540 744 L 690 728 L 640 772 L 560 758 L 500 796 L 430 764 Z" fill="#DCE4F5" opacity={0.85} />
        <Boneco x={x1 + tomba * 16} y={y1 + tomba * 8} s={1.35} giro={-86 * tomba + (s1 < 1 ? 8 : 0)} passo={passo(s1, 0)} cor={tomba > 0.5 ? '#3B3D48' : '#4A2C1C'} linha="#BFD9FF" />
        <Boneco x={x2} y={y2} s={1.35} giro={s2 < 1 ? -8 : mix(-14, 0, acende)} passo={passo(s2, 2)} cor="#4A2C1C" linha={acende > 0 ? '#FFE79A' : '#BFD9FF'} />
        {acende > 0 ? Array.from({ length: 14 }, (_, i) => { const k = (T * 0.7 + rnd(i)) % 1; return <circle key={i} cx={610 + (rnd(i + 20) - 0.5) * 240} cy={720 - k * 560} r={3 + rnd(i + 40) * 6} fill="#FFF3C0" opacity={acende * (1 - k)} /> }) : null}
      </Desenho>
      <Brilho x={610} y={600} r={420} o={acende * 0.6} />
      <Texto x={Math.max(250, x1 - 60)} y={y1 - 330} tam={100} claro o={n1 * (1 - P(tm + 0.55, 0.8, suave))} dy={(1 - n1) * 80 + P(tm + 0.1, 1.2, suave) * 130} giro={-tomba * 9}>{campos.nome1}</Texto>
      <Texto x={900} y={560} tam={128} claro o={n2} dy={(1 - n2) * 90 - acende * 18}>{campos.nome2}</Texto>
    </Tela>
  )
}
