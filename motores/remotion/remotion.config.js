// Entregue ao `remotion bundle` por render.mjs, que informa os dois caminhos (base/gif.mjs).
import { Config } from '@remotion/cli/config'

// Variável que não veio fica de fora: uma Oficina aberta antes de um recurso novo continua renderizando (alias vazio é recusado pelo webpack).
const trocas = Object.fromEntries([['remotion$', 'OFICINA_REMOTION'], ['remotion-original$', 'OFICINA_REMOTION_ORIGINAL'], ['@remotion/media$', 'OFICINA_MEDIA'], ['remotion-media-original$', 'OFICINA_MEDIA_ORIGINAL']].flatMap(([de, nome]) => (process.env[nome] ? [[de, process.env[nome]]] : [])))

Config.overrideWebpackConfig((c) => ({
  ...c,
  resolve: { ...c.resolve, alias: { ...trocas, ...(c.resolve?.alias) } },
}))
