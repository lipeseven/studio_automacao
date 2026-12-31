import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, CX, CY, Desenho, MAGENTA, Malha, Midia, ROXO, Tela, Texto, Toca, borrao, cam, caminho, lugar, mix, num, quebra, quica, recorte, solta, suave, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Portal que vira túnel',
  descricao: 'Continua a peça das tocas ligadas: o miolo da roda se abre em portal, o lugar que falta é marcado, e a câmera mergulha pelo túnel até a arte do outro lado tomar a tela. Para passagens e lugares de origem.',
  motor: 'remotion',
  campos: { ...cam('', 'Outro lado'), ...cam('2', 'Fundo'), tempoAbre: num('O portal se abre em (s)', 1.54), rotulo: txt('Rótulo do lugar que falta'), tempoFalta: num('O lugar que falta é marcado em (s)', 1.88), tempoTunel: num('A câmera mergulha em (s)', 3.06), tempoChega: num('A arte toma a tela em (s)', 5.1) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const tt = campos.tempoTunel ?? 3.06, tc = campos.tempoChega ?? 5.1
  const abre = P(campos.tempoAbre, 0.6, quica), falta = P(campos.tempoFalta, 0.35, quica), some = P(tt - 0.1, 0.35)
  const mergulho = P(tt, Math.max(0.6, tc - tt), suave), k = mix(1, 3.4, mergulho), arte = P(tt, Math.max(0.6, tc - tt) * 0.85, solta)
  const [fx, fy] = lugar(0, k)
  const miolo = borrao(CX, CY, 520 * abre * k, 275 * abre * k, 3, 0.09, 40, T)
  const janela = borrao(CX, CY, 520 * k * arte * 1.02, 275 * k * arte * 1.02, 3, 0.09, 40, T)
  return (
    <Tela src={campos.imagem2} a={{ ...a2, z: a2.z * mix(1, 1.6, mergulho) }}>
      <AbsoluteFill style={{ background: '#0B0514', opacity: 0.5 + mergulho * 0.4 }} />
      <Desenho>
        <Malha fora={1} dentro={1} k={k} oDentro={1 - Math.min(1, abre)} />
        {abre > 0 ? (
          <>
            <path d={caminho(miolo)} fill={ABISMO} stroke={ROXO} strokeWidth={14} strokeLinejoin="round" />
            {/* Anéis do túnel vindo na direção da câmera. */}
            {[0, 1, 2, 3, 4].map((i) => { const u = (i / 5 + T * 0.28 + mergulho * 1.4) % 1, r = u * u * 0.96 * abre; return <path key={i} d={caminho(borrao(CX, CY, 520 * k * r, 275 * k * r, i * 7, 0.13, 34, T))} fill="none" stroke={i % 2 ? MAGENTA : ROXO} strokeWidth={4 + u * 14} opacity={Math.sin(u * Math.PI) * 0.8} strokeLinejoin="round" /> })}
          </>
        ) : null}
      </Desenho>
      {arte > 0 ? <div style={{ position: 'absolute', inset: 0, clipPath: recorte(janela) }}><Midia src={campos.imagem} a={a} /></div> : null}
      <Desenho>
        {arte > 0 && arte < 1 ? <path d={caminho(janela)} fill="none" stroke="#CDA6FF" strokeWidth={12} strokeLinejoin="round" opacity={1 - arte * 0.6} /> : null}
        {Array.from({ length: 11 }, (_, i) => { const [x, y] = lugar(i + 1, k); return <Toca key={i} x={x} y={y} r={74} s={(i + 1) * 5} q={k * (1 + 0.05 * Math.sin(T * 3 + i))} achata={0.6} /> })}
        {falta > 0 && some < 1 ? <g opacity={1 - some}><ellipse cx={fx} cy={fy} rx={90 * falta} ry={58 * falta} fill="none" stroke="#111" strokeWidth={20} /><ellipse cx={fx} cy={fy} rx={90 * falta} ry={58 * falta} fill="none" stroke="#fff" strokeWidth={9} strokeDasharray="22 16" strokeDashoffset={-T * 50} /></g> : null}
      </Desenho>
      <Texto x={1480} y={165} tam={112} claro o={falta * (1 - P(tt - 0.2, 0.6))} esc={mix(1.4, 1, falta)} giro={-3}>{quebra(campos.rotulo)}</Texto>
    </Tela>
  )
}
