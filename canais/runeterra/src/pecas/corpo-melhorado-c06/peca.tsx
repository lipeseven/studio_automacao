import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, img, num, pag, Pagina, pousa, Quadro, quica, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Corpo trocado por peças',
  descricao: 'Ao lado do quadro, uma pessoa desenhada ganha uma etiqueta de loja e tem o corpo trocado parte por parte: o braço, a perna, o tronco e a cabeça de carne caem e peças de metal saem do quadro e se encaixam no lugar. Para implantes, melhorias e promessas de superar o corpo.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte'), ...cam(),
    tempoPessoa: num('A pessoa aparece em (s)', 0.7), etiqueta: txt('Texto da etiqueta', 'À VENDA'), tempoEtiqueta: num('A etiqueta cai em (s)', 3),
    temposPecas: txt('Troca de braço, perna, tronco e cabeça em (s, separados por espaço)', '4.3 4.9 5.2 5.8'),
    corPele: { tipo: 'cor', rotulo: 'Cor da pele', padrao: '#D9A07A' }, corLuz: { tipo: 'cor', rotulo: 'Cor da luz do metal', padrao: '#FF3B4E' },
  },
}

const membro = (d: string, cor: string, w: number) => <><path d={d} stroke="#111" strokeWidth={w + 14} /><path d={d} stroke={cor} strokeWidth={w} /></>
const BRACO = 'M 104 -482 L 158 -372 L 150 -262', PERNA = 'M -44 -250 L -58 -128 L -56 -26'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = String(campos.temposPecas ?? '').split(/\s+/).filter(Boolean).map(Number)
  const pele = campos.corPele ?? '#D9A07A', luz = campos.corLuz ?? '#FF3B4E', metal = '#8C9BB0'
  const entra = P(0, 0.5, quica), pessoa = P(campos.tempoPessoa ?? 0.7, 0.5, quica)
  const te = campos.tempoEtiqueta ?? 3, et = P(te, 0.35, cai), k = Math.max(0, T - te - 0.3), balanco = Math.exp(-k * 1.6) * Math.sin(k * 8) * 18 + Math.sin(T * 2) * 1.5
  const t = (i: number) => ts[i] ?? 4 + i * 0.5
  const pulso = 0.7 + 0.3 * Math.sin(T * 9)
  const tranco = [0, 1, 2, 3].reduce((s, i) => { const d = T - t(i) - 0.28; return d > 0 ? s + Math.exp(-d * 9) * Math.sin(d * 42) * 12 : s }, 0)
  // A parte de carne cai girando; a de metal vem do quadro e encaixa.
  const troca = (i: number, carne: React.ReactNode, ferro: React.ReactNode) => {
    const d = Math.max(0, T - t(i)), vem = P(t(i), 0.34, pousa), lado = i % 2 ? -1 : 1
    return (
      <React.Fragment key={i}>
        {d < 1.1 ? <g transform={`translate(${d * 190 * lado} ${-220 * d + 1700 * d * d}) rotate(${d * 95 * lado})`}>{carne}</g> : null}
        {vem > 0 ? <g transform={`translate(${(1 - vem) * -620} ${(1 - vem) * -90}) rotate(${(1 - vem) * -70})`} opacity={Math.min(1, vem * 4)}>{ferro}</g> : null}
      </React.Fragment>
    )
  }
  const junta = (x: number, y: number, r = 17) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={luz} stroke="#111" strokeWidth={7} opacity={0.6 + 0.4 * pulso} />
  const cabeca = (cor: string) => <circle cx={0} cy={-606} r={80} fill={cor} stroke="#111" strokeWidth={8} />

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={150} y={170} w={910} h={780} transform={`translateX(${(1 - entra) * -1150}px)`} />
      <Desenho>
        <g transform={`translate(${1440 + tranco} ${985 + (1 - pessoa) * 900}) scale(1 ${1 + Math.sin(T * 3) * 0.008})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={0} cy={6} rx={190} ry={20} fill="#17132B" opacity={0.16} />
          {membro('M 44 -250 L 60 -128 L 56 -26', '#4A5270', 58)}
          {membro('M -104 -482 L -156 -372 L -146 -262', pele, 46)}
          {troca(1, membro(PERNA, '#4A5270', 58), <>{membro(PERNA, metal, 62)}{junta(-58, -128)}{junta(-56, -40, 12)}</>)}
          {troca(2,
            <path d="M -92 -512 Q 0 -540 92 -512 L 82 -236 Q 0 -218 -82 -236 Z" fill="#5C78B8" stroke="#111" strokeWidth={8} />,
            <><path d="M -108 -520 L -40 -536 L 40 -536 L 108 -520 L 84 -330 L 92 -232 L -92 -232 L -84 -330 Z" fill={metal} stroke="#111" strokeWidth={8} /><path d="M -62 -420 L 62 -420 L 0 -318 Z" fill={luz} fillOpacity={pulso} stroke="#111" strokeWidth={8} /><path d="M -84 -330 L -40 -290 M 84 -330 L 40 -290" stroke="#111" strokeWidth={6} /></>)}
          {troca(0, membro(BRACO, pele, 46), <>{membro(BRACO, metal, 52)}{junta(104, -482, 22)}{junta(158, -372)}<path d="M 128 -236 L 122 -196 M 150 -230 L 152 -188 M 172 -236 L 182 -198" stroke="#111" strokeWidth={13} /></>)}
          {troca(3,
            <>{cabeca(pele)}<path d="M -80 -616 Q -74 -704 0 -700 Q 76 -704 80 -616 Q 40 -664 -80 -616 Z" fill="#3A2A22" stroke="#111" strokeWidth={6} /><circle cx={-28} cy={-606} r={8} fill="#111" /><circle cx={28} cy={-606} r={8} fill="#111" /><path d="M -24 -566 Q 0 -550 24 -566" stroke="#111" strokeWidth={7} /></>,
            <>{cabeca(metal)}<path d="M -72 -628 L 72 -628 L 60 -584 L -60 -584 Z" fill="#17132B" stroke="#111" strokeWidth={6} /><path d={`M ${-34 + Math.sin(T * 6) * 14} -606 h 68`} stroke={luz} strokeWidth={15} opacity={pulso} /><path d="M -34 -552 h 68 M 82 -640 L 120 -704" stroke="#111" strokeWidth={8} /></>)}
        </g>
        {et > 0 ? (
          <g transform={`translate(1740 ${-420 + et * 420}) rotate(${balanco})`}>
            <path d="M 0 -20 L 0 300" stroke="#111" strokeWidth={6} />
            <path d="M -62 292 L 62 290 L 152 352 L 150 476 L -150 478 L -152 350 Z" fill="#FFE58A" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
            <circle cx={0} cy={318} r={13} fill="#fff" stroke="#111" strokeWidth={6} />
            <text x={0} y={436} textAnchor="middle" fontSize={62} fontWeight={700} fill="#111">{campos.etiqueta}</text>
          </g>
        ) : null}
      </Desenho>
    </Pagina>
  )
}
