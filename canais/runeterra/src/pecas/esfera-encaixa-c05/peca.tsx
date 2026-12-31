import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Esfera, Fenda, Malha, ROXO, Tela, Toca, Traco, cai, cam, limita, lugar, mix, naTela, num, quica, solta, suave, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Esfera que completa a roda',
  descricao: 'Arte em tela cheia espiada por uma fresta entre pedras: no ataque, a fresta se encolhe de susto e uma lança sai partida; uma esfera escura é arrancada da boca da criatura, a roda de tocas aparece e a esfera voa até o lugar que faltava. Fecha a história das peças Tocas que formam um desenho e Portal que vira túnel.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Largura ÷ altura da arte', 1.6946), bocaX: num('Boca na arte: X (0 a 1)', 0.54), bocaY: num('Boca na arte: Y (0 a 1)', 0.52),
    tempoDevora: num('O ataque em (s)', 1.92), tempoArranca: num('A esfera é arrancada em (s)', 3.54), tempoPulsa: num('A esfera pulsa em (s)', 4.94),
    tempoTocas: num('A roda de tocas aparece em (s)', 5.3), tempoEncaixa: num('A esfera voa para o lugar em (s)', 6.14),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDevora ?? 1.92, ta = campos.tempoArranca ?? 3.54, tp = campos.tempoPulsa ?? 4.94, tt = campos.tempoTocas ?? 5.3, te = campos.tempoEncaixa ?? 6.14
  const [bx, by] = naTela(a, campos.proporcaoArte ?? 1.6946)(campos.bocaX ?? 0.54, campos.bocaY ?? 0.52)
  const fresta = P(0, 0.5, suave) * (1 - P(tt - 0.1, 0.6, suave))
  const susto = P(td, 0.16) * (1 - P(td + 0.5, 0.7, suave)), respira = Math.sin(T * 5) * 0.08
  const sai = P(ta, 0.75, quica), voa = P(te, 0.45, cai), encaixou = te + 0.45, fecha = P(encaixou, 0.45, suave)
  const roda = P(tt, 0.5, suave), pulso = Math.max(0, Math.sin(limita((T - tp) / 0.4) * Math.PI))
  const [lx, ly] = lugar(0)
  const ex = mix(mix(bx, 960, sai), lx, voa), ey = mix(mix(by, 440, sai), ly, voa) - Math.sin(voa * Math.PI) * 90
  const r = mix(150 * sai * (1 + pulso * 0.22), 70, voa) * (1 + Math.sin(T * 7) * 0.03)
  const fio = P(ta, 0.1) * (1 - P(ta + 0.55, 0.3))
  const lanca = limita((T - td - 0.2) / 1.1), onda = limita((T - encaixou) / 0.7)
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(td + 0.12, 20) + abalo(ta, 12) + abalo(encaixou, 16)} dy={abalo(td + 0.15, 11)}>
      <AbsoluteFill style={{ background: '#0B0514', opacity: roda * 0.72 }} />
      {roda > 0 ? (
        <Desenho>
          <Malha fora={P(tt, 0.6, suave)} dentro={P(tt + 0.1, 0.6, suave)} />
          <Malha fora={1} dentro={1} fecha={fecha} cor="#CDA6FF" o={fecha} />
          {Array.from({ length: 11 }, (_, i) => { const [x, y] = lugar(i + 1); return <Toca key={i} x={x} y={y} r={74} s={(i + 1) * 5} q={P(tt + i * 0.035, 0.35, quica) * (1 + 0.07 * Math.sin(T * 12 + i) * fecha)} achata={0.6} /> })}
          {fecha < 1 ? <ellipse cx={lx} cy={ly} rx={90 * roda} ry={58 * roda} fill="none" stroke="#fff" strokeWidth={9} strokeDasharray="22 16" strokeDashoffset={-T * 50} opacity={1 - fecha} /> : null}
          {onda > 0 && onda < 1 ? <ellipse cx={lx} cy={ly} rx={90 + solta(onda) * 900} ry={58 + solta(onda) * 560} fill="none" stroke={ROXO} strokeWidth={26 * (1 - onda)} /> : null}
        </Desenho>
      ) : null}
      {lanca > 0 && lanca < 1 ? (
        <Desenho>
          {[-1, 1].map((l) => (
            <g key={l} transform={`translate(${bx + l * lanca * 620} ${by - Math.sin(lanca * Math.PI * 0.8) * 420 + lanca * lanca * 900}) rotate(${l * (30 + lanca * 420)}) scale(${mix(0.7, 1.5, lanca)})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
              <path d="M -9 110 L -8 -70 L 0 -92 L 5 -66 L 11 -80 L 10 110 Z" fill="#7A4B22" />
              {l > 0 ? <path d="M -30 108 L 0 200 L 31 108 Z" fill="#D8DEE8" /> : null}
            </g>
          ))}
        </Desenho>
      ) : null}
      <Fenda q={fresta} aperta={susto * 2.2 + respira} />
      <Desenho>
        {fio > 0 ? <g opacity={fio}>{[-46, 0, 46].map((d, i) => <g key={d}><Traco de={[bx + d, by]} ate={[ex + d * 0.6, ey + r * 0.5]} q={1} s={i + 4} w={20} /><Traco de={[bx + d, by]} ate={[ex + d * 0.6, ey + r * 0.5]} q={1} s={i + 4} w={10} cor={ROXO} /></g>)}</g> : null}
        {sai > 0 ? <Esfera x={ex} y={ey} r={r} T={T} /> : null}
      </Desenho>
    </Tela>
  )
}
