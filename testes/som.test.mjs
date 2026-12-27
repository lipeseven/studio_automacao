// Som do vídeo: configuração, catálogo, conferência, mixagem, o que falta renderizar e créditos. Os áudios daqui são tons de teste; nenhum vai para vídeo.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { ler } from '@studio/canais'
import { contextoDaEdicao, creditosDoVideo, desfazerAlteracao, editarSom, promptDoCapitulo, verRascunho } from '@studio/edicao'
import { reancorar, ancorar } from '@studio/edicao/ancoras'
import { conferirSom, guardarSomRenderizado, instanteDoSom, limiteDeEfeitos, listarSons, medirSom, misturarVideo, opcoesDeSom, planejarSons, registrarSom, sonsDisponiveis, sonsDoVideo, textoDosSons, tipoDaLicenca } from '@studio/edicao/som'

const pasta = mkdtempSync(join(tmpdir(), 'oficina-som-'))
after(() => rmSync(pasta, { recursive: true, force: true }))
const json = (arq, d) => writeFileSync(arq, JSON.stringify(d))
const ff = (...args) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true, maxBuffer: 1 << 28 }); assert.equal(r.status, 0, String(r.stderr)); return r.stdout }
const canal = join(pasta, 'x')
const acervo = join(canal, 'acervo')
for (const d of ['acervo/baixados', 'horizontal/som', 'vertical', 'dados/videos/v/edicao/cap-01', 'dados/videos/v/edicao/cap-02', 'dados/videos/v/voz']) mkdirSync(join(canal, d), { recursive: true })
writeFileSync(join(canal, 'canal.toml'), 'nome="X"\nformatos=["horizontal","vertical"]\nfps=60\n[som.horizontal]\nefeitos_por_minuto = 30\n')
json(join(canal, 'dados/videos/v/video.json'), { titulo: 'V', formato: 'horizontal', criado: '2026-01-01', atual: 2, alcancado: 2 })

