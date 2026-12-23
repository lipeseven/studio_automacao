import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, Lobo, Menina, mix, Monte, num, pag, Pagina, Pt, Quadro, quica, rota, solta, suave, Texto, Traco, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Alcateia',
  descricao: 'Lobos cercam uma menina; o quadro da protetora despenca no meio, os lobos fogem e a menina sai correndo para escalar a montanha que se ergue ao lado. Para salvamentos e gente teimosa.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), fonte: txt('Fonte', 'conto oficial'), tempoFonte: num('Fonte entra em (s)', 0.14), tempoLobos: num('Os lobos cercam em (s)', 0.7), tempoSalva: num('O quadro despenca em (s)', 1.66), nome: txt('Quem é salva', 'menina Rakkor'), tempoNome: num('Nome entra em (s)', 2.62), tempoMonte: num('A montanha se ergue em (s)', 3.82), tempoEscala: num('Ela escala em (s)', 4.3), tempoValor: num('Ela ergue os braços em (s)', 5.56) },
}

const TRILHA: Pt[] = [[560, 958], [830, 958], [1090, 958], [1205, 792], [1264, 806], [1372, 582]]
const LOBOS = [[330, 1], [120, 1], [880, -1], [1110, -1], [1350, -1]] as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLobos ?? 0.7, bate = (campos.tempoSalva ?? 1.66) + 0.24, tz = campos.tempoEscala ?? 4.3
  const chega = P(0.05, 0.4, quica), fonte = P(campos.tempoFonte, 0.4, quica) * (1 - P(bate, 0.7, suave)), queda = P(campos.tempoSalva, 0.24, cai), nome = P(campos.tempoNome, 0.4, quica) * (1 - P(tz - 0.4, 0.6, suave)), monte = P(campos.tempoMonte, 0.6, quica)
  const sobe = P(tz, (campos.tempoValor ?? 5.56) - tz, (t) => t), [mx, my] = rota(TRILHA, sobe), anda = sobe > 0 && sobe < 1, medo = P(tl, 0.4) * (1 - P(bate, 0.2))
  const valor = P(campos.tempoValor, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[50, 966]} ate={[1870, 962]} q={P(0, 0.4)} s={2} />
        <g transform={`translate(1500 ${962 + (1 - monte) * 760})`}><Monte /></g>
        <rect x={0} y={972} width={1920} height={120} fill={identidade.paleta.fundo ?? '#fff'} />
        {LOBOS.map(([x, lado], i) => {
          const q = P(tl + i * 0.09, 0.6, solta), f = Math.max(0, T - bate - i * 0.05), espreita = Math.sin(T * 5 + i * 2) * 14 * (f > 0 ? 0 : 1), fora = lado * -1
          const corre = f > 0 || q < 1
          const px = mix(lado > 0 ? -300 - i * 60 : 2200 + i * 60, x, q) + espreita * lado + fora * (f > 0 ? 250 * f + 1700 * f * f : 0)
          return q > 0 && px > -400 && px < 2350 ? <Lobo key={i} x={px} y={958 - (f > 0 ? Math.abs(Math.sin(f * 13)) * 40 : 0) - (f > 0 && f < 0.3 ? Math.sin((f / 0.3) * Math.PI) * 70 : 0)} s={(f > 0.08 ? fora : lado) * (0.95 + (i % 2) * 0.15)} sy={0.95 + (i % 2) * 0.15} passo={corre ? Math.sin(T * 24 + i) * 30 : Math.sin(T * 6 + i) * 8} cor={i % 2 ? '#3A3F50' : '#262A36'} /> : null
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={680} y={440} w={440} h={516} origem="50% 100%" transform={`translateY(${-1050 * (1 - queda)}px) scale(${1 + 0.05 * Math.sin(P(bate, 0.3) * Math.PI)}, ${1 - 0.07 * Math.sin(P(bate, 0.3) * Math.PI)}) rotate(${abalo(bate, 3, 5) + Math.sin(P(tz + 0.15, 0.6) * Math.PI) * 3}deg)`} />
      <Desenho>
        {[-1, 1].map((k) => { const q = P(bate, 0.5); return q > 0 && q < 1 ? <path key={k} d={`M ${900 + k * (240 + q * 150)} 950 q ${k * 34} -60 ${k * 90} -14`} stroke="#111" strokeWidth={13} fill="none" strokeLinecap="round" opacity={1 - q} /> : null })}
        <Menina x={mx + Math.sin(T * 40) * 4 * medo} y={my + (1 - chega) * 330 - (anda ? Math.abs(Math.sin(T * 11)) * 16 : Math.sin(valor * Math.PI) * 40)} s={0.98 - 0.2 * sobe} linha="#fff" passo={anda ? Math.sin(T * 17) * 25 : 0} pose={valor > 0 ? 'bracos' : 'pe'} giro={anda ? 8 : 0} />
      </Desenho>
      <Texto x={960} y={225} tam={104} o={fonte} dy={(1 - Math.min(1, fonte)) * -30}>{campos.fonte}</Texto>
      <Texto x={385} y={665} tam={80} o={nome} dy={(1 - Math.min(1, nome)) * 50}>{campos.nome}</Texto>
    </Pagina>
  )
}
