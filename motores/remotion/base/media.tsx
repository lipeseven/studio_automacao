// O '@remotion/media' que as peças enxergam: tudo igual, e o <Video> respeita o instante e os trechos escolhidos à mão (inicios.tsx).
// Quem faz a troca é o empacotamento (base/gif.mjs e remotion.config.js).
import { useContext, type ComponentProps } from 'react'
import { Sequence, useVideoConfig } from 'remotion'
import { Video as VideoDaPeca } from 'remotion-media-original'
import { Inicios } from './inicios'
import { emQuadros } from './trechos.mjs'

export * from 'remotion-media-original'

export const Video = (props: ComponentProps<typeof VideoDaPeca>) => {
  const escolhas = useContext(Inicios)
  const { fps } = useVideoConfig()
  const src = decodeURI(String(props.src))
  const doArquivo = <T,>(mapa?: Record<string, T>) => Object.entries(mapa ?? {}).find(([arquivo]) => src.endsWith(arquivo))?.[1]
  const trechos = doArquivo(escolhas?.trechos)
  if (trechos && trechos.length > 1) {
    return <>{emQuadros(trechos, fps, props.playbackRate ?? 1).map((t, i) => (
      <Sequence key={i} from={t.de} durationInFrames={t.quadros} layout="none"><VideoDaPeca {...props} trimBefore={t.antes} /></Sequence>
    ))}</>
  }
  const escolhido = doArquivo(escolhas?.inicios)
  return <VideoDaPeca {...props} {...(escolhido !== undefined && { trimBefore: Math.round(escolhido * fps) })} />
}
