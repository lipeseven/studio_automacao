import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Chama, Desenho, Lua, LUAR, mix, num, pag, Pagina, pousa, Quadro, quica, Risca, Sol, suave, Tocha, Traco, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Templo que some',
  descricao: 'Um templo desenhado é atacado com tochas; o quadro ao lado lança uma ponte de luz, os dois ficam translúcidos e sobem para outro plano, e os atacantes ficam diante do chão vazio. Para fugas mágicas de um lugar inteiro.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoAtaca: num('O ataque chega em (s)', 0.56), tempoFogo: num('O templo pega fogo em (s)', 1.2), tempoLuz: num('A luz sai do quadro em (s)', 3.08), tempoLeva: num('O templo sobe em (s)', 4.46) },
}

const Templo = ({ azul }: { azul: number }) => (
  <g stroke={azul > 0.5 ? '#3C6FB8' : '#111'} strokeWidth={9} strokeLinejoin="round">
    <path d="M -270 0 L -262 -42 L 264 -40 L 270 0 Z" fill={azul > 0.5 ? '#CFE6FF' : '#8D8FA8'} />
    {[-200, -96, 96, 200].map((x) => <path key={x} d={`M ${x - 26} -42 L ${x - 21} -262 L ${x + 22} -260 L ${x + 27} -42 Z`} fill={azul > 0.5 ? '#E6F2FF' : '#B9BBD0'} />)}
    <path d="M -46 -42 L -44 -170 Q 0 -222 46 -168 L 48 -42 Z" fill={azul > 0.5 ? '#7FB2F0' : '#2B2F63'} />
    <path d="M -290 -258 L -4 -420 L 292 -254 Z" fill={azul > 0.5 ? '#CFE6FF' : '#8D8FA8'} />
    <g transform="translate(4 -316) scale(0.42)"><Lua cor="#EAF4FF" w={14} /></g>
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLeva ?? 4.46, fogo = P(campos.tempoFogo, 0.8) * (1 - P(campos.tempoLuz, 0.9)), luz = P(campos.tempoLuz, 0.7, suave), bolha = P((campos.tempoLuz ?? 3.08) + 0.5, 0.6, quica), leva = P(tl, 1.1, suave), azul = P(tl - 0.1, 0.6, suave), pisa = P(tl + 0.5, 0.4)
  const ty = -leva * 285 + Math.sin(T * 2) * 8 * leva
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Brilho x={560} y={760 + ty} r={520} o={bolha * 0.55} />
      <Desenho>
        <Traco de={[60, 962]} ate={[1860, 960]} q={1} s={4} />
        {azul > 0 ? <ellipse cx={560} cy={962} rx={290} ry={20} fill="none" stroke="#111" strokeWidth={6} strokeDasharray="20 18" opacity={azul * 0.7} /> : null}
        <g transform={`translate(${560 + abalo(campos.tempoFogo, 12, 3)} ${958 + ty}) scale(${mix(1.12, 1, leva)})`}>
          <g opacity={1 - azul}><Templo azul={0} /></g><g opacity={azul * (0.78 + 0.12 * Math.sin(T * 5))}><Templo azul={1} /></g>
          {[[-150, -330], [130, -345], [-215, -120], [205, -150]].map(([x, y], i) => <Chama key={i} x={x} y={y} s={fogo * (0.75 + (i % 2) * 0.3)} T={T} i={i} />)}
          {bolha > 0 ? <ellipse cy={-190} rx={350 * bolha} ry={280 * bolha} fill={LUAR} fillOpacity={0.22} stroke="#6FA6EE" strokeWidth={9} strokeDasharray="70 16" strokeDashoffset={-T * 60} /> : null}
        </g>
        {[60, 175, 955, 1070].map((x, i) => {
          const q = P((campos.tempoAtaca ?? 0.56) + i * 0.1, 0.6), lado = i < 2 ? 1 : -1, susto = pisa * (i % 2 ? 1 : -1)
          const vai = lado * (P((campos.tempoAtaca ?? 0.56) + 0.36, 0.7, suave) * 60 + pisa * 90)
          return q > 0 ? <Boneco key={i} x={mix(lado > 0 ? -160 : 2080, x, q) + vai} y={1035} s={lado * 0.98} sy={0.98} cor="#5B3410" passo={q < 1 ? Math.sin(T * 16) * 30 : 0} giro={Math.sin(T * 9 + i) * 5 * (1 - leva) + susto * 9}><Tocha T={T} i={i} apaga={pisa * 0.6} /><g transform="translate(0 -84) scale(0.2)"><Sol T={T} /></g></Boneco> : null
        })}
        <Risca d="M 1130 420 C 1010 330 900 420 800 600" q={luz} cor="#6FA6EE" w={26} o={0.55 + 0.25 * Math.sin(T * 9)} /><Risca d="M 1130 480 C 1000 420 930 500 830 680" q={luz} cor="#EAF4FF" w={12} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1130} y={165} w={690} h={650} transform={`translateY(${(1 - P(0, 0.6, pousa)) * -60 - luz * 10 + Math.sin(T * 1.8) * (4 + 7 * leva)}px)`} o={1 - azul * 0.18}
        dentro={<div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(200deg, rgba(120,180,255,0.75), rgba(180,215,255,0.25))', opacity: azul }} />} />
    </Pagina>
  )
}
