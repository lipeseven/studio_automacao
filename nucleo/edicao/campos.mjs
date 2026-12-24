// Campos que uma peça declara, lidos executando o módulo dela. Ler o texto não basta: atalhos como img('Arte') ou txt('...')
// (às vezes importados da base de outra peça) não aparecem como { tipo, rotulo } no arquivo.
import * as esbuild from 'esbuild'

const pacotes = {
  name: 'pacotes-do-projeto',
  setup(b) {
    // react, remotion e afins vêm do node_modules do projeto, fora do pacote (e carregados uma vez só).
    b.onResolve({ filter: /^[^./]/ }, (a) => (a.kind === 'entry-point' || /^[a-zA-Z]:/.test(a.path) ? null : { path: import.meta.resolve(a.path), external: true }))
  },
}

export async function camposDaPeca(arquivo) {
  const r = await esbuild.build({
    entryPoints: [arquivo], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', plugins: [pacotes],
    loader: { '.css': 'empty', '.ttf': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'empty' },
  })
  const modulo = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].contents).toString('base64')}`)
  return modulo.meta?.campos ?? {}
}
