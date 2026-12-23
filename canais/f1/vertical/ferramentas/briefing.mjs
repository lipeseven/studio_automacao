// Recebe o briefing do Felipe (.txt) para um vídeo feito pelo chat: guarda o arquivo inteiro e separa o que é falado.
//   node canais/f1/vertical/ferramentas/briefing.mjs "<arquivo.txt>" <video>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lerBriefing } from '../../../../nucleo/roteiro/briefing.mjs'

const [arquivo, video] = process.argv.slice(2)
if (!arquivo || !video) { console.error('uso: node briefing.mjs <arquivo.txt> <video>'); process.exit(1) }
const texto = readFileSync(arquivo, 'utf8')
const b = lerBriefing(texto)
if (!b) { console.error('Não achei a seção "ROTEIRO (TEXTO FALADO)": isso não é um briefing.'); process.exit(1) }
const pasta = join(dirname(fileURLToPath(import.meta.url)), '../src/videos', video)
mkdirSync(pasta, { recursive: true })
writeFileSync(join(pasta, 'briefing.md'), texto)
writeFileSync(join(pasta, 'narracao.txt'), b.roteiro + '\n')
console.log(`${b.titulo || '(sem título)'} | ${b.duracao}`)
console.log(`narracao.txt: ${b.roteiro.split(/\s+/).length} palavras; briefing.md guardado.`)
for (const s of ['destaques', 'estilo', 'evitar', 'decidir', 'pausas', 'fatos', 'fontes', 'modelos']) if (!b[s]) console.log(`aviso: sem a seção "${s}"`)
