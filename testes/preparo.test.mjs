// Preparo pedido pelo botão do aviso (nucleo/edicao/preparo.mjs) e o da pista do F1 vertical, com um mod falso em pasta temporária.
// Sem Claude: `pedir` é falso. Os originais do acervo nunca podem mudar.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { conferirAvisosDoCanal, retomarPreparos } from '@studio/edicao/propria'
import { comPreparos } from '@studio/edicao/preparo'
import { listarVideos, verVideo } from '@studio/videos'
import { diferencas, impressao, prepararPista } from '../canais/f1/vertical/preparar_pista.mjs'
import { copiarBase, instrucoes } from '../canais/f1/vertical/montagem.mjs'
import { pistasProntas } from '../canais/f1/vertical/pista_no_acervo.mjs'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-preparo-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const por = (arq, texto = 'x') => { mkdirSync(dirname(arq), { recursive: true }); writeFileSync(arq, texto) }
const passagem = async (_, fazer) => fazer()

// ---------------------------------------------------------------- núcleo
globalThis.preparos = {}
const canal = (id, videos) => {
  por(join(pasta, id, 'canal.toml'), 'nome="C"\nformatos=["horizontal"]\nfps=60\n[montagem.horizontal]\nmodulo="montagem.mjs"\n')
  por(join(pasta, id, 'montagem.mjs'), `
const s = () => globalThis.preparos['${id}']
export const avisos = () => (s().pronta ? [] : ['Falta a coisa'])
export const CONFERIR_AVISOS = 'Conferir'
export const conferirAvisos = () => (s().pronta ? { ok: true, texto: 'pronta' } : { ok: false, texto: 'começando', preparar: { chave: 'coisa', nome: 'Preparar a coisa' } })
export const prepararAviso = (o) => s().fazer(o)
`)
  for (const v of videos) {
    const dir = join(pasta, id, 'dados/videos', v)
    por(join(dir, 'video.json'), JSON.stringify({ titulo: v, formato: 'horizontal', criado: '2026-01-01', atual: 0, alcancado: 0 }))
    por(join(dir, 'roteiro/roteiro.md'), 'texto\n')
  }
}
const ver = async (id, v) => (await comPreparos(id, 'horizontal', [await verVideo(id, 'horizontal', v, pasta)], pasta))[0]
const ate = async (cond) => { for (let n = 0; n < 200; n++) { if (await cond()) return; await new Promise((ok) => setTimeout(ok, 25)) } assert.fail('demorou demais') }

test('o clique começa um preparo só, o andamento fica guardado e o aviso some de todos os cards', async () => {
  let soltar
  const s = (globalThis.preparos.a = { vezes: 0, fazer: async ({ chave, passo, pesado }) => {
    s.vezes++
    await pesado('Parte', (andar) => andar(`fazendo ${chave}`, 40))
    await new Promise((ok) => { soltar = ok })
    await passo('acabando', 90)
    s.pronta = true
    return { texto: 'Ficou pronta.' }
  } })
  canal('a', ['v1', 'v2'])
  const clicar = (v) => conferirAvisosDoCanal('a', 'horizontal', v, pasta, { pesado: passagem })
  const [r1, r2] = await Promise.all([clicar('v1'), clicar('v2')])
  assert.equal(r1.preparando, true)
  assert.match(r1.texto + r2.texto, /já está em andamento/)
  await ate(() => soltar)
  const p = (await ver('a', 'v1')).preparo
  assert.deepEqual([p.estado, p.etapa, p.pct], ['rodando', 'fazendo coisa', 40])
  assert.equal((await ver('a', 'v2')).preparo.estado, 'rodando')
  assert.equal(JSON.parse(readFileSync(join(pasta, 'a/dados/preparos/coisa.json'), 'utf8')).pct, 40)
  soltar()
  await ate(async () => (await listarVideos('a', 'horizontal', pasta)).every((v) => !v.avisos))
  assert.equal(s.vezes, 1)
  const fim = await ver('a', 'v1')
  assert.equal(fim.preparo.texto, 'Ficou pronta.')
  assert.equal(fim.atividade[0].texto, 'Preparar a coisa: Ficou pronta.')
})

