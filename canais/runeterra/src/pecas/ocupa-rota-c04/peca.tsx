import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Pagina, Quadro, Risca, Texto, Traco, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Ocupa metade da rota',
  descricao: 'Página branca com uma estrada: o quadro anda por ela, ganha barra de vida e tamanho a cada palavra, pula de alegria e, no fim, cresce até tomar metade do caminho, espremendo quem vinha andando do outro lado.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoCome: num('Primeira engordada em (s)', 0.3), tempoVida: num('A barra de vida enche em (s)', 2.6), tempoMaior: num('Fica maior em (s)', 3.3), tempoMaior2: num('Fica maior ainda em (s)', 4),
    tempoAlegria: num('Pula de alegria em (s)', 5.3), tempoOcupa: num('Toma metade da estrada em (s)', 7.4), medida: txt('Medida'), tempoMedida: num('Medida em (s)', 7.9),
  },
}

const CHAO = 890, CORES = ['#2F5D8C', '#3B6EA5', '#27507A', '#3B6EA5', '#2F5D8C']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const to = campos.tempoOcupa ?? 7.4, tj = campos.tempoAlegria ?? 5.3
  const entra = P(0, 0.45, quica), ocupa = P(to, 0.75, quica), vida = P(campos.tempoVida, 0.6, suave), alegria = P(tj, 0.3) * (1 - P(to - 0.5, 0.4))
  const w = mix(330 + P(campos.tempoCome, 0.4, quica) * 80 + P(campos.tempoMaior, 0.45, quica) * 80 + P(campos.tempoMaior2, 0.45, quica) * 100, 960, ocupa)
  const h = Math.min(w / 1.6946, 560), fase = Math.max(0, T - tj) * 7.5, pulo = Math.abs(Math.sin(fase)) * 95 * alegria, amassa = alegria * (1 - Math.abs(Math.sin(fase))) * 0.1
  const x = mix(110, 0, Math.min(1, ocupa)), dir = x + w, barra = mix(w * 0.55, w * 0.92, vida)
  const peso = abalo(campos.tempoCome, 7) + abalo(campos.tempoMaior, 9) + abalo(campos.tempoMaior2, 11) + abalo(to + 0.3, 14)
  const m = P(campos.tempoMedida, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d="M -30 566 Q 480 548 960 562 T 1950 556 L 1950 926 Q 1440 938 960 924 T -30 932 Z" fill="#E8DCC0" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        {Array.from({ length: 16 }, (_, i) => <path key={i} transform={`translate(${rnd(i) * 1900} ${600 + rnd(i + 30) * 290}) scale(${0.6 + rnd(i + 9) * 0.8})`} d="M -20 6 Q -12 -12 6 -10 Q 24 -4 18 8 Q 0 14 -20 6 Z" fill="#CDBD97" stroke="#8D7F5F" strokeWidth={4} />)}
        {CORES.map((cor, i) => {
          // Vêm andando; quando o quadro cresce, são empurrados e se amontoam no que sobrou.
          const livre = 800 + i * 235 + Math.max(0, 1 - T / to) * 300, min = dir + 75 + i * 62, preso = Math.max(0, Math.min(1, (min - livre + 60) / 60)), px = Math.max(livre, min)
          const n = P(i * 0.08, 0.5, solta)
          return (
            <Boneco key={i} x={px + (1 - n) * 700} y={CHAO - (i % 2) * 70 + Math.abs(Math.sin(T * 7 + i)) * -8 + Math.abs(peso) * -1.4} s={-0.86} cor={cor} passo={Math.sin(T * 7 + i * 1.4) * 17 * (1 - preso * 0.6)} giro={preso * 13 + peso * 0.5}>
              <path d="M -30 -186 Q 0 -226 30 -186 Z" fill="#D9A93A" stroke="#111" strokeWidth={5} /><path d="M 44 -40 L 52 -190" stroke="#6B4A2C" strokeWidth={9} strokeLinecap="round" /><path d="M 40 -188 L 54 -226 L 66 -186 Z" fill="#CBD3DD" stroke="#111" strokeWidth={5} />
            </Boneco>
          )
        }).reverse()}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x} y={CHAO - h - pulo} w={w} h={h} origem="50% 100%" transform={`translate(${(1 - entra) * -700}px, ${peso * 0.5}px) rotate(${Math.sin(fase) * 4 * alegria + Math.sin(T * 2.2) * 0.7 * (1 - ocupa)}deg) scale(${1 + amassa}, ${1 - amassa})`} />
      <Desenho>
        <g transform={`translate(${x + w * 0.04 + (1 - entra) * -700} ${CHAO - h - pulo - 58})`}>
          <rect width={barra} height={34} rx={7} fill="#1E2A1E" stroke="#111" strokeWidth={7} /><rect x={4} y={4} width={Math.max(0, (barra - 8) * mix(0.5, 1, vida))} height={26} rx={4} fill="#4CC23B" />
          {Array.from({ length: Math.floor(barra / 62) }, (_, i) => <path key={i} d={`M ${(i + 1) * 62} 3 L ${(i + 1) * 62} 20`} stroke="#111" strokeWidth={4} />)}
        </g>
        {m > 0 ? <><Traco de={[24, 972]} ate={[944, 968]} q={m} s={4} w={10} /><Risca d="M 52 946 L 22 972 L 54 996" q={m} w={10} /><Risca d="M 916 944 L 946 969 L 914 994" q={m} w={10} /></> : null}
      </Desenho>
      <Texto x={1390} y={1000} tam={88} o={m} dx={(1 - m) * 300}>{campos.medida}</Texto>
    </Pagina>
  )
}