// Batida: 0,3 s de silêncio e então um tom curto. O ponto forte é em 0,3 s.
ff('-f', 'lavfi', '-i', 'sine=f=3000:d=0.1:r=48000', '-af', 'adelay=300,apad=whole_dur=0.6', join(acervo, 'baixados/batida.wav'))
ff('-f', 'lavfi', '-i', 'sine=f=5000:d=8:r=48000', join(acervo, 'baixados/leito.wav'))
ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '1', join(acervo, 'baixados/mudo.wav'))
const livre = { autor: 'Ana', fonte: 'Freesound', link: 'https://freesound.org/s/1/', licenca: 'CC0 1.0', licencaUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' }
const by = { ...livre, autor: 'Beto', nome: 'Leito', link: 'https://freesound.org/s/2/', licenca: 'CC BY 4.0', licencaUrl: 'https://creativecommons.org/licenses/by/4.0/' }
json(join(canal, 'horizontal/som/catalogo.json'), [
  { id: 'batida', uso: 'item que entra', arquivo: 'baixados/batida.wav', ataque: 0.3, duracao: 0.6, nome: 'Batida', ...livre },
  { id: 'leito', tipo: 'musica', uso: 'fundo', arquivo: 'baixados/leito.wav', ataque: 0, duracao: 8, ...by },
  { id: 'mudo', arquivo: 'baixados/mudo.wav', ataque: 0, duracao: 1, ...livre },
  { id: 'proibido', arquivo: 'baixados/batida.wav', ataque: 0, duracao: 0.6, ...livre, licenca: 'CC BY-NC 4.0', licencaUrl: 'https://creativecommons.org/licenses/by-nc/4.0/' },
  { id: 'sumiu', arquivo: 'baixados/nada.wav', ataque: 0, duracao: 1, ...livre },
  { id: 'fora', arquivo: '../../segredo.wav', ataque: 0, duracao: 1, ...livre },
])
const cfg = await ler('x', pasta)
const sons = await sonsDisponiveis(cfg, 'horizontal', pasta)
const linha = () => ({ titulo: 'Um', duracao: 6, cenas: [
  { id: 'c1', peca: 'imagem', inicio: 0, fim: 3, camada: 0, props: { tempoA: 2, temposB: '0.5 1.5', zoomDe: 1 } },
  { id: 'c2', peca: 'imagem', inicio: 3, fim: 6, camada: 0, props: { tempoA: 1 } },
] })
const som = (efeitos, musica = []) => ({ versao: 1, efeitos, musica })

test('som: liga por formato e nunca em catálogo sequencial', () => {
  assert.equal(opcoesDeSom(cfg, 'horizontal').ligado, true)
  assert.equal(opcoesDeSom(cfg, 'vertical').ligado, false)
  const c = (extra) => ({ formatos: ['horizontal'], ...extra })
  assert.equal(opcoesDeSom(c({}), 'horizontal').ligado, false)
  assert.equal(opcoesDeSom(c({ som: { ligado: true } }), 'horizontal').ligado, true)
  assert.equal(opcoesDeSom(c({ som: { ligado: true, horizontal: { ligado: false } } }), 'horizontal').ligado, false)
  assert.equal(opcoesDeSom(c({ som: { ligado: true }, video: { estilo: 'catalogo' } }), 'horizontal').ligado, false)
})

test('som: só CC0, CC BY e gravação própria; NC, ND e SA não', async () => {
  assert.equal(tipoDaLicenca(livre), 'cc0')
  assert.equal(tipoDaLicenca(by), 'cc-by')
  assert.equal(tipoDaLicenca({ licenca: 'própria' }), 'propria')
  for (const l of ['CC BY-NC 4.0', 'CC BY-ND 4.0', 'CC BY-SA 4.0', 'Attribution NonCommercial', 'Sampling+', '', undefined]) assert.equal(tipoDaLicenca({ licenca: l }), null, String(l))
  assert.deepEqual([...sons.keys()], ['batida', 'leito', 'mudo'])
  const motivo = Object.fromEntries((await listarSons(cfg, 'horizontal', pasta)).map((s) => [s.id, s.motivo]))
  assert.match(motivo.proibido, /licença/)
  assert.match(motivo.sumiu, /não está no acervo/)
  assert.match(motivo.fora, /fora do acervo/)
})

test('som: um formato não vê os sons nem o manual do outro', async () => {
  assert.equal((await sonsDoVideo(cfg, 'vertical', pasta)).size, 0)
  assert.match(await contextoDaEdicao(cfg, 'horizontal', pasta), /# Som: efeitos/)
  assert.doesNotMatch(await contextoDaEdicao(cfg, 'vertical', pasta), /# Som: efeitos/)
})

test('som: registrar mede o arquivo, troca pelo id e recusa licença que não serve', async () => {
  const m = await medirSom(join(acervo, 'baixados/batida.wav'))
  assert.ok(Math.abs(m.ataque - 0.3) < 0.03 && Math.abs(m.duracao - 0.6) < 0.03, JSON.stringify(m))
  const c = { ...cfg, id: 'x', formatos: ['horizontal', 'vertical'] }
  await registrarSom(c, 'vertical', { id: 'novo', uso: 'a', arquivo: 'baixados/batida.wav', ...livre }, pasta)
  const s = await registrarSom(c, 'vertical', { id: 'novo', uso: 'b', arquivo: 'baixados/batida.wav', ...livre }, pasta)
  assert.ok(Math.abs(s.ataque - 0.3) < 0.03)
  assert.deepEqual((await listarSons(cfg, 'vertical', pasta)).map((x) => [x.id, x.uso, x.motivo]), [['novo', 'b', '']])
  await assert.rejects(registrarSom(c, 'vertical', { id: 'nc', arquivo: 'baixados/batida.wav', ...livre, licenca: 'CC BY-NC 4.0' }, pasta), /licença/)
})

test('som: o instante vem do campo de tempo da cena e acompanha a voz nova', () => {
  const l = linha()
  assert.equal(instanteDoSom(l, { cena: 'c2', em: 'tempoA', desvio: 0.5 }), 4.5)
  assert.equal(instanteDoSom(l, { cena: 'c1', em: 'temposB.1' }), 1.5)
  assert.throws(() => instanteDoSom(l, { cena: 'c1', em: 'zoomDe' }), /não tem o tempo/)
  assert.throws(() => instanteDoSom(l, { cena: 'c9' }), /não existe/)
  const palavras = [0, 1, 2, 3, 4, 5].map((i) => ({ p: 'p', i, f: i + 1 }))
  const nova = reancorar(ancorar(l, palavras), palavras.map((w) => ({ p: 'p', i: w.i * 2, f: w.f * 2 })), 12)
  assert.equal(instanteDoSom(nova, { cena: 'c2', em: 'tempoA' }), 8)
})

test('som: a conferência recusa som inexistente, tempo inválido e excesso, e o que sobra serve', () => {
  const opcoes = opcoesDeSom(cfg, 'horizontal')
  const bom = { cena: 'c1', em: 'tempoA', som: 'batida', nivel: -5 }
  assert.deepEqual(conferirSom(som([bom], [{ som: 'leito', de: { cena: 'c1' }, ate: { cena: 'c2', em: 'fim' }, nivel: -18 }]), linha(), sons, opcoes).erros, [])
  const { erros, limpo } = conferirSom(som(
    [bom, { ...bom, som: 'inventado' }, { ...bom, em: 'tempoZ' }, { ...bom, desvio: 9 }, { ...bom, nivel: 4 }, { ...bom, som: 'leito' }, { ...bom, dura: -1 }],
    [{ som: 'leito', de: { cena: 'c2' }, ate: { cena: 'c1' }, nivel: -18 }, { som: 'leito', de: { cena: 'c1' }, ate: { cena: 'c2' }, nivel: -3 }],
  ), linha(), sons, opcoes)
  assert.equal(erros.length, 8, erros.join('\n'))
  assert.deepEqual([limpo.efeitos, limpo.musica], [[bom], []])
  assert.equal(limiteDeEfeitos(6, opcoes), 3)
  const demais = conferirSom(som([bom, { ...bom, nivel: -9 }, { ...bom, nivel: -3 }, { ...bom, nivel: -4 }]), linha(), sons, opcoes)
  assert.match(demais.erros[0], /Efeitos demais: 4/)
  assert.deepEqual(demais.limpo.efeitos.map((e) => e.nivel), [-5, -3, -4])
  // Capítulo já montado: quantidade e volume podem ser escolha do Felipe.
  assert.deepEqual(conferirSom(som([bom, bom, bom, { ...bom, nivel: 3 }]), linha(), sons, opcoes, { soTocar: true }).erros, [])
})

test('som: o pedido ao Diretor leva só os sons que podem tocar', () => {
  const t = textoDosSons(sons, opcoesDeSom(cfg, 'horizontal'), { duracao: 60, dirRel: 'pasta/cap-01' })
  assert.match(t, /batida .*item que entra/)
  assert.match(t, /No máximo 30 efeitos/)
  assert.doesNotMatch(t, /proibido|sumiu/)
  assert.match(promptDoCapitulo({ id: 'x', formato: 'horizontal', video: 'v', canal: cfg, capitulo: { titulo: 'Um', duracao: 6 }, posicao: 0, total: 1, notas: '', trechos: [], identidade: {}, pecas: [], historicoTexto: '', dirRel: 'd', sons: t }), /Som do capítulo/)
  assert.equal(textoDosSons(new Map(), opcoesDeSom(cfg, 'horizontal'), { duracao: 60, dirRel: 'd' }), '')
})

test('som: o ponto forte cai no instante, e o som de um capítulo pode terminar no outro', () => {
  const caps = [{ n: 0, titulo: 'Um', linha: linha(), som: som([{ cena: 'c1', em: 'inicio', som: 'batida' }]) }, { n: 1, titulo: 'Dois', linha: linha(), som: som([{ cena: 'c1', em: 'tempoA', som: 'batida' }, { cena: 'c7', som: 'batida' }]) }]
  const { eventos, avisos } = planejarSons(caps, sons)
  assert.deepEqual(eventos.map((e) => [e.quando, e.de].map((x) => Math.round(x * 100) / 100)), [[0, 0.3], [7.7, 0]])
  assert.match(avisos[0].texto, /Capítulo "Dois".*c7/)
})

// Energia (dB) de uma faixa de frequência num pedaço do áudio.
const energia = (arq, freq, de, dur) => {
  const b = ff('-ss', String(de), '-t', String(dur), '-i', arq, '-af', `bandpass=f=${freq}:width_type=h:w=300`, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-')
  let s = 0
  for (let i = 0; i + 4 <= b.length; i += 4) s += b.readFloatLE(i) ** 2
  return 10 * Math.log10(s / (b.length / 4) + 1e-12)
}
test('som: mistura sobre dois capítulos sem recodificar a imagem, na hora certa e com a música recuando na fala', async () => {
  // Voz de teste: fala de 0 a 3 s e silêncio até 6 s.
  const voz = join(pasta, 'voz.flac')
  ff('-f', 'lavfi', '-i', 'sine=f=300:d=3:r=48000', '-af', 'apad=whole_dur=6', voz)
  const video = join(pasta, 'mudo.mp4')
  const saida = join(pasta, 'pronto.mp4')
  ff('-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=60:d=12', '-pix_fmt', 'yuv420p', video)
  const musica = [{ som: 'leito', de: { cena: 'c1' }, ate: { cena: 'c2', em: 'fim' }, nivel: -12, entra: 0, sai: 0 }]
  const capitulos = [{ n: 0, titulo: 'Um', voz, linha: linha(), som: som([], musica) }, { n: 1, titulo: 'Dois', voz, linha: linha(), som: som([{ cena: 'c2', em: 'tempoA', som: 'batida', nivel: -6 }, { cena: 'c1', som: 'mudo' }]) }]
  const r = await misturarVideo({ canal: cfg, pasta, sons, capitulos, video, saida })
  assert.equal(r.feita, true)
  assert.deepEqual([...r.usados].map(([n, l]) => [n, l.map((s) => s.id)]), [[0, ['leito']], [1, ['batida']]])
  assert.ok(r.avisos.some((a) => /"mudo"/.test(a.texto)))
  assert.equal(existsSync(join(pasta, '.som')), false)
  const imagem = (arq) => String(ff('-i', arq, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-'))
  assert.equal(imagem(saida), imagem(video))
  const dur = Number(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=duration', '-of', 'csv=p=0', saida]).stdout)
  assert.ok(Math.abs(dur - 12) < 0.1, `áudio com ${dur} s`)
  // A batida cai em 6 + 3 + 1 = 10 s.
  assert.ok(energia(saida, 3000, 10.01, 0.08) - energia(saida, 3000, 9.85, 0.1) > 25)
  assert.ok(energia(saida, 3000, 10.01, 0.08) - energia(saida, 3000, 10.2, 0.2) > 25)
  const [naFala, noSilencio] = [energia(saida, 5000, 1, 1.5), energia(saida, 5000, 4, 1.5)]
  assert.ok(noSilencio - naFala > 3, `música: ${naFala} na fala, ${noSilencio} no silêncio`)
  const nada = await misturarVideo({ canal: cfg, pasta, sons, capitulos: capitulos.map((c) => ({ ...c, som: null })), video, saida })
  assert.equal(nada.feita, false)
})

test('som: muitos efeitos passam em lotes', async () => {
  const voz = join(pasta, 'voz.flac')
  const video = join(pasta, 'mudo.mp4')
  const muitos = Array.from({ length: 60 }, (_, i) => ({ cena: 'c1', desvio: i * 0.05, som: 'batida', nivel: -20 }))
  const r = await misturarVideo({ canal: cfg, pasta, sons, capitulos: [{ n: 0, titulo: 'Um', voz, linha: linha(), som: som(muitos) }], video, saida: join(pasta, 'lotes.mp4') })
  assert.equal(r.feita, true)
})

test('som: mudar só o som fica pendente, sem o Claude; desfazer volta ao que está no vídeo', async () => {
  const dir = join(canal, 'dados/videos/v/edicao')
  for (const n of ['01', '02']) json(join(dir, `cap-${n}`, 'linha.json'), linha())
  const ver = () => verRascunho('x', 'horizontal', 'v', pasta)
  const um = { cena: 'c1', em: 'tempoA', som: 'batida', nivel: -5 }
  await editarSom('x', 'horizontal', 'v', 0, som([um]), pasta)
  assert.deepEqual((await ver()).editados, [], 'sem vídeo não há o que comparar')
  writeFileSync(join(dir, 'rascunho.mp4'), 'x')
  let v = await ver()
  assert.deepEqual(v.editados, [0])
  assert.deepEqual(v.alteracoes.map((a) => [a.tipo, a.cap, a.claude, a.desfazivel]), [['som', 0, false, false]])
  await guardarSomRenderizado(dir, 0, som([um]), sons, [sons.get('batida'), sons.get('leito')])
  assert.deepEqual((await ver()).editados, [])

  await editarSom('x', 'horizontal', 'v', 0, som([{ ...um, nivel: -9, lixo: 1 }]), pasta)
  v = await ver()
  assert.deepEqual([v.editados, v.alteracoes.length, v.alteracoes[0].desfazivel], [[0], 1, true])
  assert.equal(v.capitulos[0].som.efeitos[0].nivel, -9)
  assert.equal('lixo' in v.capitulos[0].som.efeitos[0], false)
  await desfazerAlteracao('x', 'horizontal', 'v', v.alteracoes[0].id, {}, pasta)
  v = await ver()
  assert.deepEqual([v.editados, v.capitulos[0].som.efeitos[0].nivel], [[], -5])
  // Som escolhido que ainda não chegou ao acervo não pede render; tirar todos pede.
  json(join(dir, 'cap-01/som.json'), som([um, { ...um, som: 'sumiu' }]))
  assert.deepEqual((await ver()).editados, [])
  json(join(dir, 'cap-01/som.json'), som([]))
  assert.deepEqual((await ver()).editados, [0])
  await assert.rejects(editarSom('x', 'horizontal', 'v', 0, som([{ ...um, som: 'inventado' }]), pasta), /não existe/)
  await assert.rejects(editarSom('x', 'vertical', 'v', 0, som([um]), pasta), /não tem som ligado/)
})

test('som: créditos saem do que foi misturado, e só o CC BY vai para a descrição', async () => {
  const { sons: usados, texto } = await creditosDoVideo('x', 'v', pasta)
  assert.deepEqual(usados.map((s) => s.id), ['batida', 'leito'])
  assert.equal(texto, 'Sons usados neste vídeo:\n"Leito" por Beto (Freesound), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), editado: https://freesound.org/s/2/')
  assert.ok(JSON.parse(readFileSync(join(canal, 'dados/videos/v/edicao/renderizado/cap-01.som.json'), 'utf8')).usados[0].licenca)
})
