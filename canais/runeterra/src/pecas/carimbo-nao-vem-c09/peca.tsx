import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, Texto, cai, limita, mix, num, pag, quica, rabisco, suave, txt, useCena, type C, type Pt } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Carimbo que não vem',
  descricao: 'Página branca: ao lado de um meme solto, um documento espera o carimbo, que desce, hesita e vai embora; então barbantes saem do meme e amarram os nomes do documento do mesmo jeito. Para o que ninguém confirmou, mas as pistas já provam.',
  motor: 'remotion',
  campos: { ...pag, meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.333), cabecalho: txt('Título do documento'), nome1: txt('Primeiro nome'), nome2: txt('Segundo nome'), tempoDocumento: num('O documento entra em (s)', 0.56), tempoCarimbo: num('O carimbo desce em (s)', 1.16), tempoDesiste: num('O carimbo desiste em (s)', 1.95), tempoBarbante: num('Os barbantes saem em (s)', 2.6), tempoAperta: num('Os barbantes apertam em (s)', 3.54) },
}

const FIOS: [Pt, Pt][] = [[[610, 420], [1270, 480]], [[720, 640], [1280, 622]], [[1270, 480], [1690, 622]], [[1280, 622], [1700, 470]], [[540, 330], [1600, 330]], [[660, 850], [1500, 850]]]

export function Peca({ campos, identidade, fps }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const tc = campos.tempoCarimbo ?? 1.16, td = campos.tempoDesiste ?? 1.95, tb = campos.tempoBarbante ?? 2.6, ta = campos.tempoAperta ?? 3.54
  const entra = P(0, 0.42, quica), doc = P(campos.tempoDocumento, 0.45, quica), desce = P(tc, 0.3, cai), sai = P(td, 0.6, suave), aperta = P(ta, 0.4, quica)
  const W = 860, H = W / (campos.proporcaoMeme || 1.333), cy = mix(-340, 640, desce) - sai * 1100 + (desce >= 1 && sai <= 0 ? Math.sin(T * 26) * 7 : 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {campos.meme ? <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 110, top: 620 - H / 2, width: W, height: H, transform: `translateX(${(1 - entra) * -1100 + abalo(tb, 10) + abalo(ta, 12)}px) rotate(${-1.5 + Math.sin(T * 2.2) * 0.8}deg) scale(${1 + P(tb, 0.35, quica) * 0.05})`, transformOrigin: '50% 100%' }} /> : null}
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '1480px 600px', transform: `translateX(${(1 - doc) * 900}px) rotate(${2 - aperta * 6 + abalo(ta, 3)}deg) scale(${1 - aperta * 0.04})` }}>
        <Desenho>
          <path d="M 1170 210 L 1792 204 L 1800 1010 L 1164 1016 Z" fill="#F4EAD2" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <path d="M 1250 526 L 1720 522 M 1250 672 L 1720 668" stroke="#6A5A48" strokeWidth={6} strokeLinecap="round" />
          <Risca d={rabisco(1245, 742, 440, 3)} q={doc} cor="#A99B7C" w={6} />
          <ellipse cx={1482} cy={868} rx={196} ry={96} fill="none" stroke="#8C7A5C" strokeWidth={8} strokeDasharray="26 20" />
        </Desenho>
        <Texto x={1482} y={290} tam={86}>{campos.cabecalho}</Texto>
        <Texto x={1482} y={468} tam={84}>{campos.nome1}</Texto>
        <Texto x={1482} y={614} tam={84}>{campos.nome2}</Texto>
      </div>
      <Desenho>
        {desce > 0 && sai < 1 ? <g transform={`translate(1482 ${cy}) rotate(${sai * 20 + Math.sin(T * 5) * 2})`} stroke="#111" strokeWidth={10} strokeLinejoin="round">
          <path d="M -44 -250 Q 0 -300 44 -250 Q 60 -200 28 -160 L 34 -20 L -34 -20 L -28 -160 Q -60 -200 -44 -250 Z" fill="#7A4B22" /><path d="M -150 -24 L 150 -28 L 156 42 L -154 46 Z" fill="#A5682E" /><path d="M -142 46 L 144 42 L 142 72 L -140 74 Z" fill="#5B2A9A" />
          {sai <= 0 && desce >= 1 ? <path d="M 176 -90 Q 200 -58 184 -34 Q 162 -40 176 -90 Z" fill="#8FD3F0" strokeWidth={6} /> : null}
        </g> : null}
        {FIOS.map(([de, ate], i) => {
          const q = P(tb + i * 0.13, 0.3, suave); if (q <= 0) return null
          const folga = 70 * (1 - aperta) + Math.sin(T * 6 + i) * 4, mx = (de[0] + ate[0]) / 2, my = (de[1] + ate[1]) / 2 + folga
          return <g key={i}><Risca d={`M ${de[0]} ${de[1]} Q ${mx} ${my} ${ate[0]} ${ate[1]}`} q={q} w={15} /><Risca d={`M ${de[0]} ${de[1]} Q ${mx} ${my} ${ate[0]} ${ate[1]}`} q={q} w={8} cor="#D62828" />{q >= 1 ? <circle cx={ate[0]} cy={ate[1]} r={17 * limita(P(tb + i * 0.13 + 0.28, 0.15, quica))} fill="#FFC23D" stroke="#111" strokeWidth={6} /> : null}</g>
        })}
      </Desenho>
    </Pagina>
  )
}
