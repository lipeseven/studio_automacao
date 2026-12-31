import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Transmissor que contamina',
  descricao: 'O quadro fica no centro da página. Um vírus salta dele e passa por três robôs, cujos olhos ficam vermelhos; depois o quadro ganha antenas e emite ondas, e as luzes nos implantes de três pessoas ficam vermelhas uma a uma. Para contágio, controle e propagação.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte do transmissor'), ...cam(), nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 2.7), tempoVirus: num('O vírus salta para os robôs em (s)', 0.6),
    tempoAntena: num('As antenas saem do quadro em (s)', 3.7), tempoPessoas: num('A primeira pessoa é contaminada em (s)', 4.5), intervalo: num('Tempo entre uma pessoa e outra (s)', 0.6),
  },
}

const AZUL = '#58C7F2', VERMELHO = '#E3172D'
const ROBOS = [490, 300, 110], GENTE = [1430, 1620, 1810], CHAO = 985

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVirus ?? 0.6, ta = campos.tempoAntena ?? 3.7, tp = campos.tempoPessoas ?? 4.5, passo = campos.intervalo ?? 0.6
  const entra = P(0, 0.5, quica), nome = P(campos.tempoNome ?? 2.7, 0.35, quica), antena = P(ta, 0.4, quica)
  const pulsa = antena * (0.5 + 0.5 * Math.sin((T - ta) * 9))
  // O vírus pula do quadro e de robô em robô.
  const paradas = [[640, 560], ...ROBOS.map((x) => [x, 720])]
  const salto = Math.min(3, Math.max(0, (T - tv) / 0.42)), i0 = Math.min(2, Math.floor(salto)), f = suave(salto - i0)
  const vx = paradas[i0][0] + (paradas[i0 + 1][0] - paradas[i0][0]) * f, vy = paradas[i0][1] + (paradas[i0 + 1][1] - paradas[i0][1]) * f - Math.sin(f * Math.PI) * 130
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {antena > 0 ? Array.from({ length: 5 }, (_, i) => { const k = ((T - ta) * 0.75 + i / 5) % 1, on = T - ta > (1 - i / 5) / 0.75 - 1.34 + i * 0.12; return on ? <g key={i} fill="none" stroke={VERMELHO} strokeWidth={13 - k * 6} strokeLinecap="round" opacity={Math.sin(k * Math.PI) * antena}>{[-1, 1].map((m) => <path key={m} d={`M ${960 + m * (350 + k * 560)} ${470 - 150 - k * 190} Q ${960 + m * (430 + k * 640)} 470 ${960 + m * (350 + k * 560)} ${470 + 150 + k * 190}`} />)}</g> : null }) : null}
        {ROBOS.map((x, i) => {
          const chega = P(0.1 + i * 0.12, 0.45, quica), ti = tv + 0.42 * (i + 1), mal = P(ti, 0.2), d = Math.max(0, T - ti)
          const pula = d > 0 ? Math.exp(-d * 5) * Math.abs(Math.sin(d * 14)) * 60 : Math.abs(Math.sin(T * 5 + i)) * 7
          const olho = mal > 0.5 ? VERMELHO : AZUL
          return (
            <g key={x} transform={`translate(${x} ${CHAO + (1 - chega) * 600 - pula}) rotate(${mal * Math.sin(T * 10 + i * 2) * 4})`} stroke="#111" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
              <path d="M -34 -40 V 0 M 34 -40 V 0" strokeWidth={24} />
              <path d={`M -62 -128 L ${-84 - mal * 6} ${-86 - mal * 90} M 62 -128 L ${84 + mal * 6} ${-86 - mal * 90}`} strokeWidth={20} />
              <rect x={-60} y={-156} width={120} height={122} rx={14} fill="#AEB9C8" />
              <circle cx={0} cy={-96} r={17} fill={olho} />
              <path d="M 0 -262 V -296" /><circle cx={0} cy={-304} r={11} fill={olho} />
              <rect x={-72} y={-262} width={144} height={98} rx={20} fill="#C9D2DE" />
              <rect x={-54} y={-240} width={108} height={46} rx={14} fill="#17132B" />
              {[-26, 26].map((e) => <path key={e} d={mal > 0.5 ? `M ${e - 15} ${-228 + (e < 0 ? 0 : 8)} L ${e + 15} ${-220 + (e < 0 ? 0 : -8)} L ${e} -204 Z` : `M ${e - 10} -217 h 20`} stroke={olho} fill={olho} strokeWidth={mal > 0.5 ? 5 : 13} />)}
            </g>
          )
        })}
        {GENTE.map((x, i) => {
          const chega = P(0.35 + i * 0.12, 0.45, quica), ti = tp + i * passo, mal = P(ti, 0.2), d = Math.max(0, T - ti)
          const treme = d > 0 ? Math.exp(-d * 4) * Math.sin(d * 48) * 11 : 0, luz = mal > 0.5 ? VERMELHO : AZUL
          return (
            <Boneco key={x} x={x + treme} y={CHAO + (1 - chega) * 600} s={1.5} cor="#3A3D55" pose={mal > 0.5 && d < 0.35 ? 'bracos' : 'pe'} giro={(1 - mal) * Math.sin(T * 2.4 + i) * 2.5}>
              <circle cx={0} cy={-98} r={15 + mal * 3 * Math.sin(T * 9)} fill={luz} stroke="#111" strokeWidth={5} />
              <circle cx={11} cy={-176} r={8} fill={luz} stroke="#111" strokeWidth={3} />
              <path d="M 0 -84 V -40 M 38 -82 L 41 -62" stroke={luz} strokeWidth={6} strokeLinecap="round" />
            </Boneco>
          )
        })}
        {[-1, 1].map((m) => antena > 0 ? <g key={m} transform={`translate(${960 + m * 285} 190) rotate(${m * 14}) scale(1 ${antena})`} stroke="#111" strokeLinecap="round"><path d="M 0 0 V -118" strokeWidth={15} /><path d="M -26 -58 H 26 M -17 -86 H 17" strokeWidth={9} /><circle cy={-124} r={17 + pulsa * 7} fill={VERMELHO} strokeWidth={7} /></g> : null)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={620} y={165} w={680} h={620} transform={`scale(${Math.max(0, entra) * (1 + pulsa * 0.018)})`} />
      {salto > 0 && T < tv + 1.7 ? <Desenho><g transform={`translate(${vx} ${vy}) rotate(${T * 260}) scale(${1 - P(tv + 1.3, 0.3)})`} stroke="#111" strokeWidth={6} strokeLinecap="round">{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45})`}><path d="M 0 -30 V -50" strokeWidth={9} /><circle cy={-54} r={8} fill={VERMELHO} strokeWidth={4} /></g>)}<circle r={33} fill={VERMELHO} /><circle cx={-9} cy={-8} r={8} fill="#111" stroke="none" /><circle cx={11} cy={6} r={6} fill="#111" stroke="none" /></g></Desenho> : null}
      <Texto x={960} y={850} tam={88} o={nome} dy={(1 - nome) * 70}>{campos.nome}</Texto>
    </Pagina>
  )
}