test('erro aparece com o motivo e o botão tenta de novo; fechado no meio, continua ao ligar', async () => {
  const s = (globalThis.preparos.b = { fazer: async () => { throw new Error('faltou espaço') } })
  canal('b', ['v'])
  const clicar = () => conferirAvisosDoCanal('b', 'horizontal', 'v', pasta, { pesado: passagem })
  await clicar()
  await ate(async () => (await ver('b', 'v')).preparo?.estado === 'erro')
  let v = await ver('b', 'v')
  assert.equal(v.preparo.erro, 'faltou espaço')
  assert.equal(v.avisos.length, 1)
  assert.ok(v.atividade.some((a) => a.tipo === 'erro' && a.texto === 'Preparar a coisa: faltou espaço'))

  // Como fica no disco quando a Oficina fecha no meio.
  const arq = join(pasta, 'b/dados/preparos/coisa.json')
  await ate(() => !existsSync(`${arq}.trava`))
  writeFileSync(arq, JSON.stringify({ ...JSON.parse(readFileSync(arq, 'utf8')), estado: 'rodando', erro: '', fim: null }))
  writeFileSync(`${arq}.trava`, '999999 vivo')
  v = await ver('b', 'v')
  assert.match(v.preparo.erro, /fechou no meio/)
  s.fazer = async () => { s.pronta = true; return { texto: 'Agora foi.' } }
  await retomarPreparos(pasta, { pesado: passagem })
  await ate(async () => (await ver('b', 'v')).preparo?.estado === 'pronto')
  await ate(async () => !(await ver('b', 'v')).avisos)
})

// ---------------------------------------------------------------- pista do F1 vertical
// .kn5 mínimo (versão 5): um material e uma malha com um triângulo.
function kn5() {
  const i = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b }
  const s = (t) => Buffer.concat([i(t.length), Buffer.from(t)])
  const f = (...n) => { const b = Buffer.alloc(4 * n.length); n.forEach((x, k) => b.writeFloatLE(x, 4 * k)); return b }
  const vertice = (x, z) => f(x, 0, z, 0, 1, 0, 0, 0, 0, 0, 0)
  const malha = [i(2), s('asfalto'), i(0), Buffer.from([1, 1, 1, 0]), i(3), vertice(0, 0), vertice(9, 0), vertice(0, 9), i(3), Buffer.from([0, 0, 1, 0, 2, 0]), i(0), i(0), f(0, 0, 0, 0, 0, 0), Buffer.from([1])]
  return Buffer.concat([Buffer.from('sc6969'), i(5), i(0), i(1), s('asph'), s('ksPerPixel'), Buffer.from([0, 0]), i(0), i(0), i(0), ...malha])
}
function linhaIdeal(raio) {
  const n = 800
  const b = Buffer.alloc(16 + n * 92 + 4)
  b.writeInt32LE(7, 0); b.writeInt32LE(n, 4)
  for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI; [Math.cos(a) * raio, 0, Math.sin(a) * raio].forEach((x, j) => b.writeFloatLE(x, 16 + k * 20 + j * 4)) }
  return b
}
// Script de mentira no lugar do que o Claude escreve: uma pista redonda no formato de verdade. {volta} = comprimento; {antes} = linha a mais.
const script = (volta, antes = '') => `import sys, json, numpy as np, cv2
from pathlib import Path
MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2])
assert (MOD / "ai/fast_lane.ai").read_bytes()
${antes}
V = ${volta}.0; n = int(V * 2); DS = V / n; R = V / 2 / np.pi; a = np.arange(n) / n * 2 * np.pi
buf = bytearray(); m = {"malhas": {}, "volta": V, "ds": DS, "md": 30}
def g(x): o = len(buf); buf.extend(x.tobytes()); buf.extend(b"\\0" * (-len(buf) % 4)); return [o, int(x.size)]
def anel(nome, d0, d1):
    k = 1000; s = np.arange(k + 1) / k * V; t = s / V * 2 * np.pi; p = []; q = []
    for d in (d0, d1): p.append(np.c_[np.cos(t) * (R - d), 0 * t, np.sin(t) * (R - d)]); q.append(np.c_[s, 0 * s + d])
    i = np.arange(k); ind = np.concatenate([np.c_[i, i + 1, i + k + 1], np.c_[i + 1, i + k + 2, i + k + 1]]).astype("<u4").ravel(); v = np.concatenate(p)
    m["malhas"][nome] = {"pos": g(v.astype("<f4")), "cor": g(np.full((len(v), 3), 120, "u1")), "ind": g(ind), "sd": g(np.concatenate(q).astype("<f4")), "partes": [[0, int(ind.size), 0, 0, 0, R + 50]]}
anel("pista", -6, 6); anel("linha", -6, -5.8); anel("zebra", 6, 7); anel("chao", 7, 40)
m["carro"] = g(np.stack([np.cos(a) * R, 0 * a, np.sin(a) * R, -np.sin(a), np.cos(a), 0 * a + 1 / R, 60 + 25 * np.sin(a * 3)], 1).astype("<f4"))
for k, c in (("torcida", 5), ("arvores", 5), ("mastros", 5), ("tufos", 3)): m[k] = g(np.zeros((2, c), "<f4"))
m["alt"] = g(np.zeros(100, "<f4")); m["vazio"] = g(np.zeros(100, "<f4")); m["leito"] = g(np.zeros((len(range(0, n, 2)), 61), "<f4")); m["grade"] = [0, 0, 2, 10, 10]
(SAI / "circuito.bin").write_bytes(bytes(buf)); (SAI / "circuito.json").write_text(json.dumps(m)); cv2.imwrite(str(SAI / "planta.png"), np.zeros((9, 9, 3), np.uint8))
`
function cenario(nome) {
  const raiz = join(pasta, nome)
  const mod = join(raiz, 'acervo/hungaroring/fn_h')
  por(join(mod, 'pista.kn5'), kn5()); por(join(mod, 'ai/fast_lane.ai'), linhaIdeal(697)); por(join(raiz, 'acervo/hungaroring/leia.txt'))
  por(join(raiz, 'ferramentas/preparar_monza.py'), 'raise SystemExit("script de outra pista")\n')
  const pedidos = []
  const opcoes = (respostas) => ({ chave: 'hungaroring', acervo: join(raiz, 'acervo'), preparadas: join(raiz, 'preparadas'), ferramentas: join(raiz, 'ferramentas'), passo: async () => {}, pesado: (_, fazer) => fazer(async () => {}),
    pedir: async (texto, o) => { pedidos.push({ texto, o }); const r = respostas.shift(); if (r instanceof Error) throw r; writeFileSync(join(raiz, 'preparadas/.preparo/hungaroring/script/preparar_hungaroring.py'), r) } })
  mkdirSync(join(raiz, 'preparadas'), { recursive: true })
  return { raiz, mod, pedidos, opcoes, acervo: join(raiz, 'acervo'), preparadas: join(raiz, 'preparadas') }
}

