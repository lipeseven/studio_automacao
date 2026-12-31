import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Estrela, Pagina, Quadro, Risca, Texto, cam, mix, num, pag, quebra, quica, suave, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Funcionário do mês emburrado',
  descricao: 'Página branca: o quadro do personagem pendurado na parede ganha plaquinha e estrela de funcionário do mês, com qualidades marcadas ao lado; quando chega o cartaz da novidade, o quadro diz não e vira de costas.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), placa: txt('Texto da plaquinha', 'funcionário do mês'), tempoPlaca: num('A plaquinha se prende em (s)', 0.8), tempoEstrela: num('A estrela gruda em (s)', 1.34), itens: txt('Qualidades (separadas por |)'), temposItens: txt('Cada qualidade em (s)', '1.6 2.1 2.6'),
    tempoNega: num('O quadro balança em não em (s)', 3.68), cartaz: txt('Texto do cartaz (use | para quebrar)'), tempoCartaz: num('O cartaz chega em (s)', 4.34), tempoVira: num('O quadro vira de costas em (s)', 5.04),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNega ?? 3.68, tc = campos.tempoCartaz ?? 4.34, tv = campos.tempoVira ?? 5.04, ts = tempos(campos.temposItens)
  const entra = P(0, 0.55, quica), placa = P(campos.tempoPlaca, 0.35, quica), est = P(campos.tempoEstrela, 0.35, quica), cart = P(tc, 0.45, quica), vira = P(tv, 0.6, suave)
  const nega = T > tn ? Math.sin((T - tn) * 15) * 46 * Math.exp(-(T - tn) * 1.7) : 0, pend = Math.sin(T * 1.8) * 1.3 + abalo(campos.tempoPlaca, 2.4, 4), c = Math.cos(vira * Math.PI), verso = vira > 0.5
  const itens = String(campos.itens ?? '').split('|').map((s) => s.trim()).filter(Boolean)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '560px 175px', transform: `translate(${nega}px, ${(1 - entra) * -1000}px) rotate(${pend + nega * 0.06}deg)` }}>
        <Desenho><path d="M 380 292 L 560 178 L 740 292" fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" /><circle cx={560} cy={176} r={14} fill="#9AA0AA" stroke="#111" strokeWidth={6} /></Desenho>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '560px 560px', transform: `scaleX(${Math.max(0.03, Math.abs(c))})` }}>
          <Desenho><rect x={266} y={266} width={588} height={568} rx={14} fill="#C9962E" stroke="#111" strokeWidth={9} /></Desenho>
          <Quadro src={campos.imagem} a={a} x={300} y={300} w={520} h={500} />
          {verso ? <Desenho><rect x={266} y={266} width={588} height={568} rx={14} fill="#B98A5A" stroke="#111" strokeWidth={9} /><path d="M 300 300 L 820 300 L 820 800 L 300 800 Z M 560 300 L 560 800 M 300 550 L 820 550" fill="none" stroke="#7A5531" strokeWidth={14} strokeLinejoin="round" />{[[340, 340], [780, 340], [340, 760], [780, 760]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={11} fill="#5B3A22" />)}</Desenho> : null}
        </div>
        {!verso ? <Desenho><g transform={`translate(800 300) scale(${mix(4.4, 2.5, est)}) rotate(${Math.sin(T * 2.4) * 7})`} opacity={Math.min(1, est) * (1 - P(tv, 0.25))}><Estrela /></g></Desenho> : null}
        <Desenho><g transform={`translate(560 905) scale(${mix(1.5, 1, placa)}) rotate(${abalo(campos.tempoPlaca, 4) + vira * 5})`} opacity={Math.min(1, placa)}><path d="M -385 -58 Q 0 -66 386 -56 L 382 58 Q 0 66 -386 56 Z" fill="#F0C34A" stroke="#111" strokeWidth={9} strokeLinejoin="round" />{[-358, 358].map((x) => <circle key={x} cx={x} r={10} fill="#8A641A" />)}</g></Desenho>
        <Texto x={560} y={903} tam={64} o={placa} esc={mix(1.5, 1, placa)} giro={vira * 5}>{campos.placa}</Texto>
      </div>
      {itens.map((t, i) => {
        const q = P(ts[i], 0.35, quica), y = 350 + i * 185
        return (
          <React.Fragment key={i}>
            <Texto x={1500} y={y} tam={84} o={q} dx={(1 - q) * 260}>{t}</Texto>
            <Desenho><Risca d={`M 1108 ${y + 4} q 22 18 34 44 q 24 -62 74 -102`} q={P((ts[i] ?? 0) + 0.18, 0.25)} w={18} cor="#2E9E4F" /></Desenho>
          </React.Fragment>
        )
      })}
      {cart > 0 ? (
        <div style={{ position: 'absolute', left: 1050, top: 205, width: 790, height: 740, transform: `translate(${(1 - cart) * 1100}px, 0) rotate(${mix(16, 2.5, cart) + Math.sin(T * 9) * 0.5}deg)` }}>
          <svg width={790} height={740} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <path d="M 4 8 Q 390 -8 784 6 Q 796 370 782 734 Q 400 746 8 732 Q -8 370 4 8 Z" fill="#6B2FA0" stroke="#111" strokeWidth={10} />
            <g transform={`translate(395 190) scale(${1 + Math.sin(T * 6) * 0.03})`} stroke="#111" strokeWidth={10} strokeLinejoin="round"><path d="M -150 88 L -176 -62 L -82 14 L 0 -104 L 82 14 L 176 -62 L 150 88 Z" fill="#F0C34A" />{[-176, 0, 176].map((x) => <circle key={x} cx={x} cy={x ? -72 : -116} r={18} fill="#D6469B" />)}</g>
          </svg>
          <Texto x={395} y={500} tam={138} claro>{quebra(campos.cartaz)}</Texto>
        </div>
      ) : null}
    </Pagina>
  )
}
