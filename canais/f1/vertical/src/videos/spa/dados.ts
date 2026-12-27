// Lê circuito.json + circuito.bin (gerados por preparar.py): malhas em metros, linha do carro na volta fechada, altura do piso
// em (metro, lado), torcida, árvores e mastros. E ardenas.json + ardenas.bin (preparar_ardenas.py): o vale de verdade em volta e a
// estrada do traçado antigo, que responde às mesmas perguntas da pista (naLinha, piso, em), para os mesmos carros e câmeras.
import * as THREE from "three";
import { staticFile } from "remotion";

type Ref = [number, number];
type Parte = [ini: number, n: number, x: number, y: number, z: number, r: number];
type Man = { malhas: Record<string, { pos: Ref; cor: Ref; ind: Ref; sd?: Ref; partes: Parte[] }>; volta: number; ds: number; md: number } & Record<"carro" | "torcida" | "arvores" | "mastros" | "tufos" | "alt" | "leito" | "vazio", Ref> & { grade: number[] };
export type Ponto = { x: number; y: number; z: number; tx: number; tz: number; curv: number; v: number };
export type Dados = {
  geo: Record<string, THREE.BufferGeometry[]>; torcida: Float32Array; arvores: Float32Array; mastros: Float32Array; tufos: Float32Array; volta: number;
  altura: (x: number, z: number) => number; vazio: (x: number, z: number) => boolean; naLinha: (s: number) => Ponto; piso: (s: number, d: number) => number;
  extras: { curvas: { nome: string; s: number }[]; roda: { centro: number[]; eixo: number[]; raio: number } };
  /** ponto do piso no metro s, d metros à direita da linha ideal */ em: (s: number, d: number) => THREE.Vector3; grade: number[];
};

export async function carregar(): Promise<Dados> {
  const [man, buf] = await Promise.all([fetch(staticFile("circuito.json")).then((r) => r.json() as Promise<Man>), fetch(staticFile("circuito.bin")).then((r) => r.arrayBuffer())]);
  const f = (r: Ref) => new Float32Array(buf, r[0], r[1]);
  const geo: Dados["geo"] = {};
  const c = new THREE.Color();
  for (const [nome, m] of Object.entries(man.malhas)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(f(m.pos), 3));
    const b = new Uint8Array(buf, m.cor[0], m.cor[1]), cor = new Float32Array(b.length);
    for (let i = 0; i < b.length; i += 3) c.setRGB(b[i] / 255, b[i + 1] / 255, b[i + 2] / 255, THREE.SRGBColorSpace).toArray(cor, i);
    g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
    if (m.sd) g.setAttribute("sd", new THREE.BufferAttribute(f(m.sd), 2));
    const ind = new Uint32Array(buf, m.ind[0], m.ind[1]);
    g.setIndex(new THREE.BufferAttribute(ind, 1));
    g.computeVertexNormals();
    // um pedaço por célula de 260 m, com os mesmos vértices: o que está fora do quadro não é desenhado
    geo[nome] = m.partes.map(([i, n, x, y, z, r]) => {
      const p = new THREE.BufferGeometry();
      for (const a of Object.keys(g.attributes)) p.setAttribute(a, g.getAttribute(a));
      p.setIndex(new THREE.BufferAttribute(ind.subarray(i, i + n), 1));
      p.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
      return p;
    });
  }
  const alt = f(man.alt), vz = f(man.vazio), [x0, z0, passo, W, H] = man.grade;
  const altura = (x: number, z: number) => {
    const u = Math.max(0, Math.min(W - 1.001, (x - x0) / passo)), v = Math.max(0, Math.min(H - 1.001, (z - z0) / passo));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (k: number, l: number) => alt[(j + l) * W + i + k];
    return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b;
  };
  const vazio = (x: number, z: number) => { const i = Math.round((x - x0) / passo), j = Math.round((z - z0) / passo); return i < 0 || j < 0 || i >= W || j >= H || vz[j * W + i] > 0.5; };
  const carro = f(man.carro).slice(), n = carro.length / 7;
  { // velocidade pela curva: aderência lateral, freada forte e retomada mais lenta
    const v = Float64Array.from({ length: n }, (_, i) => Math.min(84, Math.sqrt(32 / Math.max(1e-4, Math.abs(carro[i * 7 + 5]))))), ds = man.ds;
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { const j = (i + 1) % n; v[j] = Math.min(v[j], Math.sqrt(v[i] ** 2 + 2 * (13 - 0.10 * v[i]) * ds)); } for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * 34 * ds)); } }
    for (let i = 0; i < n; i++) { let m = 0; for (let k = -8; k <= 8; k++) m += v[(i + k + n) % n]; carro[i * 7 + 6] = m / 17; }
  }
  const naLinha = (s: number): Ponto => {
    const u = ((((s % man.volta) + man.volta) % man.volta) / man.ds) % n, i = Math.floor(u), a = u - i, k1 = (i + 1) % n;
    const v = (k: number) => carro[i * 7 + k] * (1 - a) + carro[k1 * 7 + k] * a;
    const L = Math.hypot(v(3), v(4)) || 1;
    return { x: v(0), y: piso(s, 0), z: v(2), tx: v(3) / L, tz: v(4) / L, curv: v(5), v: v(6) };
  };
  const leito = f(man.leito), nd = man.md * 2 + 1, nl = leito.length / nd, dl = man.ds * 2;
  function piso(s: number, d: number) {
    const u = ((((s % man.volta) + man.volta) % man.volta) / dl) % nl, i = Math.floor(u), a = u - i, i1 = (i + 1) % nl;
    const w = Math.max(0, Math.min(nd - 1.001, d + man.md)), j = Math.floor(w), b = w - j;
    return (leito[i * nd + j] * (1 - b) + leito[i * nd + j + 1] * b) * (1 - a) + (leito[i1 * nd + j] * (1 - b) + leito[i1 * nd + j + 1] * b) * a;
  }
  const em = (s: number, d: number) => { const p = naLinha(s); return new THREE.Vector3(p.x - p.tz * d, piso(s, d), p.z + p.tx * d); };
  return { geo, torcida: f(man.torcida), arvores: f(man.arvores), mastros: f(man.mastros), tufos: f(man.tufos), volta: man.volta, altura, vazio, naLinha, piso, em, grade: man.grade, extras: (man as unknown as Dados).extras };
}

