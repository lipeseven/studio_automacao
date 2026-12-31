import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Mandibulas, Midia, Pagina, Quadro, Texto, Traco, cai, cam, limita, mix, num, pag, partes, quebra, quica, solta, suave, tempos, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Planta de projeto',
  descricao: 'Página branca: o quadro rachado do personagem gira e o verso é a planta azul de um projeto; depois quatro recursos chegam pela direita e, a cada um que entra na planta, um pedaço dela vira arte de verdade, menos o lado que ainda falta. Para quem se reconstrói e junta recursos.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), abreBoca: { tipo: 'booleano', rotulo: 'Começa com mandíbulas se abrindo', padrao: false },
    tempoRacha: num('O quadro racha em (s)', 0.7), tempoVira: num('Vira planta em (s)', 1.22), palavra: txt('Palavra embaixo'), tempoPalavra: num('Palavra em (s)', 2.18),
    tempoAbre: num('A planta vai para o lado em (s)', 3.16), itens: txt('Recursos (até 4, com ; entre eles e | para quebrar linha)'), temposItens: txt('Recursos chegam em (s, separados por espaço)'),
  },
}

const W = 1040, H = 585, CORTE = 0.42
const REG: [number, number, number, number][] = [[CORTE, 0, 0.71, 0.5], [0.71, 0, 1, 0.5], [CORTE, 0.5, 0.71, 1], [0.71, 0.5, 1, 1]]
const RACHAS: [Pt, Pt][] = [[[560, -10], [500, 150]], [[500, 150], [610, 290]], [[610, 290], [520, 430]], [[520, 430], [590, 600]], [[500, 150], [250, 90]], [[610, 290], [860, 210]], [[520, 430], [300, 500]]]

