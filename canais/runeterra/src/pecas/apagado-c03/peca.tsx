import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, mix, num, pag, Pagina, quica, Risca, rnd, Solto, suave, Texto, txt, useCena, type C, type Pt } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Expulso do círculo e apagado',
  descricao: 'O personagem está dentro do círculo do grupo, entre pegadas; é chutado para fora e uma borracha o esfrega até sobrar só um vulto no papel. O nome do grupo fecha embaixo do círculo. Para exílio e para quem foi apagado pelos seus.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Personagem (recorte de fundo branco)', padrao: '' }, altura: num('Altura do personagem (px)', 610),
    tempoExpulsa: num('É expulso em (s)', 0.86), tempoApaga: num('A borracha passa em (s)', 1.68), duracaoApaga: num('A borracha leva (s)', 1.6), resta: num('Quanto sobra dele (0 a 1)', 0.16),
    grupo: txt('Nome do grupo'), tempoGrupo: num('Nome do grupo em (s)', 3.68),
  },
}

const ZIG: Pt[] = [[1140, 240], [1690, 330], [1130, 420], [1700, 520], [1130, 620], [1690, 720], [1130, 810], [1690, 900]]
const trechos = ZIG.slice(1).map((p, i) => Math.hypot(p[0] - ZIG[i][0], p[1] - ZIG[i][1])), TOTAL = trechos.reduce((s, x) => s + x, 0)
const naLinha = (q: number): Pt => {
  let falta = q * TOTAL
  for (let i = 0; i < trechos.length; i++) { if (falta <= trechos[i]) { const u = falta / trechos[i]; return [mix(ZIG[i][0], ZIG[i + 1][0], u), mix(ZIG[i][1], ZIG[i + 1][1], u)] } falta -= trechos[i] }
  return ZIG[ZIG.length - 1]
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const te = campos.tempoExpulsa ?? 0.86, ta = campos.tempoApaga ?? 1.68, da = campos.duracaoApaga ?? 1.6
  const entra = P(0, 0.45, quica), sai = P(te, 0.6, quica), voo = Math.sin(Math.min(1, P(te, 0.5)) * Math.PI)
  const q = P(ta, da, (t) => t), pega = P(ta - 0.35, 0.35, suave), larga = P(ta + da, 0.5, suave), grupo = P(campos.tempoGrupo, 0.35, quica)
  const [bx, by] = naLinha(q)
  const chute = abalo(te, 14), fecha = abalo(campos.tempoGrupo, 9)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${520 + chute + fecha} 540) scale(${1 + grupo * 0.03})`}>
          <Risca d="M 20 -352 C -190 -372 -352 -200 -350 4 C -346 210 -186 352 10 348 C 214 344 356 190 350 -14 C 344 -216 214 -350 -8 -346" q={P(0.05, 0.6, suave)} w={13 + grupo * 7} />
          {[[-210, -130, -20], [-60, -245, 14], [150, -190, 30], [230, 20, -12], [140, 205, 18], [-110, 220, -28], [-245, 70, 8]].map(([x, y, g], i) => {
            const p = P(0.12 + i * 0.05, 0.25, quica)
            return <g key={i} transform={`translate(${x} ${y}) rotate(${g}) scale(${p * 0.95})`} fill="#4B4038"><ellipse cy={14} rx={27} ry={22} />{[-30, -10, 11, 31].map((dx, j) => <ellipse key={dx} cx={dx} cy={j === 1 || j === 2 ? -23 : -12} rx={9} ry={13} />)}</g>
          })}
        </g>
      </Desenho>
      <Solto src={campos.imagem} x={mix(520, 1415, sai)} y={885 - voo * 150} h={campos.altura ?? 610} esc={mix(0.6, 1, entra)} giro={voo * 16 + (q > 0 && q < 1 ? Math.sin(T * 26) * 1.2 : 0)} />
      <Desenho>
        <Risca d={`M ${ZIG.map((p) => p.join(' ')).join(' L ')}`} q={q} cor="#fff" w={150} o={1 - (campos.resta ?? 0.16)} />
        {q > 0 ? Array.from({ length: 16 }, (_, i) => {
          const nasce = ta + (i / 16) * da, v = T - nasce
          if (v < 0) return null
          const [x, y] = naLinha(i / 16), cai = Math.min(1, v / 0.7)
          return <path key={i} d="M -13 0 Q 0 -9 13 2" stroke="#D98A97" strokeWidth={9} fill="none" strokeLinecap="round" transform={`translate(${x + (rnd(i) - 0.5) * 120} ${mix(y, 915 + rnd(i + 9) * 34, cai * cai)}) rotate(${rnd(i + 3) * 180})`} />
        }) : null}
        {pega > 0 && larga < 1 ? (
          <g transform={`translate(${mix(2100, bx, pega) + larga * 700} ${mix(60, by, pega) - larga * 500}) rotate(${-24 + Math.sin(T * 22) * 5})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M -92 -48 Q 0 -58 92 -46 L 98 44 Q 0 56 -96 46 Z" fill="#F2A3B1" /><path d="M -4 -54 L 92 -46 L 98 44 L 0 52 Z" fill="#5C86C9" />
          </g>
        ) : null}
      </Desenho>
      <Texto x={520} y={978} tam={110} o={grupo} dy={(1 - grupo) * 70}>{campos.grupo}</Texto>
    </Pagina>
  )
}