export type Marco = { x: number; y: number; z: number; s: number };
export type Vale = {
  /** x0, z0, passo, colunas, linhas */ grade: number[]; alt: Float32Array; bosque: Float32Array; vila: Float32Array; dEstrada: Float32Array; dist: Float32Array;
  /** x, y, z, altura, espécie, espaçamento */ arvores: Float32Array; /** x, y, z, comprimento, largura, giro */ casas: Float32Array; marcos: Record<string, Marco>;
  /** altura do terreno (dentro da área da pista vale a pista) */ altura: (x: number, z: number) => number; antiga: Dados; /** 1 = trecho fora da área da pista */ fora: (s: number) => number;
};
export async function carregarVale(d: Dados): Promise<Vale> {
  type M = { grade: number[]; comp: number; ds: number; marcos: Record<string, Marco> } & Record<"alt" | "bosque" | "vila" | "dEstrada" | "dist" | "estrada" | "arvores" | "casas", Ref>;
  const [man, buf] = await Promise.all([fetch(staticFile("ardenas.json")).then((r) => r.json() as Promise<M>), fetch(staticFile("ardenas.bin")).then((r) => r.arrayBuffer())]);
  const f = (r: Ref) => new Float32Array(buf, r[0], r[1]), alt = f(man.alt), [x0, z0, P, W, H] = man.grade, [gx, gz, gp, gw, gh] = d.grade, X1 = gx + gp * (gw - 1), Z1 = gz + gp * (gh - 1);
  const altura = (x: number, z: number) => {
    if (x > gx && x < X1 && z > gz && z < Z1) return d.altura(x, z);
    const u = Math.max(0, Math.min(W - 1.001, (x - x0) / P)), v = Math.max(0, Math.min(H - 1.001, (z - z0) / P)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (k: number, l: number) => alt[(j + l) * W + i + k];
    return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b;
  };
  const e = f(man.estrada), n = e.length / 4, volta = man.comp, dsE = man.ds, ix = (i: number) => ((i % n) + n) % n;
  const tan = new Float32Array(n * 4); // tangente, curvatura, velocidade
  for (let i = 0; i < n; i++) { const a = ix(i - 2) * 4, b = ix(i + 2) * 4, tx = e[b] - e[a], tz = e[b + 2] - e[a + 2], L = Math.hypot(tx, tz) || 1; tan[i * 4] = tx / L; tan[i * 4 + 1] = tz / L; }
  for (let i = 0; i < n; i++) { let c = 0; for (let k = -3; k <= 3; k++) { const a = ix(i + k - 2) * 4, b = ix(i + k + 2) * 4; c += (tan[a] * tan[b + 1] - tan[a + 1] * tan[b]) / (4 * dsE) / 7; } tan[i * 4 + 2] = c; tan[i * 4 + 3] = Math.min(48, Math.sqrt(9 / Math.max(1e-4, Math.abs(c)))); }
  const lin = (s: number) => { const u = ((((s % volta) + volta) % volta) / dsE) % n, i = Math.floor(u); return [i, ix(i + 1), u - i] as const; };
  const cub = (s: number, c: number) => { const [i, , a] = lin(s), p = (k: number) => e[ix(i + k) * 4 + c]; return p(0) + 0.5 * a * (p(1) - p(-1) + a * (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2) + a * (3 * (p(0) - p(1)) + p(2) - p(-1)))); };
  const eixo = (s: number) => { const [i, j, a] = lin(s), t = (k: number) => tan[i * 4 + k] * (1 - a) + tan[j * 4 + k] * a, L = Math.hypot(t(0), t(1)) || 1; return { x: cub(s, 0), z: cub(s, 2), tx: t(0) / L, tz: t(1) / L, curv: t(2), v: t(3) }; };
  const pisoE = (s: number, dd: number) => { const y = cub(s, 1), a = Math.abs(dd); if (a < 3.4) return y - 0.012 * a; const q = eixo(s), k = Math.max(0, Math.min(1, (a - 7) / 35)), m = k * k * (3 - 2 * k), vala = 0.35 * Math.exp(-(((a - 5.2) / 1.0) ** 2)); return (y - 0.04 - vala) * (1 - m) + altura(q.x - q.tz * dd, q.z + q.tx * dd) * m; };
  const naLinha = (s: number): Ponto => { const q = eixo(s); return { ...q, y: cub(s, 1) }; };
  const em = (s: number, dd: number) => { const q = eixo(s); return new THREE.Vector3(q.x - q.tz * dd, pisoE(s, dd), q.z + q.tx * dd); };
  // chão perto da estrada: procura o ponto dela mais próximo (células de 60 m)
  const cel = new Map<string, number[]>(); for (let i = 0; i < n; i++) { const k = `${Math.floor(e[i * 4] / 60)}_${Math.floor(e[i * 4 + 2] / 60)}`; (cel.get(k) ?? cel.set(k, []).get(k)!).push(i); }
  const alturaE = (x: number, z: number) => {
    let m = 1e9, q = -1; const a = Math.floor(x / 60), b = Math.floor(z / 60); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of cel.get(`${a + i}_${b + j}`) ?? []) { const w = (e[k * 4] - x) ** 2 + (e[k * 4 + 2] - z) ** 2; if (w < m) { m = w; q = k; } }
    if (q < 0 || e[q * 4 + 3] < 0.5) return altura(x, z); return pisoE(q * dsE, Math.sqrt(m));
  };
  const antiga: Dados = { ...d, volta, naLinha, piso: pisoE, em, altura: alturaE };
  return { grade: man.grade, alt, bosque: f(man.bosque), vila: f(man.vila), dEstrada: f(man.dEstrada), dist: f(man.dist), arvores: f(man.arvores), casas: f(man.casas), marcos: man.marcos, altura, antiga, fora: (s) => e[lin(s)[0] * 4 + 3] };
}
