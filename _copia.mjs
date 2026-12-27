import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
const obra = resolve('dados/_conferencia')
for (const a of execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\0')) {
  if (!a || a.startsWith('dados/') || a.startsWith('_') || !existsSync(a)) continue
  mkdirSync(dirname(join(obra, a)), { recursive: true }); cpSync(a, join(obra, a))
}
cpSync('app/web/dist', join(obra, 'app/web/dist'), { recursive: true })
mkdirSync(join(obra, 'node_modules/@studio'), { recursive: true })
if (existsSync('app/node_modules')) symlinkSync(resolve('app/node_modules'), join(obra, 'app/node_modules'), 'junction')
for (const p of ['app', ...['nucleo', 'motores'].flatMap((g) => readdirSync(join(obra, g), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${g}/${e.name}`))]) {
  const arq = join(obra, p, 'package.json')
  const nome = existsSync(arq) && JSON.parse(readFileSync(arq, 'utf8')).name
  if (nome?.startsWith('@studio/')) symlinkSync(join(obra, p), join(obra, 'node_modules', nome), 'junction')
}
const v = join(obra, 'canais/f1/dados/videos/conferencia')
mkdirSync(join(v, 'roteiro'), { recursive: true })
writeFileSync(join(v, 'video.json'), JSON.stringify({ titulo: 'Conferência vertical', formato: 'vertical', criado: new Date().toISOString(), atual: 0, alcancado: 0, esteira: 'vertical' }))
writeFileSync(join(v, 'roteiro/roteiro.md'), 'A corrida acabou cedo.')
writeFileSync(join(v, 'roteiro/estado.json'), JSON.stringify({ etapa: 'conferido' }))
