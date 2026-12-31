import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Chifruda, Desenho, Estrela, mix, Monte, num, OURO, pag, Pagina, pousa, Pt, Quadro, quica, suave, Texto, Traco, useArte, useCena } from './base'

export const meta: MetaDaPeca = {
  nome: 'Gente na montanha',
  descricao: 'Montanha desenhada ao lado do quadro: estrelas descem e entram em quem está na encosta, mas a figura do cume dispensa a dela. Para apresentar quem não é hospedeiro de ninguém.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoGente: num('As pessoas aparecem em (s)', 1.76), tempoEstrelas: num('As estrelas descem em (s)', 2.42), tempoRecusa: num('A do cume dispensa em (s)', 3.38) },
}

const GENTE: Pt[] = [[185, 822], [363, 601], [618, 538], [794, 769]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGente ?? 1.76, te = campos.tempoEstrelas ?? 2.42, tr = campos.tempoRecusa ?? 3.38
  const ela = P(tg + 0.1, 0.45, quica), vem = P(te + 0.25, tr - te - 0.25, pousa), vai = P(tr, 0.7, suave), duvida = P(tr + 0.1, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[40, 1002]} ate={[960, 998]} q={1} s={3} />
        <g transform="translate(500 1000) scale(1.05)"><Monte /></g>
        {GENTE.map(([x, y], i) => {
          const q = P(tg + i * 0.1, 0.42, quica), e = P(te + i * 0.12, 0.6, pousa), dentro = P(te + i * 0.12 + 0.45, 0.25)
          return <g key={i}>
            <Boneco x={x} y={y + (1 - q) * 90 - Math.sin(dentro * Math.PI) * 16} s={0.62 * q} linha="#fff" o={Math.min(1, q * 2)} />
            <Boneco x={x} y={y - Math.sin(dentro * Math.PI) * 16} s={0.62} cor={OURO} linha="#111" o={dentro} pose={dentro > 0.5 ? 'bracos' : 'pe'} />
            {e > 0 && dentro < 1 ? <g transform={`translate(${x + (1 - e) * 60} ${mix(-80, y - 70, e)}) rotate(${(1 - e) * 160}) scale(${1 - dentro})`}><Estrela /></g> : null}
          </g>
        })}
        {ela > 0 ? <Chifruda x={500} y={374 + (1 - ela) * 90} s={0.68 * ela} linha="#111" giro={-9 * Math.sin(vai * Math.PI)} /> : null}
        {vem > 0 ? <g transform={`translate(${500 + (1 - vem) * 120 + vai * 480 + Math.sin(vai * Math.PI) * 40} ${mix(-80, 178, vem) - Math.sin(vai * Math.PI * 0.9) * 120 - vai * 200}) rotate(${(1 - vem) * 180 + vai * 320})`}><Estrela /></g> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1020} y={190} w={780} h={770} transform={`rotate(${Math.sin(T * 1.3) * 0.5 + vai * 1.4}deg)`} />
      <Texto x={735} y={330} tam={170} o={duvida} esc={duvida} giro={8 + Math.sin(T * 4) * 4}>?</Texto>
    </Pagina>
  )
}
