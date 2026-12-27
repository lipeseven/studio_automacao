// O 'remotion' que as peças enxergam: tudo igual, menos o <Img>, que passa a tocar GIF. O <Img> original para no primeiro quadro.
// Quem faz a troca é o empacotamento (base/gif.mjs e remotion.config.js); nenhuma peça importa este arquivo.
import type { ComponentProps } from 'react'
import { AnimatedImage, Img as ImgParada } from 'remotion-original'

export * from 'remotion-original'

export const Img = (props: ComponentProps<typeof ImgParada>) => {
  const { src } = props
  if (typeof src !== 'string' || !/\.gif($|\?)/i.test(src)) return <ImgParada {...props} />
  const { style, className, onError } = props
  return <AnimatedImage src={src} style={style} className={className} onError={onError as never} />
}
