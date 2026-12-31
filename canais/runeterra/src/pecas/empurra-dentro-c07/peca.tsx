import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, mix, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Empurrado para dentro do grupo',
  descricao: 'Uma pergunta cai sobre um quadro calado; outro quadro entra na frente, rebate a pergunta e responde por ele. Depois o empurra aos trancos até ele entrar na arte do grupo. Para porta-vozes, empresários e irmãos mandões.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem empurra'), ...cam('2', 'Quem é empurrado'), ...cam('3', 'Arte do grupo'),
    tempoResponde: num('Entra na frente e rebate a pergunta em (s)', 0.7),
    nome: txt('Nome de quem empurra'), tempoNome: num('Nome entra em (s)', 2.48),
    cargo: txt('Cargo'), tempoCargo: num('Cargo entra em (s)', 3.18),
    tempoGrupo: num('A arte do grupo chega em (s)', 4.34),
    tempoEmpurra: num('Primeiro empurrão em (s)', 5.1), tempoEntra: num('Entra no grupo em (s)', 6.4),
    lugarX: num('Lugar no grupo: X no quadro (0 a 1)', 0.5), lugarY: num('Lugar no grupo: Y no quadro (0 a 1)', 0.33),
  },
}

const W = 440, H = 600, Y = 200, GX = 1140, GW = 640

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), g = useArte(campos, frame, quadros, '3')
  const tr = campos.tempoResponde ?? 0.7, tg = campos.tempoGrupo ?? 4.34, te = campos.tempoEmpurra ?? 5.1, tf = campos.tempoEntra ?? 6.4
  const chega = P(0, 0.4, quica), cai = P(0.12, 0.35, quica), resp = P(tr, 0.4, quica)
  const voa = Math.max(0, T - tr - 0.14)
  const abre = P(tg, 0.5, suave), grupo = P(tg, 0.55, quica)
  const e1 = P(te, 0.35, quica), e2 = P(te + (tf - te) * 0.55, 0.3, quica), entra = P(tf - 0.12, 0.42, suave)
  const x2 = mix(980, 620, abre) + e1 * 130 + e2 * 120
  const x1 = mix(-600, mix(470, 150, abre), resp) + e1 * 150 + e2 * 120 - entra * 120
  // Posição final do quadro empurrado: o lugar dele dentro da arte do grupo.
  const cx = mix(x2 + W / 2, GX + (campos.lugarX ?? 0.5) * GW, entra), cy = mix(Y + H / 2, Y + (campos.lugarY ?? 0.33) * H, entra)
  const n = P(campos.tempoNome ?? 2.48, 0.35, quica), c = P(campos.tempoCargo ?? 3.18, 0.35, quica)
  const luz = T > tf + 0.2 ? Math.exp(-(T - tf - 0.2) * 3) : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {grupo > 0 ? (
        <Quadro src={campos.imagem3} a={g} x={GX} y={Y} w={GW} h={H} transform={`translateX(${(1 - grupo) * 900}px) rotate(${abalo(tf + 0.2, 2)}deg) scale(${1 + luz * 0.05})`} dentro={<Brilho x={(campos.lugarX ?? 0.5) * GW} y={(campos.lugarY ?? 0.33) * H} r={260} o={luz} />} />
      ) : null}
      {entra < 1 ? (
        <Quadro src={campos.imagem2} a={b} x={cx - W / 2} y={cy - H / 2} w={W} h={H} o={1 - Math.max(0, entra - 0.6) / 0.4} transform={`translateY(${(1 - chega) * 1000}px) rotate(${(e1 * 7 - e2 * 3) * (1 - entra) + abalo(te, 4)}deg) scale(${1 - entra * 0.72})`} />
      ) : null}
      {cai > 0 && voa < 1.2 ? <Texto x={1200} y={330} tam={330} claro o={Math.min(1, cai)} dx={voa * 1100} dy={(1 - cai) * -500 - voa * 700} giro={voa * 260 + Math.sin(T * 6) * 4}>?</Texto> : null}
      <Quadro src={campos.imagem} a={a} x={x1} y={Y} w={W} h={H} transform={`rotate(${(1 - resp) * -8 + (e1 - e2) * 5}deg)`} />
      <Texto x={x1 + W / 2} y={855} tam={88} o={n} dy={(1 - n) * 80}>{campos.nome}</Texto>
      <Texto x={x1 + W / 2 + 60} y={955} tam={62} o={c} dx={(1 - c) * -300}>{campos.cargo}</Texto>
    </Pagina>
  )
}
