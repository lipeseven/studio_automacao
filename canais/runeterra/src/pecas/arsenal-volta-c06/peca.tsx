import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Arsenal que volta contra o dono',
  descricao: 'Sob uma arte panorâmica, peças de tecnologia saltam de uma torre com nome e se encaixam numa manopla, que cresce a cada uma; no fim a manopla recua, avança contra a torre e para a um palmo dela, que se inclina de medo. Para quem usa as armas do inimigo contra ele.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte panorâmica'), ...cam(), dono: txt('Nome na torre'), temposPecas: txt('Cada peça salta em (s, separados por espaço; até 3)', '0.8 1.4 2.4'),
    tempoRecua: num('A manopla recua em (s)', 3.2), tempoGolpe: num('A manopla avança em (s)', 4.4),
  },
}

const LUZ = '#FF4457'
const Item = ({ i }: { i: number }) => i === 0
  ? <g stroke="#111" strokeWidth={7} strokeLinejoin="round">{Array.from({ length: 8 }, (_, k) => <rect key={k} x={-12} y={-60} width={24} height={26} fill="#F2B632" transform={`rotate(${k * 45})`} />)}<circle r={42} fill="#F2B632" /><circle r={16} fill="#fff" /></g>
  : i === 1
    ? <path d="M 12 -62 L -38 10 L -6 10 L -16 62 L 40 -14 L 6 -14 Z" fill="#58C7F2" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
    : <g stroke="#111" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">{[-24, 0, 24].map((k) => <path key={k} d={`M ${k} -58 V 58 M -58 ${k} H 58`} />)}<rect x={-42} y={-42} width={84} height={84} rx={8} fill="#7BD08A" /><rect x={-17} y={-17} width={34} height={34} fill="#17132B" /></g>

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = String(campos.temposPecas ?? '').split(/\s+/).filter(Boolean).map(Number).slice(0, 3)
  const tr = campos.tempoRecua ?? 3.2, tg = campos.tempoGolpe ?? 4.4
  const entra = P(0, 0.5, quica), torre = P(0.1, 0.5, quica), braco = P(0.25, 0.5, quica), recua = P(tr, 0.8, suave), golpe = P(tg, 0.32, cai)
  const k = Math.max(0, T - tg - 0.32), freio = k > 0 ? Math.exp(-k * 6) * Math.sin(k * 34) * 16 : 0
  const medo = P(tg + 0.16, 0.35, quica), encaixes = ts.map((t) => P(t + 0.5, 0.3, quica)), forca = encaixes.reduce((s, v) => s + v, 0)
  const pulso = 0.6 + 0.4 * Math.sin(T * 8)
  const gx = 1330 + (1 - braco) * 900 + recua * 150 - golpe * 790 + freio + Math.sin(T * 40) * 5 * recua * (1 - golpe), gy = 830 + Math.sin(T * 2) * 5
  const esc = 0.78 + forca * 0.09
  const LUGAR = [[330, 0], [480, 0], [185, 0]]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={235} y={150} w={1450} h={410} transform={`translateY(${(1 - entra) * -650}px)`} />
      <Desenho>
        <g transform={`translate(${300 + Math.sin(T * 46) * 5 * medo} ${1090 + (1 - torre) * 620}) rotate(${medo * -7})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -190 0 L -182 -400 L -90 -400 L -90 -455 L 90 -455 L 90 -400 L 182 -400 L 190 0 Z" fill="#34384C" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-148 + (i % 3) * 112} y={-196 + Math.floor(i / 3) * 92} width={72} height={48} rx={6} fill={(i + Math.floor(T * 2)) % 4 ? '#FFD98A' : '#8C8576'} strokeWidth={6} />)}
          {medo > 0 ? [[-128, -470], [132, -482]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 34} Q ${x + 25} ${y + 4} ${x} ${y + 14} Q ${x - 25} ${y + 4} ${x} ${y - 34} Z`} fill="#8FD6F7" strokeWidth={6} opacity={medo} transform={`translate(0 ${(T * 60 + i * 20) % 40})`} />) : null}
        </g>
        <g transform={`translate(${gx} ${gy}) scale(${esc})`} strokeLinejoin="round" strokeLinecap="round" stroke="#111" strokeWidth={11}>
          <path d="M 90 -108 L 1700 -132 L 1700 132 L 90 108 Z" fill="#4A5068" />
          <path d="M 100 -72 H 1700 M 100 72 H 1700" stroke={LUZ} strokeWidth={10} opacity={0.25 + (forca / 3) * 0.75 * pulso} />
          <path d="M 70 -136 L 150 -136 L 150 136 L 70 136 Z" fill="#C9D2DE" />
          <path d="M 74 -124 L -92 -134 Q -160 -126 -164 -70 L -166 84 Q -156 134 -92 134 L 74 124 Z" fill="#5C6480" />
          <path d="M -164 -66 H -40 M -166 0 H -34 M -164 66 H -40" fill="none" />
          <path d="M 40 40 Q -30 20 -92 44 Q -112 74 -84 96 Q -10 100 52 98 Z" fill="#737C9C" />
          {encaixes.map((e, i) => e > 0 ? <g key={i} transform={`translate(${LUGAR[i][0]} ${LUGAR[i][1]}) scale(${0.95 + 0.25 * Math.sin(Math.min(1, e) * Math.PI)}) rotate(${i === 0 ? T * 90 : 0})`}><Item i={i} /></g> : null)}
        </g>
        {ts.map((t, i) => {
          const q = P(t, 0.5, suave)
          if (q <= 0 || encaixes[i] > 0) return null
          const x1 = gx + LUGAR[i][0] * esc, x = 390 + (x1 - 390) * q, y = 690 + (gy - 690) * q - Math.sin(q * Math.PI) * 70
          return <g key={i} transform={`translate(${x} ${y}) rotate(${q * 360}) scale(${0.5 + 0.4 * q})`}><Item i={i} /></g>
        })}
        {golpe > 0 && k < 0.6 ? [-150, 0, 150].map((y) => <path key={y} d={`M ${gx + 260} ${gy + y * 1.15} h ${420 * golpe}`} stroke="#111" strokeWidth={10} strokeLinecap="round" opacity={Math.max(0, 1 - k * 2)} />) : null}
      </Desenho>
      <Texto x={300 + Math.sin(T * 46) * 5 * medo - medo * 34} y={796 + (1 - torre) * 620} tam={74} claro o={Math.min(1, torre)} giro={medo * -7}>{campos.dono}</Texto>
    </Pagina>
  )
}
