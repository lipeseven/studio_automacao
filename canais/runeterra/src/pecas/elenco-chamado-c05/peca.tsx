import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, num, pag, Pagina, Quadro, quica, suave, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { numeros, partes } from '../constelacao-equipe-c03/base'

const { imagem: _fora, ...camera } = cam('', 'Vídeo')

export const meta: MetaDaPeca = {
  nome: 'Elenco chamado ao palco',
  descricao: 'Vídeo limpo num quadro da página; cada nome dito salta de trás dele e pousa na fila embaixo, e no fim a fila inteira ondula como quem canta junto. Para apresentar elenco nome a nome sem apontar quem é quem.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...camera,
    nomes: txt('Nomes (separados por |)'), temposNomes: txt('Cada nome salta em (s, separados por espaço)', '3 3.6 4.4'), tamanho: num('Tamanho dos nomes (px)', 60), tempoCoro: num('A fila canta junto em (s)', 6.7),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ts = numeros(campos.temposNomes), tc = campos.tempoCoro ?? 6.7
  const chega = P(0, 0.5, quica), coro = P(tc, 0.3)
  // O quadro dá um tranquinho a cada nome que sai de trás dele.
  const empurra = ts.reduce((s, t) => s + Math.sin(P(t, 0.3, (k) => k) * Math.PI), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 40, right: 40, top: 925, display: 'flex', justifyContent: 'center', gap: 46 }}>
        {partes(campos.nomes).filter(Boolean).map((n, i) => {
          const t = ts[i] ?? 3 + i * 0.7, desce = P(t, 0.42, quica), onda = Math.sin((T - tc) * 9 - i * 0.9) * 20 * coro
          return <div key={i} style={{ fontSize: campos.tamanho ?? 60, fontWeight: 700, lineHeight: 1.35, whiteSpace: 'nowrap', color: identidade.paleta.texto ?? '#111', opacity: P(t, 0.08), transform: `translateY(${(1 - desce) * -230 + onda}px) rotate(${(1 - P(t, 0.4, suave)) * (i % 2 ? 14 : -14) + (i % 2 ? 1.5 : -1.5)}deg)` }}>{n}</div>
        })}
      </div>
      <Quadro src={campos.video} videoInicio={campos.videoInicio} fps={fps} a={a} x={395} y={150} w={1130} h={744} transform={`translateY(${(1 - chega) * -1000 - empurra * 12}px) rotate(${(1 - chega) * -7}deg)`} />
    </Pagina>
  )
}
