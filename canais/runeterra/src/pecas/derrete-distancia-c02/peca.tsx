import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ACIDO, Desenho, Fio, Pagina, Quadro, Texto, Traco, cai, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Reforços e alvo que derrete de longe',
  descricao: 'Página branca: três reforços se empilham ao lado do quadro e são absorvidos por ele; o quadro vai para o canto e cospe tiros em arco até a palavra do outro lado, que derrete, com a distância medida embaixo.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    reforco1: txt('Reforço 1'), tempo1: num('Reforço 1 em (s)', 0.9), reforco2: txt('Reforço 2'), tempo2: num('Reforço 2 em (s)', 3.6), reforco3: txt('Reforço 3 (linhas com |)'), tempo3: num('Reforço 3 em (s)', 4.6),
    tempoVira: num('O quadro absorve tudo em (s)', 5.8),
    alvo: txt('Alvo'), tempoAlvo: num('O alvo cai em (s)', 6.5), tempoDerrete: num('O alvo derrete em (s)', 7.4),
    medida: txt('Medida'), tempoMedida: num('Medida em (s)', 8.5),
    corTiro: { tipo: 'cor', rotulo: 'Cor dos tiros', padrao: ACIDO },
  },
}

const BASE = 845

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const cor = campos.corTiro ?? ACIDO, tv = campos.tempoVira ?? 5.8, ta = campos.tempoAlvo ?? 6.5, td = campos.tempoDerrete ?? 7.4
  const entra = P(0, 0.5, quica), vira = P(tv + 0.15, 0.75, suave)
  const golpes = [campos.tempo1, campos.tempo2, campos.tempo3].reduce((s: number, t) => s + P(t, 0.4, quica) * 0.03, 0)
  const engole = P(tv, 0.4, quica) * (1 - vira) * 0.08
  const reforco = (s: string, t: number | undefined, y: number, i: number) => {
    const n = P(t, 0.4, quica), v = P(tv + i * 0.06, 0.45, cai)
    return <Texto key={i} x={mix(1370, 560, v)} y={mix(y, 560, v)} tam={104} o={n * (1 - Math.max(0, v - 0.7) / 0.3)} dx={(1 - n) * 420} esc={1 - v * 0.8}>{`+ ${String(s ?? '').split('|').join('\n')}`}</Texto>
  }
  const cai1 = P(ta, 0.4, cai), derrete = P(td, 2.3, suave)
  const boca: [number, number] = [500, 690], alvo: [number, number] = [1540, 735]
  const tiros = Array.from({ length: 12 }, (_, i) => ({ i, t0: td - 0.5 + i * 0.27 })).filter((s) => T > s.t0 && T < s.t0 + 0.55)
  const recuo = Array.from({ length: 12 }, (_, i) => T - (td - 0.5 + i * 0.27)).reduce((s, t) => s + (t > 0 ? Math.exp(-t * 16) * 14 : 0), 0)
  const m = P(campos.tempoMedida, 0.7, solta), nm = P(campos.tempoMedida, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {derrete > 0 ? <ellipse cx={1540} cy={BASE + 6} rx={mix(120, 350, derrete)} ry={mix(6, 32, derrete)} fill={cor} stroke="#111" strokeWidth={8} /> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={200} y={195} w={720} h={650} origem="0% 100%" transform={`translate(${(1 - entra) * -1100 - vira * 90 - recuo}px, 0) rotate(${(1 - entra) * -6 + Math.sin(T * 1.8) * 0.6}deg) scale(${mix(1 + golpes + engole, 0.56, vira)})`} />
      {reforco(campos.reforco1, campos.tempo1, 330, 0)}
      {reforco(campos.reforco2, campos.tempo2, 520, 1)}
      {reforco(campos.reforco3, campos.tempo3, 750, 2)}
      {cai1 > 0 ? (
        <div style={{ position: 'absolute', left: 1140, width: 800, top: BASE - 190, height: 190, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', transform: `translate(${abalo(ta + 0.4, 7)}px, ${(1 - cai1) * -900}px)` }}>
          {Array.from(String(campos.alvo ?? '')).map((l, i) => {
            const d = Math.min(1, derrete * (0.75 + rnd(i + 2) * 0.5))
            return <span key={i} style={{ display: 'inline-block', fontSize: 158, lineHeight: 1.2, fontWeight: 700, color: '#111', transformOrigin: '50% 88%', transform: `scale(${1 + d * 0.28}, ${1 - d * 0.74}) skewX(${(rnd(i + 6) - 0.5) * 44 * d}deg)` }}>{l}</span>
          })}
        </div>
      ) : null}
      <Desenho>
        {derrete > 0 ? [0, 1, 2, 3, 4].map((i) => <Fio key={i} x={1310 + i * 116} y={BASE - 126 + derrete * 78} h={(50 + rnd(i) * 40) * Math.sin(Math.min(1, derrete * 1.4) * Math.PI * 0.5) * (1 - derrete * 0.55)} w={24} cor={cor} />) : null}
        {tiros.map(({ i, t0 }) => {
          const k = (T - t0) / 0.55, ax = alvo[0] + (rnd(i) - 0.5) * 420, ay = alvo[1] + (rnd(i + 20) - 0.5) * 70
          const pt = (q: number) => [mix(boca[0], ax, q), mix(boca[1], ay, q) - Math.sin(q * Math.PI) * 330]
          const [x, y] = pt(k), [u, v] = pt(Math.max(0, k - 0.09))
          return <g key={i}><path d={`M ${u} ${v} L ${x} ${y}`} stroke={cor} strokeWidth={22} strokeLinecap="round" opacity={0.55} /><circle cx={x} cy={y} r={25} fill={cor} stroke="#111" strokeWidth={7} /></g>
        })}
        <Traco de={[960, 925]} ate={[150, 922]} q={m} s={3} w={11} /><Traco de={[960, 925]} ate={[1800, 928]} q={m} s={6} w={11} />
        {m > 0.95 ? <><path d="M 192 890 L 148 922 L 194 956" fill="none" stroke="#111" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" /><path d="M 1758 894 L 1804 928 L 1756 962" fill="none" stroke="#111" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" /></> : null}
      </Desenho>
      <Texto x={960} y={1000} tam={82} o={nm} dy={(1 - nm) * 60}>{campos.medida}</Texto>
    </Pagina>
  )
}