test('pista nova: o Claude escreve, o erro volta a ele, a pista se registra e os originais ficam iguais', async () => {
  const c = cenario('nova')
  const antes = await impressao(c.acervo)
  // A 1ª tenta gravar no original (o caminho sai do próprio script) e a 2ª faz uma pista curta demais.
  const alvo = JSON.stringify(join(c.mod, 'pista.kn5'))
  const r = await prepararPista(c.opcoes([script(4340, `open(${alvo}, "ab").write(b"x")`), script(2000), script(4340)]))
  assert.match(r.texto, /Hungaroring está pronta/)
  assert.deepEqual(await impressao(c.acervo), antes)
  assert.equal(c.pedidos.length, 3)
  assert.match(c.pedidos[1].texto, /não abre o acervo/)
  assert.match(c.pedidos[2].texto, /a volta tem 2000 m e a oficial tem 4381 m/)
  for (const { texto, o } of c.pedidos) {
    assert.doesNotMatch(texto.replace(/A última versão falhou[\s\S]*/, ''), /acervo/, 'o pedido não leva o caminho do original')
    assert.equal(o.escrever.length, 1)
    assert.match(o.escrever[0], /\.preparo\/hungaroring\/script$/)
    assert.ok(!o.ferramentas.includes('Bash'))
  }
  const [p] = pistasProntas(c.preparadas)
  assert.equal(p.pista, 'hungaroring')
  assert.equal(p.volta, 4340)
  assert.ok(existsSync(join(c.raiz, 'ferramentas/preparar_hungaroring.py')), 'o script fica para refazer sem Claude')
  assert.ok(!existsSync(join(c.preparadas, '.preparo/hungaroring')), 'a pasta de trabalho some')
  const m = JSON.parse(readFileSync(join(p.malhas, 'circuito.json'), 'utf8'))
  assert.ok(m.telemetria && m.malhas.terra && m.malhas.muro.sd, 'o que faltava foi completado')

  // O card recebe as malhas e o contorno dela, e o Diretor é avisado do cenário que falta.
  const card = join(c.raiz, 'card')
  await copiarBase(join(card, 'codigo'), join(card, 'montagem'), p)
  por(join(card, 'montagem/pista.json'), JSON.stringify({ pista: 'hungaroring' }))
  assert.deepEqual(readFileSync(join(card, 'montagem/public/circuito.bin')), readFileSync(join(p.malhas, 'circuito.bin')))
  assert.deepEqual(readFileSync(join(card, 'codigo/contorno.json')), readFileSync(join(p.malhas, 'contorno.json')))
  const outra = join(c.raiz, 'outra')
  por(join(outra, 'suzuka/pista.json'), JSON.stringify({ nome: 'Suzuka', pista: 'suzuka', volta: 5765 }))
  for (const n of ['circuito.bin', 'circuito.json', 'contorno.json']) por(join(outra, 'suzuka', n))
  por(join(card, 'montagem/pista.json'), JSON.stringify({ pista: 'suzuka' }))
  const pedido = instrucoes({ video: 'v', dir: card, motivo: 'primeira', preparadas: outra })
  assert.match(pedido, /A pista é Suzuka \(volta de 5765 m\), já preparada[\s\S]*mundo_suzuka\.ts[\s\S]*CURVAS/)
  assert.doesNotMatch(pedido, /A pista é Monza/)

  // Com o script guardado, refazer não chama o Claude.
  rmSync(p.malhas, { recursive: true })
  await prepararPista(c.opcoes([]))
  assert.equal(c.pedidos.length, 3)

  // Malhas sem registro: confere e registra sem o mod.
  rmSync(join(p.malhas, 'pista.json')); rmSync(join(p.malhas, 'contorno.json')); rmSync(join(c.acervo, 'hungaroring'), { recursive: true })
  await prepararPista(c.opcoes([]))
  assert.equal(pistasProntas(c.preparadas).length, 1)
})

