import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Cimitarra, Desenho, mix, num, pag, Pagina, pousa, Quadro, quica, Risca, suave, Traco, useArte, useCena, VENENO } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Marionete',
  descricao: 'O quadro de cima puxa o de baixo por fios, aos trancos, até um homem ajoelhado; a lâmina desce e o homem se apaga. Para quem é forçado a fazer o que não quer.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Quem controla'), ...cam('2', 'Quem é controlado'), tempoFios: num('Os fios descem em (s)', 0.2), temposPuxa: { tipo: 'texto' as const, rotulo: 'Trancos dos fios (s)', padrao: '0.64 0.94 1.24' }, tempoGolpe: num('A lâmina desce em (s)', 1.72), tempoApaga: num('O homem se apaga em (s)', 2.3) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tg = campos.tempoGolpe ?? 1.72, trancos = String(campos.temposPuxa ?? '').split(/\s+/).filter(Boolean).map(Number)
  const fios = P(campos.tempoFios, 0.45), golpe = P(tg, 0.16, cai), cede = P(tg + 0.05, 0.8, suave), apaga = P(campos.tempoApaga, 1.2, suave), treme = P(trancos[0], 0.2) * (1 - P(tg, 0.2))
  // Cada tranco leva o quadro um passo e ele recua um pouco, resistindo.
  let anda = 0, puxao = 0
  trancos.forEach((t) => { anda += P(t, 0.18, quica) - 0.3 * P(t + 0.18, 0.14, suave); puxao += P(t - 0.08, 0.1) * (1 - P(t + 0.05, 0.25)) })
  const x = 300 + (anda / Math.max(1, trancos.length)) * 620 + Math.sin(T * 46) * 3 * treme, y = 610 + Math.sin(T * 39) * 2 * treme, giro = -6 * treme + puxao * 5 + cede * 3
  const braco = mix(-28 - puxao * 14, 60, golpe), fio = (x0: number, x1: number, y1: number, s: number) => `M ${x0} 452 Q ${(x0 + x1) / 2 + Math.sin(T * 5 + s) * 16 * (1 - treme)} ${530 + (1 - treme) * 40} ${x1} ${y1}`
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[60, 1034]} ate={[1860, 1030]} q={1} s={4} />
        <g transform="translate(1735 1034) rotate(8) scale(0.82)"><Cimitarra /></g>
        <Boneco x={1500 + cede * 46} y={1030} s={1.6} cor={apaga > 0.02 ? `rgb(${mix(107, 170, apaga)},${mix(74, 170, apaga)},${mix(44, 176, apaga)})` : '#6B4A2C'} pose="joelho" giro={mix(-6 - treme * 5, 74, cede) + (1 - cede) * Math.sin(T * 14) * 1.5 * treme} o={1 - apaga * 0.62} />
      </Desenho>
      <Quadro src={campos.imagem2} a={b} x={x} y={y} w={430} h={410} origem="50% 100%" transform={`rotate(${giro}deg)`} filtro={`saturate(${1 - cede * 0.7})`} />
      <Desenho>
        <g transform={`translate(${x + 425} ${y + 210}) rotate(${braco})`}><path d="M 0 0 L 96 0" stroke="#111" strokeWidth={24} strokeLinecap="round" /><g transform="translate(120 0) rotate(48) scale(1.15)"><path d="M -10 40 L 12 40 L 14 -20 Q 66 -120 30 -262 Q -26 -160 -12 -20 Z" fill="#FF6B7E" stroke="#111" strokeWidth={8} strokeLinejoin="round" /></g></g>
        {[[790, x + 30, y + 6], [900, x + 215, y + 2], [1010, x + 400, y + 6], [1130, x + 480, y + 205 - golpe * 0]].map(([x0, x1, y1], i) => <g key={i}><Risca d={fio(x0, x1, y1, i)} q={fios} cor={VENENO} w={11} /><Risca d={fio(x0, x1, y1, i)} q={fios} cor="#E2B4FF" w={4} /></g>)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={610} y={145} w={700} h={315} origem="50% 0%" transform={`translateY(${(1 - P(0, 0.6, pousa)) * -420 - puxao * 16 + Math.sin(T * 1.7) * 4}px) rotate(${puxao * -1.6 + abalo(tg, 0.8)}deg)`} />
    </Pagina>
  )
}
