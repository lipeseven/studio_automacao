import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, MAGENTA, Tela, Texto, cai, cam, caminho, limita, mix, num, partes, pontosDoRasgo, quica, suave, tempos, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'
import { Cidade } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Mar que engole a cidade e dá à luz alguém',
  descricao: 'Arte em tela cheia: uma fenda se abre no céu, uma cidade com nome se ergue ao pé da tela e um mar de cor viva a engole; do mar sobem três palavras, que afundam de volta, e delas nasce a figura recortada, com o título. Para quem é feito daquilo que devorou.',
  motor: 'remotion',
  campos: {
    ...cam(), figura: { tipo: 'imagem', rotulo: 'Quem nasce (.png sem fundo)', padrao: '' }, proporcaoFigura: num('Proporção da figura (largura ÷ altura)', 0.66),
    tempoFenda: num('A fenda abre em (s)', 0.96), cidade: txt('Nome da cidade'), tempoCidade: num('Nome da cidade em (s)', 1.94), tempoMar: num('O mar sobe em (s)', 2.98), tempoBarco: num('O barco é puxado em (s)', 5.04),
    palavras: txt('Três palavras (separadas por |)'), temposPalavras: txt('Cada palavra em (s)', '7.08 8 8.84'), tempoNasce: num('A figura nasce em (s)', 9.62), nome: txt('Título de quem nasce'), tempoNome: num('Título em (s)', 10.14), corMar: { tipo: 'cor', rotulo: 'Cor do mar', padrao: '#7A56C9' },
  },
}

const POS = [[430, 430], [960, 300], [1490, 430]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMar ?? 2.98, tb = campos.tempoBarco ?? 5.04, tn = campos.tempoNasce ?? 9.62, ts = tempos(campos.temposPalavras), ws = partes(campos.palavras)
  const fenda = P(campos.tempoFenda, 0.5, quica), ergue = P(0.15, 0.8, quica), rot = P(campos.tempoCidade, 0.35, quica), mar = P(tm, 1.15, suave), afunda = P(tm + 0.45, 1.3, cai), mais = P(tb, 0.7, suave), nasce = P(tn, 0.8, quica), nome = P(campos.tempoNome, 0.35, quica), escuro = P(tm + 1, 1.4) * 0.35 + P(tn, 0.5) * 0.3
  const nivel = (x: number, k: number) => mix(1260, 690 - mais * 90 + k * 60, limita(mar * 1.9 - (1 - x / 1920) * 0.9)) + Math.sin(x / 170 + T * 2.2 + k * 1.7) * 20 + Math.sin(x / 67 - T * 3 + k) * 7
  const onda = (k: number) => `M -40 1200 ${Array.from({ length: 51 }, (_, i) => `L ${-40 + i * 40} ${nivel(-40 + i * 40, k).toFixed(1)}`).join(' ')} L 1960 1200 Z`
  const H = 900, W = H * (campos.proporcaoFigura || 0.66), cor = campos.corMar ?? '#7A56C9'
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(campos.tempoFenda, 14) + abalo(tm + 0.5, 16, 4)}>
      <AbsoluteFill style={{ background: '#0E0618', opacity: escuro }} />
      <Desenho>
        {fenda > 0.02 ? <g>
          <path d={caminho(pontosDoRasgo(1480, 300, 100 * fenda + Math.sin(T * 5) * 5, 280 * fenda, 4))} fill={MAGENTA} stroke="#111" strokeWidth={12} strokeLinejoin="round" />
          <path d={caminho(pontosDoRasgo(1480, 300, 58 * fenda + Math.sin(T * 5) * 4, 236 * fenda, 4))} fill="#12071F" />
        </g> : null}
        {afunda < 1 ? <g transform={`translate(0 ${afunda * 620}) rotate(${afunda * 5} 960 1080)`}><Cidade sobe={ergue} alt={0.62} cor="#2A1B3D" acesa={(i) => 1 - limita(mar * 2 - (1 - i / 11))} /></g> : null}
      </Desenho>
      {afunda < 1 ? <Texto x={960} y={600 + afunda * 640} tam={150} claro o={rot} esc={mix(1.5, 1, rot)} giro={afunda * 16}>{campos.cidade}</Texto> : null}
      <Desenho>
        <path d={onda(-1)} fill="#4B2F8F" stroke="#111" strokeWidth={9} />
        {T > tm && T < tb + 1.2 ? (() => { const f = P(tb, 1.05, cai), x = 420 + (T - tm) * 40; return <g transform={`translate(${x} ${nivel(x, -0.5) + 8 + f * 420}) rotate(${Math.sin(T * 2.4) * 6 - f * 62})`} stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -8 -30 L -4 -210 L 8 -210 L 10 -30 Z" fill="#7A4B22" /><path d="M 14 -196 Q 104 -150 96 -62 L 14 -56 Z" fill="#F4EAD2" /><path d="M -118 -40 L 122 -40 Q 104 34 60 36 L -66 36 Q -106 30 -118 -40 Z" fill="#A5682E" /></g> })() : null}
      </Desenho>
      {campos.figura && nasce > 0 ? <Img src={staticFile(campos.figura)} style={{ position: 'absolute', height: H, width: W, left: 960 - W / 2, top: mix(1140, 90, nasce) + Math.sin(T * 1.9) * 7, transform: `rotate(${Math.sin(T * 1.4) * 1.1}deg)`, transformOrigin: '50% 100%' }} /> : null}
      <Desenho>
        <path d={onda(1)} fill={cor} stroke="#111" strokeWidth={9} />
        {Array.from({ length: 9 }, (_, i) => { const x = 110 + i * 215; return <path key={i} d={`M ${x + Math.sin(T * 1.6 + i) * 16} ${nivel(x, 1) + 70 + (i % 3) * 66} q 30 -16 60 0 q 30 16 60 0`} fill="none" stroke="#C9B3F5" strokeWidth={9} strokeLinecap="round" opacity={mar} /> })}
      </Desenho>
      {ws.slice(0, 3).map((w, i) => {
        const q = P(ts[i], 0.55, quica), v = P(tn - 0.12 + i * 0.05, 0.42, cai); if (q <= 0 || v >= 1) return null
        return <Texto key={i} x={mix(POS[i][0], 960, v)} y={mix(mix(820, POS[i][1], q), 780, v) + Math.sin(T * 2.4 + i * 2) * 9} tam={118} claro o={Math.min(1, q * 2)} esc={mix(0.4, 1, q) * (1 - v * 0.8)} giro={(i - 1) * 4 + v * 50}>{w}</Texto>
      })}
      <Texto x={960} y={945} tam={160} claro o={nome} esc={mix(1.5, 1, nome)}>{campos.nome}</Texto>
    </Tela>
  )
}
