import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, mix, num, pag, Pagina, quica, Risca, rnd, suave, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Buraco na página',
  descricao: 'A página branca racha em silêncio e se abre num buraco com a arte lá no fundo; fiéis encapuzados se juntam na beira, jogam gado, jogam gente e por fim se jogam, todos sugados para o centro. Para abismos e sacrifícios.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoRacha: num('A página começa a rachar em (s)', 0.4), tempoAbre: num('O buraco se abre em (s)', 1.5), tempoFundo: num('O fundo se afasta em (s)', 2.1), tempoFieis: num('Os fiéis chegam em (s)', 3.1), tempoGado: num('O gado é jogado em (s)', 3.5), tempoGente: num('As pessoas são jogadas em (s)', 4.6), tempoSeJogam: num('Os fiéis se jogam em (s)', 5.7) },
}

const CX = 960, CY = 640, RX = 610, RY = 335
const FIEIS = [{ x: 130, y: 760 }, { x: 250, y: 890 }, { x: 1800, y: 750 }, { x: 1680, y: 890 }, { x: 400, y: 1010 }, { x: 1530, y: 1010 }]

function borda(qx: number, qy: number, T: number, folga = 0) {
  let d = ''
  for (let i = 0; i < 56; i++) {
    const g = (i / 56) * Math.PI * 2, r = 1 + (rnd(i + 3) - 0.5) * 0.11 + Math.sin(g * 3 + T * 1.3) * 0.018 + Math.sin(g * 5 - T) * 0.014
    d += `${i ? 'L' : 'M'} ${(CX + Math.cos(g) * (RX * r + folga) * qx).toFixed(1)} ${(CY + Math.sin(g) * (RY * r + folga) * qy).toFixed(1)} `
  }
  return d + 'Z'
}

