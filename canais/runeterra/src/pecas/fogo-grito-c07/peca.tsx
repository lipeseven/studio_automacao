import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, cai, Chama, Cidade, Desenho, mix, num, OURO, Penas, quica, Riscado, rnd, suave, Tela, Texto, TOPOS, txt, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Fogo, olhar e grito',
  descricao: 'Bolas de fogo caem sobre uma cidade em silhueta; uma figura alada de luz surge no alto e os olhos da personagem acendem para ela; então ela grita uma palavra enorme e a outra é riscada à mão. Para confronto que termina em apelo.',
  motor: 'remotion',
  campos: {
    ...arte, tempoFogo: num('O fogo cai em (s)', 0.94), tempoEncara: num('A figura surge no céu em (s)', 2.5), tempoGrita: num('O grito começa em (s)', 4.92),
    palavra: txt('Palavra gritada'), tempoPalavra: num('Palavra gritada em (s)', 5.84), negada: txt('Palavra negada'), tempoNegada: num('Palavra negada em (s)', 7.12),
    olhosX: num('Olhos, X (0 a 1)', 0.355), olhosY: num('Olhos, Y (0 a 1)', 0.2), bocaX: num('Boca, X (0 a 1)', 0.35), bocaY: num('Boca, Y (0 a 1)', 0.27),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFogo ?? 0.94, te = campos.tempoEncara ?? 2.5, tg = campos.tempoGrita ?? 4.92, tj = campos.tempoPalavra ?? 5.84, tn = campos.tempoNegada ?? 7.12
  const foge = P(te, 0.9, suave) * 170 + P(tj - 0.5, 0.8, suave) * 520, surge = P(te - 0.1, 1.1), some = P(tj - 0.4, 0.9, suave), olha = P(te + 0.3, 0.5), grita = P(tg, 0.4), jus = P(tj - 0.05, 0.35, quica), neg = P(tn - 0.05, 0.35, quica), cede = P(tn + 0.5, 0.5, quica)
  const ox = (campos.olhosX ?? 0.355) * 1920, oy = (campos.olhosY ?? 0.2) * 1080, bx = (campos.bocaX ?? 0.35) * 1920, by = (campos.bocaY ?? 0.27) * 1080
  const irma = [1520, mix(-260, 470, surge) + Math.sin(T * 2.4) * 14 - some * 760]
  const letras = [...String(campos.palavra ?? '')]
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tj, 18)} dy={TOPOS.reduce((s, _, i) => s + abalo(tf + 0.4 + i * 0.12, 4), 0) + Math.sin(T * 40) * 2.5 * grita} filtro={`brightness(${1 - P(tf, 0.8) * 0.12 + grita * 0.1})`}
      preso={<Brilho x={ox} y={oy} r={120 + Math.sin(T * 9) * 10} o={olha * 0.75} cor={VIOLETA} />}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, opacity: P(tf + 0.3, 0.8) * (0.75 - some * 0.4), background: 'linear-gradient(0deg, rgba(240,100,15,0.95), rgba(240,100,15,0))' }} />
      <Brilho x={irma[0]} y={irma[1] - 170} r={430 + Math.sin(T * 3) * 20} o={surge * 0.75 * (1 - some)} />
      <Desenho>
        {surge > 0 && some < 1 ? <Boneco x={irma[0]} y={irma[1]} s={1.5} cor="#7A4A0C" asas={OURO} abre={0.9 + Math.sin(T * 5) * 0.12} /> : null}
        {some < 1 ? <g opacity={1 - some}><Penas T={T} t0={te + 0.4} n={7} x0={1150} x1={1880} y0={260} v={190} /></g> : null}
        <g transform={`translate(0 ${foge})`}>
          <Cidade alt={0.6} sobe={P(0, 0.6, quica)} cor="#160D12" />
          {TOPOS.map(([x, h], i) => {
            const t0 = tf + i * 0.12, q = P(t0, 0.4, cai), f = P(t0 + 0.38, 0.5), y = 1090 - h * 0.6
            return <g key={i}>{q > 0 && q < 1 ? <g transform={`translate(${mix(x + 260, x, q)} ${mix(-160, y, q)}) rotate(22)`}><Chama s={1.1} T={T} i={i} /></g> : null}<Chama x={x} y={y + 26} s={f * (0.8 + rnd(i) * 0.6)} T={T} i={i} /></g>
          })}
        </g>
        {Array.from({ length: 8 }, (_, i) => { const t = T - tg - i * 0.42; return t > 0 && t < 1.3 ? <ellipse key={i} cx={bx} cy={by} rx={60 + t * 880} ry={40 + t * 560} fill="none" stroke="#F3C6FF" strokeWidth={22 * (1 - t / 1.3)} opacity={0.7 * (1 - t / 1.3)} /> : null })}
      </Desenho>
      <div style={{ position: 'absolute', left: 960, top: 640, transform: `translate(-50%, -50%) scale(${0.3 + 0.7 * jus})`, opacity: Math.min(1, jus), display: 'flex' }}>
        {letras.map((l, i) => <div key={i} style={{ position: 'relative', width: 142, height: 270, transform: `translateY(${Math.sin(T * 9 + i * 0.8) * 5}px)` }}><Texto x={71} y={135} tam={250} claro>{l}</Texto></div>)}
      </div>
      <Texto x={960} y={895} tam={150} claro o={neg} dy={(1 - neg) * 90 + cede * 26} giro={cede * 5}><Riscado q={P(tn + 0.18, 0.35)} semente={11}>{campos.negada}</Riscado></Texto>
    </Tela>
  )
}
