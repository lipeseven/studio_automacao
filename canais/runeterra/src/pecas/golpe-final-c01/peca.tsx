import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AbsoluteFill } from 'remotion'
import { Brilho, C, cai, cam, Desenho, mix, num, quica, rnd, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'
import { Asose } from '../suplica-aspecto-c01/base'

export const meta: MetaDaPeca = {
  nome: 'Escudo contra o golpe final',
  descricao: 'Tela cheia: uma guerreira ferida manca até o lado do herói, ergue o escudo e apara um raio que desce do alto; o escudo racha, ela se desfaz em luz e tudo termina em branco. Para sacrifícios.',
  motor: 'remotion',
  campos: { ...cam(), tempoErgue: num('Ela ergue o escudo em (s)', 1.48), tempoGolpe: num('O raio bate no escudo em (s)', 3.46), tempoSome: num('Ela começa a se desfazer em (s)', 4.52), tempoExplode: num('A explosão toma a tela em (s)', 5.38) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoErgue ?? 1.48, tg = campos.tempoGolpe ?? 3.46, ts = campos.tempoSome ?? 4.52, tx = campos.tempoExplode ?? 5.38
  const manca = P(0, te - 0.1, suave), ergue = P(te, 0.5, quica), junta = P(tg - 0.75, 0.75, suave), raio = P(tg - 0.12, 0.12, cai), forca = raio > 0 ? 1 : 0, racha = P(tg + 0.35, 0.8), some = P(ts, 0.9, suave), explode = P(tx - 0.35, 0.95, cai)
  const treme = forca * (1 - some) * Math.sin(T * 47) * 5
  const x = mix(-260, 440, manca) + treme, y = 1130 + forca * 18 + Math.abs(Math.sin(T * 6)) * -20 * (manca < 1 ? 1 : 0), s = 2.9
  const ex = x - 44 * s, ey = y - 172 * s
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tg, 26, 2.2) + treme * 0.8} dy={abalo(tg + 0.02, 18, 2.2)} filtro={`brightness(${1 - junta * 0.4 + raio * 0.35}) saturate(${1 - junta * 0.3})`}>
      <Brilho x={40} y={-20} r={mix(120, 620, junta)} o={junta * (0.8 + 0.15 * Math.sin(T * 15))} cor="190,90,255" />
      {raio > 0 ? <Desenho>
        {[{ w: 150, c: '#8E3BD6', o: 0.5 }, { w: 84, c: '#D9A6FF', o: 0.85 }, { w: 34, c: '#fff', o: 1 }].map((k) => <path key={k.w} d={`M -80 -120 L ${mix(-80, ex, raio)} ${mix(-120, ey, raio)}`} stroke={k.c} strokeWidth={k.w * (1 + 0.12 * Math.sin(T * 33))} opacity={k.o} strokeLinecap="round" />)}
      </Desenho> : null}
      <Desenho>
        <Asose x={x} y={y} s={s} giro={mix(16, 0, ergue) + forca * 5 * (1 - some)} passo={manca > 0 && manca < 1 ? Math.sin(T * 6) * 26 : 0} ergue={ergue} racha={racha} linha={some > 0 ? '#FFF3C0' : '#FFD9A0'} o={1 - some} />
        {raio >= 1 ? Array.from({ length: 22 }, (_, i) => { const k = (T * 1.9 + rnd(i)) % 1, g = -0.6 + rnd(i + 30) * 3.3; return <path key={i} d={`M ${ex + Math.cos(g) * (90 + k * 420)} ${ey + Math.sin(g) * (90 + k * 420) - 60} l ${Math.cos(g) * 44} ${Math.sin(g) * 44}`} stroke={i % 2 ? '#E9C6FF' : '#FFE79A'} strokeWidth={9} strokeLinecap="round" opacity={(1 - k) * (1 - explode)} /> }) : null}
        {some > 0 ? Array.from({ length: 40 }, (_, i) => { const q = Math.max(0, some * 1.4 - rnd(i) * 0.4); return q > 0 ? <circle key={i} cx={x + (rnd(i + 11) - 0.5) * 230 + Math.sin(T * 2 + i) * 30 * q} cy={y - rnd(i + 23) * 590 - q * 260} r={5 + rnd(i + 5) * 11} fill="#FFF3C0" opacity={Math.max(0, Math.min(1, q * 4))} /> : null }) : null}
      </Desenho>
      <Brilho x={ex} y={ey} r={260 + some * 700} o={raio * (0.8 + 0.1 * Math.sin(T * 20))} cor="255,220,150" />
      {explode > 0 ? <AbsoluteFill style={{ background: `radial-gradient(circle at ${(ex / 19.2).toFixed(1)}% ${(ey / 10.8).toFixed(1)}%, #fff 0%, #fff ${(explode * 100).toFixed(1)}%, rgba(255,226,150,${Math.min(1, explode * 1.4).toFixed(3)}) ${(explode * 118 + 8).toFixed(1)}%, rgba(255,190,90,0) ${(explode * 150 + 14).toFixed(1)}%)` }} /> : null}
      {explode > 0 ? <AbsoluteFill style={{ background: '#fff', opacity: Math.max(0, explode * 2 - 1) }} /> : null}
    </Tela>
  )
}