const Vaca = () => (
  <g stroke="#111" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" transform="translate(0 40)">
    {[-62, -34, 38, 66].map((x) => <path key={x} d={`M ${x} -20 L ${x + 4} 44`} strokeWidth={20} />)}
    <path d="M -92 -70 Q -96 -106 -50 -104 L 66 -106 Q 92 -104 90 -64 Q 92 -8 50 -8 L -60 -8 Q -92 -12 -92 -70 Z" fill="#EFE3D0" />
    <path d="M -50 -102 Q -20 -60 -56 -46 Q -92 -44 -90 -78 Q -84 -100 -50 -102 Z M 20 -10 Q 14 -50 52 -48 Q 72 -30 50 -9 Z" fill="#6B4A2C" strokeWidth={5} />
    <path d="M 84 -126 Q 70 -152 88 -164 M 134 -128 Q 152 -148 138 -164" fill="none" /><path d="M 80 -128 Q 108 -140 138 -126 L 140 -72 Q 112 -50 88 -72 Z" fill="#EFE3D0" /><path d="M 88 -84 Q 112 -92 139 -84 L 138 -70 Q 112 -52 88 -72 Z" fill="#D9A0A0" strokeWidth={5} />
    <circle cx={100} cy={-106} r={4} fill="#111" /><circle cx={124} cy={-106} r={4} fill="#111" /><path d="M -92 -80 Q -124 -60 -114 -24" fill="none" />
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAbre ?? 1.5, tf = campos.tempoFieis ?? 3.1, tg = campos.tempoGado ?? 3.5, tp = campos.tempoGente ?? 4.6, tj = campos.tempoSeJogam ?? 5.7
  const apoio = identidade.paleta.apoio ?? '#1B0B2E'
  const qx = P(ta - 0.08, 0.34, quica), qy = P(ta, 0.5, quica), racha = P(campos.tempoRacha, Math.max(0.2, ta - (campos.tempoRacha ?? 0.4)), suave), fundo = P(campos.tempoFundo, 1.1, suave)
  const [fx, fy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)

  // Queda para o centro: sobe um pouco, gira e encolhe até sumir no escuro.
  const queda = (k: string, t0: number, dur: number, x0: number, y0: number, alto: number, giro: number, s: number, filho: React.ReactNode) => {
    const q = (T - t0) / dur
    if (q <= 0 || q >= 1) return null
    return <g key={k} transform={`translate(${mix(x0, CX, q)} ${mix(y0, CY, q * q) - alto * 4 * q * (1 - q)}) rotate(${giro * q * q}) scale(${s * mix(1, 0.03, q * q)})`} opacity={Math.min(1, (1 - q) * 8)}>{filho}</g>
  }
  const pessoa = (cor: string) => <Boneco x={0} y={95} pose="bracos" cor={cor} linha="#fff" />
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {/* Rachaduras: crescem do centro antes de a página ceder. */}
        <g opacity={1 - Math.min(1, qy)}>
          <Risca d="M 960 640 L 900 622 L 850 652 L 770 630 L 700 664 L 610 640" q={racha} w={9} />
          <Risca d="M 960 640 L 1030 664 L 1090 632 L 1170 656 L 1240 622 L 1330 648" q={racha} w={9} />
          <Risca d="M 850 652 L 820 712 L 760 738" q={racha * 2 - 1} w={7} /><Risca d="M 1090 632 L 1120 572 L 1190 540" q={racha * 2 - 1} w={7} />
        </g>
      </Desenho>
      {qx > 0 ? <>
        <Desenho><path d={borda(qx, qy, T, 26)} fill={apoio} stroke="#111" strokeWidth={9} strokeLinejoin="round" /></Desenho>
        <div style={{ position: 'absolute', inset: 0, clipPath: `path('${borda(qx, qy, T)}')`, background: '#000' }}>
          {campos.imagem ? <div style={{ position: 'absolute', left: CX - fx * 1920, top: CY - fy * 1080, width: 1920, height: 1080, transformOrigin: a.origem, transform: `rotate(${(T - ta) * 3}deg) scale(${a.z * mix(1.25, 1, fundo)})` }}>
            <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div> : null}
          <div style={{ position: 'absolute', left: CX - RX * 1.2, top: CY - RY * 1.2, width: RX * 2.4, height: RY * 2.4, background: 'radial-gradient(closest-side, rgba(0,0,0,0) 55%, rgba(8,3,16,0.85) 88%)' }} />
        </div>
      </> : null}
      <Desenho>
        {/* Lascas da página que caem quando ela cede. */}
        {Array.from({ length: 14 }, (_, i) => { const g = rnd(i + 20) * Math.PI * 2; return queda(`l${i}`, ta + 0.05 + rnd(i) * 0.25, 0.9, CX + Math.cos(g) * RX * 0.85, CY + Math.sin(g) * RY * 0.8, 40, 300, 0.5 + rnd(i + 7) * 0.7, <path d="M -40 -12 L 6 -34 L 42 4 L 4 30 Z" fill="#fff" stroke="#111" strokeWidth={6} strokeLinejoin="round" />) })}
        {FIEIS.map((f, i) => {
          const e = P(tf + i * 0.07, 0.5), salto = tj + i * 0.05, lado = f.x < CX ? -1 : 1
          if (e <= 0) return null
          if (T >= salto) return queda(`f${i}`, salto, 0.62, f.x, f.y - 95, 90, -lado * 260, 1.15, <Boneco x={0} y={95} capuz pose="bracos" cor={apoio} linha="#fff" />)
          const empurra = Math.max(0, Math.sin((T - tg) * 5.4 + i)) * (T > tg ? 1 : 0)
          return <Boneco key={i} x={f.x + (1 - e) * lado * 500 - lado * empurra * 16} y={f.y} s={1.15} giro={-lado * empurra * 6} capuz pose="bracos" cor={apoio} />
        })}
        {queda('g1', tg, 1.05, 170, 640, 150, 320, 1.15, <Vaca />)}
        {queda('g2', tg + 0.28, 1.05, 1760, 640, 170, -340, 1.05, <Vaca />)}
        {queda('p1', tp, 0.95, 230, 700, 150, 380, 1.05, pessoa('#7A4B22'))}
        {queda('p2', tp + 0.18, 0.95, 1700, 690, 170, -360, 1.05, pessoa('#1F5C5C'))}
        {queda('p3', tp + 0.36, 0.95, 380, 860, 200, 300, 1.05, pessoa('#7A2E22'))}
      </Desenho>
    </Pagina>
  )
}
