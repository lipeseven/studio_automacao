import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { num, mix, pag, Pagina, PAPEL, quica, suave, Texto, txt, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Cardápio que cai no meme',
  descricao: 'Um meme solto na página sobe e desce no ritmo de um exercício; na virada da piada, um cardápio despenca ao lado, empurra o meme e se preenche com o mesmo prato em todas as linhas. Para piadas de quem come o que não devia.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, largura: num('Largura do meme (px)', 980), proporcao: num('Largura dividida pela altura do meme', 1.778),
    tempoTreino: num('O meme treina em (s)', 0.3), tempoCai: num('O cardápio cai em (s)', 1.06),
    cabecalho: txt('Título do cardápio', 'Cardápio'), linhas: txt('Linhas (separadas por |)', 'entrada|prato|sobremesa'), prato: txt('O que vem em toda linha', 'colegas'), tempoPrato: num('O prato começa a entrar em (s)', 1.72),
  },
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const tt = campos.tempoTreino ?? 0.3, tc = campos.tempoCai ?? 1.06
  const w = campos.largura ?? 980, h = w / (campos.proporcao ?? 1.778)
  const entra = P(0, 0.4, quica), cai = P(tc, 0.45, quica), empurra = P(tc + 0.12, 0.4, quica)
  const treino = T > tt ? -Math.pow(Math.sin((T - tt) * 4.6), 2) * 44 * (1 - P(tc + 0.1, 0.3, suave) * 0.7) : 0
  const x = mix(960 - w / 2, 120, empurra), linhas = String(campos.linhas ?? '').split('|').filter(Boolean)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: x, top: 580 - h / 2, width: w, height: h, objectFit: 'cover', transform: `translateY(${(1 - entra) * 950 + treino}px) rotate(${-2.5 * empurra + abalo(tc + 0.14, 2.4)}deg)` }} /> : null}
      <div style={{ position: 'absolute', left: 1190, top: 200, width: 620, height: 740, background: PAPEL, border: '7px solid #111', borderRadius: 14, transformOrigin: '50% 0%', transform: `translateY(${(1 - cai) * -1100}px) rotate(${2.5 + abalo(tc + 0.2, 5, 4)}deg)` }}>
        <div style={{ textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.3, color: '#111', marginTop: 26 }}>{campos.cabecalho}</div>
        <svg width={606} height={30} style={{ position: 'absolute', left: 0, top: 172 }}><path d="M 60 16 Q 190 6 300 17 T 548 12" stroke="#111" strokeWidth={7} fill="none" strokeLinecap="round" /></svg>
        {linhas.map((l, i) => {
          const p = P((campos.tempoPrato ?? 1.72) + i * 0.24, 0.28, quica)
          return (
            <React.Fragment key={l}>
              <div style={{ position: 'absolute', left: 44, top: 238 + i * 160, fontSize: 48, fontWeight: 700, lineHeight: 1.3, color: '#6B6255' }}>{l}</div>
              <Texto x={430} y={300 + i * 160 + 18} tam={82} o={p} esc={mix(1.7, 1, p)} giro={[-3, 2, -2][i % 3]}>{campos.prato}</Texto>
            </React.Fragment>
          )
        })}
      </div>
    </Pagina>
  )
}