test('três tentativas sem passar: erro com o motivo, sem registrar, e a próxima vez continua do script', async () => {
  const c = cenario('falha')
  await assert.rejects(prepararPista(c.opcoes([script(2000), script(2000), script(2000)])), /não passou na conferência depois de 3 tentativas: .*2000 m/)
  assert.equal(pistasProntas(c.preparadas).length, 0)
  assert.ok(!existsSync(join(c.preparadas, '.preparo/hungaroring/mod')), 'a cópia do mod não fica')
  c.pedidos.length = 0
  await prepararPista(c.opcoes([script(4340)]))
  assert.match(c.pedidos[0].texto, /Ele já foi escrito[\s\S]*A última versão falhou/)
  assert.equal(pistasProntas(c.preparadas).length, 1)
})

test('original mexido durante o preparo: falha com aviso e a pista não é registrada', async () => {
  const c = cenario('mexido')
  const o = c.opcoes([script(4340)])
  const pedir = o.pedir
  o.pedir = async (...a) => { await pedir(...a); writeFileSync(join(c.mod, 'pista.kn5'), 'outro') }
  await assert.rejects(prepararPista(o), /arquivos originais do mod mudaram.*fn_h\/pista\.kn5 \(conteúdo mudou\).*não foi registrada/)
  assert.equal(pistasProntas(c.preparadas).length, 0)
  assert.deepEqual(diferencas({ a: [1, 1, 'x'] }, { b: [1, 1, 'x'] }), ['a (sumiu)', 'b (novo)'])
})

test('nenhum script de preparo grava no acervo', () => {
  const v = new URL('../canais/f1/', import.meta.url)
  for (const dir of ['vertical/ferramentas/', 'comum/ferramentas/']) {
    for (const n of readdirSync(new URL(dir, v)).filter((n) => n.endsWith('.py') && statSync(new URL(dir + n, v)).isFile())) {
      const grava = readFileSync(new URL(dir + n, v), 'utf8').split('\n').filter((l) => /write_bytes|write_text|imwrite|\.save\(|mkdir|open\([^)]*["'][wa]b?["']/.test(l))
      for (const l of grava) assert.doesNotMatch(l, /\b(MOD|PISTA|KS|GEO|acervo)\b\s*[/+]/, `${n}: ${l.slice(0, 160)}`)
    }
  }
})
