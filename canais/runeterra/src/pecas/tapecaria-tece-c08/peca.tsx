import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Boneco, Camelo, Desenho, Midia, Pagina, Texto, borrao, cam, caminho, limita, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Tapeçaria que se tece',
  descricao: 'Página branca: num tear pendurado, a arte é tecida fio a fio de cima para baixo com o nome da obra; depois a areia sobe embaixo, um grupo em viagem atravessa a página e barbatanas surgem entre ele e a cidade tracejada do destino. Para contos e travessias.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoTece: num('Começa a tecer em (s)', 1.3), duracaoTece: num('Duração da tecelagem (s)', 2.2),
    obra: txt('Nome da obra'), tempoObra: num('Nome da obra em (s)', 1.46), nome: txt('Nome sobre a arte'), tempoNome: num('Nome sobre a arte em (s)', 3.52),
    tempoGrupo: num('O grupo entra em (s)', 4.54), tempoCidade: num('A cidade aparece em (s)', 6.26), lugar: txt('Nome do território'), tempoLugar: num('As barbatanas surgem em (s)', 8.28),
  },
}

const X = 540, Y = 205, W = 840, H = 480
const Barbatana = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`} stroke="#111" strokeWidth={7} strokeLinejoin="round">
    <path d="M -78 0 Q -40 -36 -6 -128 Q 22 -152 58 -148 Q 30 -100 62 0 Z" fill="#2B2140" /><path d="M -34 -14 Q -6 -52 12 -112 M 8 -10 Q 20 -44 28 -78" fill="none" stroke="#5FA8C9" strokeWidth={8} strokeLinecap="round" />
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTece ?? 1.3, dt = Math.max(0.4, campos.duracaoTece ?? 2.2), tg = campos.tempoGrupo ?? 4.54, tl = campos.tempoLugar ?? 8.28
  const cai = P(0, 0.55, quica), tece = limita((T - tt) / dt), n = P(campos.tempoNome, 0.35, quica)
  const obra = P(campos.tempoObra, 0.4, quica), obraSai = P(tg - 0.75, 0.75, suave), areia = P(tg, 0.55, quica), cidade = P(campos.tempoCidade, 0.7, (t) => t), susto = P(tl, 0.3)
  const frente = H * tece, lanca = mix(20, W - 20, 0.5 + 0.5 * Math.sin((T - tt) * 16)), vento = Math.sin(T * 1.6) * 1.1
  const anda = Math.max(0, Math.min(T, tl) - tg), gx = -120 + anda * 205, passo = susto < 1 ? Math.sin(T * 8) * 17 * (1 - susto) : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '960px 150px', transform: `translate(0, ${(1 - cai) * -900}px) rotate(${vento}deg)` }}>
        <Desenho>
          {/* Fios do tear à espera da trama e a franja. */}
          {Array.from({ length: 29 }, (_, i) => { const x = X + 14 + (i * (W - 28)) / 28; return <path key={i} d={`M ${x} ${Y - 10} L ${x} ${Y + H} q ${Math.sin(T * 2.4 + i) * 6} 22 ${Math.sin(T * 2.1 + i) * 9} 46`} fill="none" stroke={i % 3 ? '#B98646' : '#8F3B2E'} strokeWidth={5} strokeLinecap="round" /> })}
        </Desenho>
        <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, overflow: 'hidden', clipPath: `inset(0 0 ${H - frente}px 0)` }}>
          <Midia src={campos.imagem} a={a} />
          <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(40,20,10,0.24) 0 2px, rgba(0,0,0,0) 2px 7px), repeating-linear-gradient(90deg, rgba(255,240,210,0.13) 0 3px, rgba(0,0,0,0) 3px 9px)' }} />
        </div>
        <Desenho>
          <path d={`M ${X} ${Y} V ${Y + frente} M ${X + W} ${Y} V ${Y + frente} ${tece >= 1 ? `M ${X} ${Y + H} H ${X + W}` : ''}`} stroke="#111" strokeWidth={6} fill="none" strokeLinecap="round" />
          {tece > 0 && tece < 1 ? <><path d={`M ${X} ${Y + frente} H ${X + W}`} stroke="#E8A92C" strokeWidth={7} /><path transform={`translate(${X + lanca} ${Y + frente})`} d="M -62 0 Q 0 -30 62 0 Q 0 30 -62 0 Z" fill="#6B4322" stroke="#111" strokeWidth={7} strokeLinejoin="round" /></> : null}
          <path d={`M ${X - 58} ${Y - 16} L ${X + W + 58} ${Y - 12}`} stroke="#111" strokeWidth={34} strokeLinecap="round" /><path d={`M ${X - 58} ${Y - 16} L ${X + W + 58} ${Y - 12}`} stroke="#A9713A" strokeWidth={20} strokeLinecap="round" />
        </Desenho>
        <Texto x={X + W / 2} y={Y + H - 72} tam={104} claro o={n} dy={(1 - n) * 50}>{campos.nome}</Texto>
      </div>
      <Texto x={960} y={860} tam={100} o={obra * (1 - obraSai)} dy={(1 - obra) * 70 + obraSai * 130}>{campos.obra}</Texto>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(0, ${(1 - areia) * 420}px)` }}>
        <Desenho>
          {/* Destino tracejado, ainda só uma promessa. */}
          {cidade > 0 ? <g fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="22 17" opacity={cidade}><path d="M 1490 905 V 740 H 1550 V 660 L 1590 610 L 1630 660 V 730 H 1690 V 580 Q 1735 510 1780 580 V 750 H 1850 V 905" strokeDashoffset={-T * 20} /><path d="M 1660 905 V 830 Q 1690 795 1720 830 V 905" /></g> : null}
          {[0, 1, 2].map((i) => {
            const q = P(tl + i * 0.09, 0.32, quica)
            return q > 0 ? <g key={i} transform={`translate(${1080 + i * 145 - (T - tl) * 70} ${925 + (1 - q) * 170 + (i % 2) * 14})`}><Barbatana s={0.95 + (i === 1 ? 0.3 : 0)} /></g> : null
          })}
          <path d="M -40 930 Q 420 885 920 925 T 1980 895 L 1980 1180 L -40 1180 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
          {[[380, 1030], [820, 1055], [1560, 1020]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 46 -18 92 0 t 92 0`} fill="none" stroke="#B98646" strokeWidth={8} strokeLinecap="round" />)}
          {T >= tg ? <>
            <Camelo x={gx - 150} y={948} s={0.82} T={Math.min(T, tl)} giro={susto * -4} />
            {[0, 1, 2, 3].map((i) => <Boneco key={i} x={gx + 30 + i * 92 - susto * i * 10} y={962 + (i % 2) * 14} s={i === 2 ? 0.52 : 0.8 + rnd(i) * 0.12} cor={['#7A2E22', '#3E5C76', '#B3792F', '#4C6B3C'][i]} capuz={i !== 2} passo={i % 2 ? passo : -passo} giro={4 - susto * 13} pose="pe" />)}
          </> : null}
          {susto > 0 ? [0, 1, 2].map((i) => <path key={i} d={caminho(borrao(1080 + i * 145 - (T - tl) * 70, 940 + (i % 2) * 14, 96, 20, i, 0.18, 18))} fill="#D2A768" stroke="#111" strokeWidth={6} opacity={susto} />) : null}
        </Desenho>
        <Texto x={1200} y={1022} tam={84} claro o={P(tl, 0.3, quica)}>{campos.lugar}</Texto>
      </div>
    </Pagina>
  )
}
