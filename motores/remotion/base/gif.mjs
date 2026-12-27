// Onde o empacotamento troca o 'remotion' das peças pelo remotion.tsx desta pasta (o <Img> que toca GIF).
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SHIM = fileURLToPath(new URL('remotion.tsx', import.meta.url))
export const ORIGINAL = join(dirname(createRequire(import.meta.url).resolve('remotion/package.json')), 'dist', 'esm', 'index.mjs')

export const MEDIA = fileURLToPath(new URL('media.tsx', import.meta.url))
export const MEDIA_ORIGINAL = join(dirname(createRequire(import.meta.url).resolve('@remotion/media/package.json')), 'dist', 'esm', 'index.mjs')

// Também troca o '@remotion/media' (instante do vídeo escolhido à mão).
export const gifNoEsbuild = {
  name: 'gif-animado',
  setup(b) {
    b.onResolve({ filter: /^remotion$/ }, () => ({ path: SHIM }))
    b.onResolve({ filter: /^remotion-original$/ }, () => ({ path: ORIGINAL }))
    b.onResolve({ filter: /^@remotion\/media$/ }, () => ({ path: MEDIA }))
    b.onResolve({ filter: /^remotion-media-original$/ }, () => ({ path: MEDIA_ORIGINAL }))
  },
}
