// GIF animado continua GIF no vídeo, também no que já estava montado com a cópia parada.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as esbuild from 'esbuild'
import sharp from 'sharp'
import { animarGifs, trazerMidia } from '@studio/edicao'
import { gifNoEsbuild } from '../motores/remotion/base/gif.mjs'

test('GIF animado chega inteiro e substitui a cópia parada', async (t) => {
  const pub = await mkdtemp(join(tmpdir(), 'oficina-gif-'))
  t.after(() => rm(pub, { recursive: true, force: true }))
  await mkdir(join(pub, 'img'))
  const gif = join(pub, 'a.gif')
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=40x40:rate=5:duration=1', gif])
  assert.equal(await trazerMidia(pub, 'abc123', 'imagem', gif), 'img/abc123.gif')
  assert.equal((await sharp(join(pub, 'img', 'abc123.gif')).metadata()).pages, 5)
  const linha = { cenas: [{ props: { imagem: 'img/abc123.jpg', lista: ['img/abc123.png', 'img/def456.jpg'] } }] }
  const nova = await animarGifs(linha, pub, async (item) => (item === 'abc123' ? gif : null))
  assert.deepEqual(nova.cenas[0].props, { imagem: 'img/abc123.gif', lista: ['img/abc123.gif', 'img/def456.jpg'] })
})

test("o 'remotion' das peças é empacotado com o Img que toca GIF", async () => {
  const r = await esbuild.build({
    stdin: { contents: "import { Img } from 'remotion'; export { Img }", resolveDir: 'canais/_modelo', loader: 'ts' },
    bundle: true, write: false, metafile: true, format: 'esm', jsx: 'automatic', logLevel: 'silent', plugins: [gifNoEsbuild],
  })
  assert.ok(Object.keys(r.metafile.inputs).some((a) => a.endsWith('motores/remotion/base/remotion.tsx')))
})
