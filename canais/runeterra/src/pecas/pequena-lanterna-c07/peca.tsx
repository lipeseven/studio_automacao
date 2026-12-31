import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Balao, Brilho, Desenho, Menina, Pagina, Pai, Quadro, Texto, cam, limita, mix, num, pag, partes, quica, suave, tempos, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Pequena exploradora',
  descricao: 'Página branca: uma menina com lanterna corre até um quadro escuro como boca de caverna e o ilumina; o pai chega atrás e o apelido carinhoso dela se escreve no balão dele, palavra a palavra. Para mostrar alguém só pelo jeito como é chamado.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Arte da caverna'), tempoMenina: num('A menina entra em (s)', 0.6), tempoPai: num('O pai chega em (s)', 2.04), apelido: txt('Apelido (linhas com |)'), temposApelido: txt('Linhas do apelido em (s, separados por espaço)'), tempoIlumina: num('A lanterna ilumina o quadro em (s)', 4.02) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const tm = campos.tempoMenina ?? 0.6, tp = campos.tempoPai ?? 2.04, ti = campos.tempoIlumina ?? 4.02, ls = partes(campos.apelido), ts = tempos(campos.temposApelido)
  const corre = P(tm - 0.35, 1.5, suave), perto = P(ti - 0.35, 0.6, suave), pai = P(tp - 0.5, 0.9, suave), bal = P((ts[0] ?? 3.06) - 0.3, 0.4, quica), luz = P(ti, 0.5), entra = P(0, 0.45, quica)
  const anda = (corre > 0 && corre < 1) || (perto > 0 && perto < 1), mx = mix(mix(-160, 930, corre), 1070, perto), my = 1010 - (anda ? Math.abs(Math.sin(T * 13)) * 24 : 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1200} y={170} w={620} h={790} transform={`translateX(${(1 - entra) * 850}px)`} filtro={`brightness(${mix(0.5, 1.15, luz)})`}
        dentro={<Brilho x={90} y={560} r={420 + Math.sin(T * 9) * 14} o={0.25 + luz * 0.45} cor="255,196,90" />} />
      <Desenho>
        <path d="M -40 1000 Q 480 975 960 998 T 1980 990 L 1980 1140 L -40 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
        <Pai x={mix(-220, 330, pai)} y={1030} s={1.5} passo={pai > 0 && pai < 1 ? Math.sin(T * 9) * 24 : 0} giro={Math.sin(T * 2) * 1.5} />
        <circle cx={mx + 72} cy={my - 120} r={92 + Math.sin(T * 11) * 6 + luz * 40} fill="#FFD75A" opacity={0.38} />
        <Menina x={mx} y={my + 12} s={1.2} passo={anda ? Math.sin(T * 15) * 26 : 0} giro={anda ? 7 : Math.sin(T * 3) * 2}>
          <path d="M 20 -114 L 58 -122" stroke="#3E7FA8" strokeWidth={14} strokeLinecap="round" />
          <g transform={`translate(60 -116) rotate(${Math.sin(T * 6) * 10})`} stroke="#111" strokeWidth={5} strokeLinejoin="round"><path d="M 0 -6 L 0 10" /><path d="M -17 12 L 17 12 L 21 56 L -21 56 Z" fill="#FFE39A" /><path d="M -10 12 L 0 0 L 10 12 Z" fill="#7A4B22" /><path d="M 0 48 Q -10 34 0 22 Q 10 34 0 48 Z" fill="#F07A14" strokeWidth={3} /></g>
        </Menina>
        <Balao x={250} y={190} w={850} h={ls.length * 140 + 60} tx={470} ponta={[395, ls.length * 140 + 330 > 690 ? 690 : ls.length * 140 + 330]} q={bal} />
      </Desenho>
      {ls.map((l, i) => { const q = P(ts[i] ?? 0, 0.32, quica); return <Texto key={i} x={675} y={290 + i * 140} tam={[92, 92, 110][i] ?? 92} o={q * 2 * limita(bal)} esc={mix(0.6, 1, q)} giro={[-1, 1, -1.5][i] ?? 0}>{l}</Texto> })}
    </Pagina>
  )
}