// Livro, caixote, frasco com engrenagem e flor de cura; centrados em (0, 0), cerca de 130 de raio.
const Icone = ({ i, T }: { i: number; T: number }) => (
  <g stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
    {i === 0 ? <><path d="M -128 -78 Q -60 -104 0 -70 Q 60 -104 128 -78 L 128 84 Q 60 58 0 92 Q -60 58 -128 84 Z" fill="#FBF6E8" /><path d="M 0 -70 L 0 92 M -98 -38 q 34 -12 68 0 M -98 2 q 34 -12 68 0 M 30 -38 q 34 -12 68 0 M 30 2 q 34 -12 68 0" fill="none" strokeWidth={7} /></> : null}
    {i === 1 ? <><path d="M -112 -92 L 112 -96 L 116 96 L -114 92 Z" fill="#B07A42" /><path d="M -112 -40 L 114 -42 M -114 42 L 116 42" fill="none" /><path d="M -100 82 L 100 -84" strokeWidth={26} /><path d="M -100 82 L 100 -84" stroke="#8A5A2C" strokeWidth={12} /></> : null}
    {i === 2 ? <><g transform={`translate(52 34) rotate(${T * 60})`}>{[0, 45, 90, 135].map((g) => <path key={g} transform={`rotate(${g})`} d="M -16 -88 L 16 -88 L 16 88 L -16 88 Z" fill="#8F9BB3" />)}<circle r={64} fill="#8F9BB3" /><circle r={24} fill="#fff" /></g><path d="M -84 -118 L -30 -118 L -30 -46 Q 26 18 0 82 Q -12 106 -57 106 Q -102 106 -114 82 Q -140 18 -84 -46 Z" fill="#E9F6EC" /><path d="M -110 14 Q -56 -8 -4 18 Q 8 50 -4 78 Q -14 98 -57 98 Q -100 98 -110 78 Q -122 48 -110 14 Z" fill="#7BD62A" strokeWidth={5} /></> : null}
    {i === 3 ? <><path d="M 0 118 Q -14 50 0 -10" fill="none" stroke="#2F7A45" strokeWidth={18} /><path d="M -4 82 Q -78 76 -96 22 Q -30 18 -4 82 Z" fill="#5DB568" />{[0, 72, 144, 216, 288].map((g) => <path key={g} transform={`translate(2 -40) rotate(${g + Math.sin(T * 2) * 4})`} d="M 0 -8 Q -48 -52 0 -98 Q 48 -52 0 -8 Z" fill="#F08BB4" />)}<circle cx={2} cy={-40} r={22} fill="#FFD75A" /></> : null}
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRacha ?? 0.7, racha = P(tr, 0.4, solta), vira = P(campos.tempoVira, 0.55, suave), verso = vira >= 0.5, larg = Math.max(0.02, Math.abs(Math.cos(vira * Math.PI)))
  const abre = P(campos.tempoAbre, 0.6, quica), pal = P(campos.tempoPalavra, 0.35, quica), x0 = mix(440, 80, abre)
  const itens = String(campos.itens ?? '').split(';').map((s) => s.trim()).filter(Boolean).slice(0, 4), ts = tempos(campos.temposItens)
  const voo = ts.map((t, i) => Math.min(0.62, Math.max(0.4, (ts[i + 1] ?? 99) - t - 0.2)))
  const encaixa = ts.map((t, i) => P(t + voo[i] + 0.26, 0.3, solta)), soco = ts.reduce((s, t, i) => s + abalo(t + voo[i] + 0.28, 7), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={x0} y={215} w={W} h={H}
        transform={`translate(${soco}px, ${racha * (1 - vira) * 26}px) rotate(${racha * (1 - vira) * -5 + abalo(tr, 2)}deg) scaleX(${larg})`}
        filtro={verso ? 'grayscale(1) contrast(1.35) brightness(1.5)' : `grayscale(${0.4 + racha * 0.6}) brightness(${1 - racha * 0.2})`}
        dentro={verso ? (
          <>
            <div style={{ position: 'absolute', inset: 0, background: '#1C56A8', mixBlendMode: 'color' }} /><div style={{ position: 'absolute', inset: 0, background: '#2A66BC', opacity: 0.42 }} />
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.34) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.34) 2px, transparent 2px)', backgroundSize: '58px 58px' }} />
            {REG.map(([l, t, r, b], i) => encaixa[i] > 0 ? <div key={i} style={{ position: 'absolute', inset: 0, clipPath: `inset(${t * 100}% ${(1 - mix(l, r, encaixa[i])) * 100}% ${(1 - b) * 100}% ${l * 100}%)` }}><Midia src={campos.imagem} a={a} /><div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: (1 - encaixa[i]) * 0.8 }} /></div> : null)}
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
              <path d={`M 26 26 L ${W * CORTE - 20} 26 L ${W * CORTE - 20} ${H - 26} L 26 ${H - 26} Z`} fill="none" stroke="#fff" strokeWidth={6} strokeDasharray="24 18" strokeDashoffset={-T * 40} strokeLinecap="round" />
            </svg>
          </>
        ) : <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{RACHAS.map(([de, ate], i) => <g key={i}><Traco de={de} ate={ate} q={limita(racha * 2 - i * 0.14)} s={i + 2} w={15} /><Traco de={de} ate={ate} q={limita(racha * 2 - i * 0.14)} s={i + 2} w={5} cor="#fff" /></g>)}</svg>} />
      <Texto x={x0 + W / 2} y={915} tam={124} o={pal * 2} esc={mix(1.6, 1, pal)} giro={-2}>{campos.palavra}</Texto>
      {itens.map((nome, i) => {
        const t = ts[i] ?? 99, q = P(t, 0.34, quica), v = P(t + voo[i], 0.32, cai), [l, tp, r, b] = REG[i]
        if (q <= 0 || v >= 1) return null
        return (
          <React.Fragment key={i}>
            <Desenho><g transform={`translate(${mix(mix(2150, 1510, q), x0 + W * (l + r) / 2, v)} ${mix(430, 215 + H * (tp + b) / 2, v) - Math.sin(v * Math.PI) * 60}) rotate(${(1 - q) * 40 - v * 120 + Math.sin(T * 5) * 4}) scale(${mix(1.35, 0.5, v)})`}><Icone i={i} T={T} /></g></Desenho>
            <Texto x={1510} y={720} tam={partes(nome).some((s) => s.length > 11) ? 78 : 98} o={q * (1 - v)} dy={(1 - q) * 70}>{quebra(nome)}</Texto>
          </React.Fragment>
        )
      })}
      {campos.abreBoca ? <Mandibulas q={1 - P(0.02, 0.45, solta)} /> : null}
    </Pagina>
  )
}
